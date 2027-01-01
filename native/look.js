/**
 * How an enhanced block looks: its theme, what WordPress's own controls set, and our options
 *
 * Worked out each time and never copied into the block, which only stores what the person
 * chose. The same rules as server/native/values.php.
 *
 * @package
 * @since 1.0.0
 */

import { NATIVE_OPTIONS } from '@shared/config/native-generated';
import { getDefaults, getUnthemedNames, isSame } from '@shared/utils/schema';
import { SCHEMAS } from './schemas';

export const PLAIN_THEME = 'dobra:plain';
export const BLOCK_TYPES = { 'core/accordion': 'accordion', 'core/tabs': 'tabs' };

const SIDES = [ 'top', 'right', 'bottom', 'left' ];
const CORNERS = [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ];
const JUSTIFY = { left: 'flex-start', right: 'flex-end' };

const readPath = ( values, path ) =>
	path.split( '.' ).reduce( ( value, key ) => value?.[ key ], values );

const toCamel = ( name ) => name.replace( /-(.)/g, ( match, letter ) => letter.toUpperCase() );

// "var:preset|color|accent-1" is how WordPress stores a value of the site
function toCss( value ) {
	if ( value && typeof value === 'object' ) {
		return Object.fromEntries( Object.entries( value ).map( ( [ key, item ] ) => [ key, toCss( item ) ] ) );
	}
	return typeof value === 'string' && value.startsWith( 'var:' )
		? `var(--wp--${ value.slice( 4 ).replaceAll( '|', '--' ) })`
		: value;
}

// encodeURIComponent() leaves out the parentheses and the apostrophe
const encodeCharacter = ( letter ) => `%${ letter.charCodeAt( 0 ).toString( 16 ).padStart( 2, '0' ) }`;

// Where WordPress stores each property: attribute with the name of a preset, or path in "style"
const PLACES = {
	color: { preset: [ 'textColor', 'color' ], paths: [ 'color.text' ] },
	background: {
		preset: [ 'gradient', 'gradient' ],
		paths: [ 'background.gradient', 'color.gradient' ],
		otherwise: { preset: [ 'backgroundColor', 'color' ], paths: [ 'color.background' ] },
	},
	'background-image': { paths: [ 'background.backgroundImage.url' ] },
	'font-family': { preset: [ 'fontFamily', 'font-family' ], paths: [ 'typography.fontFamily' ] },
	'font-size': { preset: [ 'fontSize', 'font-size' ], paths: [ 'typography.fontSize' ] },
	...Object.fromEntries(
		[ 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-transform', 'text-decoration' ].map(
			( name ) => [ name, { paths: [ `typography.${ toCamel( name ) }` ] } ]
		)
	),
	'border-color': { preset: [ 'borderColor', 'color' ], paths: [ 'border.color' ], part: 'color' },
	'border-width': { paths: [ 'border.width' ], part: 'width' },
	'border-style': { paths: [ 'border.style' ], part: 'style' },
	'border-radius': { paths: [ 'border.radius' ] },
	'box-shadow': { paths: [ 'shadow' ] },
	padding: { paths: [ 'spacing.padding' ] },
	gap: { paths: [ 'spacing.blockGap' ] },
};

function readPlace( { preset, paths, otherwise }, attributes ) {
	if ( preset && attributes[ preset[ 0 ] ] ) {
		// Same as _wp_to_kebab_case() for the names presets have
		const slug = attributes[ preset[ 0 ] ].replace( /([a-z])(\d)/g, '$1-$2' );
		return `var(--wp--preset--${ preset[ 1 ] }--${ slug })`;
	}
	const value = paths.map( ( path ) => readPath( attributes.style, path ) ).find( ( item ) => item !== undefined );
	return value === undefined && otherwise ? readPlace( otherwise, attributes ) : toCss( value );
}

// Sides or corners nobody chose keep the value they had
const fillSides = ( chosen, before, names ) =>
	Object.fromEntries(
		names.map( ( name ) => {
			const value =
				chosen[ name ] ?? ( before && typeof before === 'object' ? before[ name ] : before ) ?? 0;
			return [ name, Number( value ) ? `${ value }${ before?.unit ?? 'px' }` : String( value ) ];
		} )
	);

/**
 * What WordPress's own controls set for one CSS property
 *
 * @param {string} property   CSS property
 * @param {Object} attributes Attributes of the native block
 * @param {*}      before     Value the option has without it, for sides nobody chose
 * @return {*} Undefined when nobody chose it
 */
function readNative( property, attributes, before ) {
	if ( property === 'justify-content' ) {
		const justify = attributes.layout?.justifyContent;
		return JUSTIFY[ justify ] ?? justify;
	}
	const place = PLACES[ property ];
	const value = readPlace( place, attributes );
	if ( property === 'background-image' ) {
		return value && `url(${ value.replace( /[()'"\\;\s]/g, encodeCharacter ) })`;
	}
	if ( place.part && value === undefined ) {
		const chosen = {};
		SIDES.forEach( ( side ) => {
			const part = attributes.style?.border?.[ side ]?.[ place.part ];
			if ( part !== undefined ) {
				chosen[ side ] = toCss( part );
			}
		} );
		return Object.keys( chosen ).length > 0 ? fillSides( chosen, before, SIDES ) : undefined;
	}
	if ( value && typeof value === 'object' ) {
		if ( property === 'gap' ) {
			return value.left ?? value.top;
		}
		return property === 'padding'
			? Object.values( fillSides( value, before, SIDES ) ).join( ' ' )
			: fillSides( value, before, CORNERS );
	}
	return value;
}

/**
 * Options that share a native value with some of these: taking it out of one takes it out of all
 *
 * @param {string}   blockType Block type
 * @param {string[]} names     Options
 * @return {string[]} Other options
 */
export function getNativeTwins( blockType, names ) {
	const options = NATIVE_OPTIONS[ blockType ];
	return Object.keys( options ).filter(
		( name ) =>
			! names.includes( name ) &&
			options[ name ].property &&
			names.some(
				( other ) =>
					options[ other ]?.block === options[ name ].block &&
					options[ other ].property === options[ name ].property
			)
	);
}

const getNativeOptions = ( blockType, name ) =>
	Object.entries( NATIVE_OPTIONS[ blockType ] ).filter(
		( [ , native ] ) => native.block === name && native.property
	);

/**
 * What one native block sets, by option
 *
 * @param {string} blockType  Block type
 * @param {string} name       Name of the native block
 * @param {Object} attributes Its attributes
 * @param {Object} before     Values the options have without it
 * @return {Object} Values by option
 */
export function readNativeOptions( blockType, name, attributes, before = {} ) {
	const values = {};
	getNativeOptions( blockType, name ).forEach( ( [ option, native ] ) => {
		const value = readNative( native.property, attributes, before[ option ] ?? native.default );
		if ( value !== undefined && value !== null && value !== '' ) {
			values[ option ] = value;
		}
	} );
	return values;
}

const removePath = ( value, [ key, ...rest ] ) => {
	if ( ! value || value[ key ] === undefined ) {
		return value;
	}
	const { [ key ]: inner, ...others } = value;
	const left = rest.length > 0 ? removePath( inner, rest ) : undefined;
	const result =
		left === undefined || ( typeof left === 'object' && Object.keys( left ).length === 0 )
			? others
			: { ...others, [ key ]: left };
	return Object.keys( result ).length > 0 ? result : undefined;
};

/**
 * Changes that take out of a native block what a theme decides
 *
 * @param {string}   blockType  Block type
 * @param {string}   name       Name of the native block
 * @param {Object}   attributes Its attributes
 * @param {string[]} only       Options to take out, instead of all
 * @return {Object} Attributes to change; empty when there is nothing to take out
 */
export function clearNativeOptions( blockType, name, attributes, only ) {
	const updates = {};
	let { style } = attributes;
	getNativeOptions( blockType, name ).forEach( ( [ option, { property } ] ) => {
		if ( only && ! only.includes( option ) ) {
			return;
		}
		if ( property === 'justify-content' ) {
			if ( attributes.layout?.justifyContent ) {
				updates.layout = removePath( attributes.layout, [ 'justifyContent' ] );
			}
			return;
		}
		for ( let place = PLACES[ property ]; place; place = place.otherwise ) {
			if ( place.preset && attributes[ place.preset[ 0 ] ] ) {
				updates[ place.preset[ 0 ] ] = undefined;
			}
			const paths = [
				...place.paths,
				...( place.part ? SIDES.map( ( side ) => `border.${ side }.${ place.part }` ) : [] ),
			];
			if ( property === 'background-image' ) {
				// With its place and size, which mean nothing for the photo of a theme
				paths.push(
					...[ 'Image', 'Position', 'Size', 'Repeat', 'Attachment' ].map( ( part ) => `background.background${ part }` )
				);
			}
			paths.forEach( ( path ) => {
				style = removePath( style, path.split( '.' ) );
			} );
		}
	} );
	return isSame( style, attributes.style ) ? updates : { ...updates, style };
}

/**
 * Whether a native block has anything of the plugin. Without it, it is left alone.
 *
 * @param {Object}   attributes Attributes of core/accordion or core/tabs
 * @param {Object[]} parts      Attributes of its titles and items
 * @return {boolean} Enhanced
 */
export const isEnhanced = ( { dobraTheme, dobraOptions }, parts ) =>
	Boolean( dobraTheme ) ||
	Object.keys( dobraOptions || {} ).length > 0 ||
	parts.some(
		( part ) =>
			part?.dobraOptions ||
			part?.dobraSubtitle ||
			part?.dobraBadge ||
			part?.dobraIcon ||
			part?.dobraHidden
	);

// A renamed theme goes by its new name, and a deleted one leaves the look of WordPress
const findTheme = ( themes, name ) =>
	( themes[ name ] || Object.values( themes ).find( ( { aliases } ) => aliases?.includes( name ) ) )?.name ||
	PLAIN_THEME;

/**
 * Everything that decides how a block looks and works
 *
 * @param {Object}   props
 * @param {string}   props.blockType  Block type
 * @param {Object}   props.attributes Attributes of core/accordion or core/tabs
 * @param {Object}   props.parts      Attributes of core/tab-list and core/tab-panels, by name
 * @param {Object}   props.themes     Themes by id
 * @return {Object} theme id; expected, the values without changes of the block; native, the
 *                  ones WordPress's controls set; values, everything together
 */
export function getLook( { blockType, attributes, parts, themes } ) {
	const defaults = getDefaults( SCHEMAS[ blockType ] );
	const theme = findTheme( themes, attributes.dobraTheme );
	const expected = { ...defaults, ...themes[ theme ]?.values };
	const options = attributes.dobraOptions || {};
	const isAccordion = blockType === 'accordion';
	if ( isAccordion && theme === PLAIN_THEME ) {
		// The icon of WordPress has its own two settings; a theme decides otherwise
		expected[ 'title-icon-show' ] = attributes.showIcon ?? true;
		expected[ 'title-icon-position' ] = attributes.iconPosition === 'left' ? 'box-left' : 'box-right';
	}
	const before = { ...expected, ...options };
	const native = {};
	Object.entries( { [ isAccordion ? 'core/accordion' : 'core/tabs' ]: attributes, ...parts } ).forEach(
		( [ name, part ] ) => Object.assign( native, readNativeOptions( blockType, name, part || {}, before ) )
	);
	// A photo chosen in the sidebar of WordPress, which has no filter: it shows as it is
	const assumed =
		native.backdropImage && ! options.backdrop
			? { ...expected, backdrop: 'photo', backdropBlur: 0, filterStrength: 0, ...options }
			: before;
	const values = { ...assumed, ...native };
	if ( isAccordion ) {
		values.oneAtATime = Boolean( attributes.autoclose );
	} else {
		values.tabsHorizontalAlign = [ 'left', 'right' ].includes( attributes.align ) ? attributes.align : 'center';
	}
	return { theme, expected, options, native, values };
}

/**
 * Differences to store after a change
 *
 * @param {Object} options  Stored now
 * @param {Object} updates  New values; undefined goes back to the theme
 * @param {Object} expected Values without changes of the block
 * @return {Object|undefined} dobraOptions
 */
export function mergeOptions( options, updates, expected ) {
	const merged = Object.fromEntries(
		Object.entries( { ...options, ...updates } ).filter(
			( [ name, value ] ) => value !== undefined && ! isSame( value, expected[ name ] )
		)
	);
	return Object.keys( merged ).length > 0 ? merged : undefined;
}

/**
 * Options of a block that no theme decides, such as its width
 *
 * @param {string} blockType Block type
 * @param {Object} options   Stored options
 * @return {Object|undefined} The ones a new theme leaves alone
 */
export function keepUnthemed( blockType, options = {} ) {
	const unthemed = getUnthemedNames( SCHEMAS[ blockType ] );
	const kept = Object.entries( options ).filter( ( [ name ] ) => unthemed.includes( name ) );
	return kept.length > 0 ? Object.fromEntries( kept ) : undefined;
}
