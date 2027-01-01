/**
 * Controls of the sidebar, made from WordPress's own
 *
 * Each one receives the options it edits and saves them always in the same form, so
 * saved posts and themes keep working.
 *
 * Common props: options (one or more), values (block attributes), save (stores a value per
 * option name), reset (back to the theme), label and isSimple.
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { LineHeightControl } from '@wordpress/block-editor';
import {
	AnglePickerControl as AnglePicker,
	BaseControl,
	Button,
	Flex,
	FlexBlock,
	FontSizePicker,
	RangeControl as Range,
	SelectControl as Select,
	TextControl as Text,
	ToggleControl as Toggle,
} from '@wordpress/components';
import { decodeEntities } from '@wordpress/html-entities';
import { toStoredText } from '../utils/plain-text';
import {
	alignCenter,
	alignLeft,
	alignRight,
	desktop,
	mobile,
	positionCenter,
	positionLeft,
	positionRight,
	tablet,
} from '@wordpress/icons';
import {
	BorderBoxControl,
	BorderControl as Border,
	BorderRadiusControl,
	BoxControl,
	FontAppearanceControl as FontAppearance,
	FontFamilyControl as FontFamily,
	GROUPED_COLORS,
	HStack,
	LetterSpacingControl as LetterSpacing,
	TextDecorationControl as TextDecoration,
	TextTransformControl as TextTransform,
	ToggleGroupControl as ToggleGroup,
	ToggleGroupControlOption,
	ToggleGroupControlOptionIcon,
	UnitControl,
	useSettings,
	VStack,
} from './native';
import { usePalette } from './colors';
import { getEditorSettings } from './settings';
import {
	getRange,
	getUnits,
	hasScreens,
	parseSize,
	readSize,
	removeScreens,
	toSaved,
	writeSize,
} from './sizes';
import { FilterControl, GlassControl } from './BackdropControls';
import { IconRow } from './IconRow';
import { ImageControl } from './ImageControl';
import { ShadowControl } from './ShadowControl';
import { useChosenDevice } from '../hooks/useResponsiveDevice';
import { setGlobalResponsiveDevice } from '../utils/responsive-device';
import { isSame } from '../utils/schema';
import { translateLabel } from '../utils/translate-label';

const NEW_SIZE = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };

export const withMixed = ( label, isMixed ) =>
	isMixed
		? sprintf(
				/* translators: %s: Name of an option whose sides have different values */
				__( '%s (Mixed)', 'dobra-blocks' ),
				label
		  )
		: label;

const getChoices = ( { options } ) =>
	options.map( ( option ) =>
		typeof option === 'string'
			? {
					value: option,
					label: translateLabel( option.charAt( 0 ).toUpperCase() + option.slice( 1 ) ),
			  }
			: { value: option.value, label: translateLabel( option.label ) }
	);

/**
 * Value shared by several options, or undefined when they differ
 *
 * @param {Array} list Values
 * @return {Object} value and isMixed
 */
export const getShared = ( list ) => {
	const isMixed = list.some( ( item ) => ! isSame( item, list[ 0 ] ) );
	return { value: isMixed ? undefined : list[ 0 ], isMixed };
};

/* ---------- Choices ---------- */

function ToggleControl( { options: [ option ], values, save, label } ) {
	const { name, on = true, off = false, help } = option;
	return (
		<Toggle
			__nextHasNoMarginBottom
			label={ label }
			help={ help && translateLabel( help ) }
			checked={ values[ name ] === on }
			onChange={ ( checked ) => save( { [ name ]: checked ? on : off } ) }
		/>
	);
}

function TextControl( { options: [ { name, help } ], values, save, label } ) {
	return (
		<Text
			{ ...NEW_SIZE }
			label={ label }
			help={ help && translateLabel( help ) }
			// WordPress turns "&" into "&amp;" in the posts of people who cannot save any HTML
			value={ decodeEntities( values[ name ] ?? '' ) }
			onChange={ ( value ) => save( { [ name ]: toStoredText( value ) } ) }
		/>
	);
}

/**
 * Options that change together with a choice: discreet titles would keep the colour that was
 * meant for a filled tab. Leaving the choice takes them back, unless the person changed them.
 *
 * @param {Object} option   Option, with "bringsAlong"
 * @param {string} next     New choice
 * @param {Object} values   Values by option
 * @param {Object} expected Values without changes of the block
 * @return {Object} More values to save
 */
function getCompanions( { name, bringsAlong }, next, values, expected ) {
	if ( ! bringsAlong ) {
		return {};
	}
	const { when, values: companions } = bringsAlong;
	const wasOn = when.includes( values[ name ] );
	if ( when.includes( next ) ) {
		return wasOn ? {} : companions;
	}
	return Object.fromEntries(
		Object.keys( companions )
			.filter( ( key ) => wasOn && isSame( values[ key ], companions[ key ] ) )
			.map( ( key ) => [ key, expected[ key ] ] )
	);
}

// One list for several options, such as the numbering of the six heading levels
function SelectControl( { options, values, expected, save, label } ) {
	const { value, isMixed } = getShared( options.map( ( { name } ) => values[ name ] ) );
	const help = options.length === 1 && options[ 0 ].help;
	return (
		<Select
			{ ...NEW_SIZE }
			label={ label }
			help={ help ? translateLabel( help ) : undefined }
			value={ isMixed ? '' : value }
			options={ [
				...( isMixed
					? [ { value: '', label: __( 'Mixed', 'dobra-blocks' ), disabled: true } ]
					: [] ),
				...getChoices( options[ 0 ] ),
			] }
			onChange={ ( next ) =>
				save( {
					...getCompanions( options[ 0 ], next, values, expected ),
					...Object.fromEntries( options.map( ( { name } ) => [ name, next ] ) ),
				} )
			}
		/>
	);
}

const TEXT_ICONS = { left: alignLeft, center: alignCenter, right: alignRight };
const BLOCK_ICONS = { left: positionLeft, center: positionCenter, right: positionRight };
// Letters that fit side by side in the sidebar
const MAX_LETTERS = 26;

function ToggleGroupControl( props ) {
	const {
		options: [ option ],
		values,
		save,
		label,
	} = props;
	const choices = getChoices( option );
	const icons = option.cssProperty === 'text-align' ? TEXT_ICONS : BLOCK_ICONS;
	const isAlignment = choices.length === 3 && choices.every( ( { value } ) => icons[ value ] );
	const isHeading = choices.some( ( { value } ) => value === 'h1' );
	const letters = choices.reduce( ( total, choice ) => total + choice.label.length, 0 );

	if ( ! isAlignment && ! isHeading && letters > MAX_LETTERS ) {
		return <SelectControl { ...props } />;
	}
	return (
		<ToggleGroup
			{ ...NEW_SIZE }
			isBlock
			label={ label }
			value={ values[ option.name ] }
			onChange={ ( value ) => save( { [ option.name ]: value } ) }
		>
			{ choices.map( ( { value, label: choice } ) =>
				isAlignment ? (
					<ToggleGroupControlOptionIcon
						key={ value }
						value={ value }
						icon={ icons[ value ] }
						label={ choice }
					/>
				) : (
					<ToggleGroupControlOption
						key={ value }
						value={ value }
						label={ isHeading && value === 'none' ? '–' : choice }
						aria-label={ choice }
						showTooltip={ isHeading }
					/>
				)
			) }
		</ToggleGroup>
	);
}

/* ---------- Sizes ---------- */

const SCREENS = [
	{ value: 'global', icon: desktop, getLabel: () => __( 'All screens', 'dobra-blocks' ) },
	{ value: 'tablet', icon: tablet, getLabel: () => __( 'Tablet', 'dobra-blocks' ) },
	{ value: 'mobile', icon: mobile, getLabel: () => __( 'Mobile', 'dobra-blocks' ) },
];

/**
 * Screen a size is being set for
 *
 * @param {Object} props Props of the control
 * @return {Object} device, and the buttons to change it
 */
function useScreens( { options, values, save, isSimple } ) {
	const current = useChosenDevice();
	const [ isOpen, setIsOpen ] = useState( false );
	const responsive = options.filter( ( option ) => option.responsive );
	const isSet = responsive.some( ( { name } ) => hasScreens( values[ name ] ) );
	const isOn = responsive.length > 0 && ( isSet || ( isOpen && ! isSimple ) );

	const toggle = () => {
		setIsOpen( ! isOn );
		if ( isOn ) {
			setGlobalResponsiveDevice( 'global' );
			if ( isSet ) {
				save(
					Object.fromEntries(
						responsive.map( ( option ) => [
							option.name,
							removeScreens( option, values[ option.name ] ),
						] )
					)
				);
			}
		}
	};

	return {
		device: isOn ? current : 'global',
		screens: responsive.length > 0 && (
			<span className="dobra-blocks-screens">
				{ isOn &&
					SCREENS.map( ( { value, icon, getLabel } ) => (
						<Button
							key={ value }
							size="small"
							icon={ icon }
							label={ getLabel() }
							isPressed={ current === value }
							onClick={ () => setGlobalResponsiveDevice( value ) }
						/>
					) ) }
				{ ! isSimple && (
					<Button
						className="dobra-blocks-screens__toggle"
						size="small"
						icon={ mobile }
						text={ isOn ? __( 'One value', 'dobra-blocks' ) : undefined }
						label={
							isOn
								? __( 'Use one value on every screen', 'dobra-blocks' )
								: __( 'Set a value per screen', 'dobra-blocks' )
						}
						onClick={ toggle }
					/>
				) }
			</span>
		),
	};
}

function Field( { label, screens, children } ) {
	return (
		<fieldset className="dobra-blocks-field">
			<HStack className="dobra-blocks-field__header">
				<BaseControl.VisualLabel as="legend">{ label }</BaseControl.VisualLabel>
				{ screens }
			</HStack>
			{ children }
		</fieldset>
	);
}

/**
 * Number, unit and slider
 *
 * @param {Object}   props
 * @param {Object}   props.option   Option, for its units and limits
 * @param {string}   props.label    Name for screen readers
 * @param {string}   props.value    Size
 * @param {boolean}  props.isMixed  Whether it stands for different sizes
 * @param {Function} props.onChange Receives the new size, or undefined when emptied
 */
function SizeField( { option, label, value, isMixed, onChange } ) {
	const units = getUnits( option );
	const [ number, ownUnit ] = parseSize( value );
	const unit = ownUnit || units[ 0 ].value;
	const [ min, max, step ] = getRange( option, unit );
	const isFormula = Boolean( value ) && number === undefined;
	return (
		<Flex gap={ 3 } className="dobra-blocks-size">
			<FlexBlock>
				<UnitControl
					{ ...NEW_SIZE }
					hideLabelFromVision
					label={ label }
					value={ isFormula ? '' : value ?? '' }
					placeholder={ isMixed ? __( 'Mixed', 'dobra-blocks' ) : ( isFormula ? __( 'Auto', 'dobra-blocks' ) : undefined ) }
					units={ units.some( ( item ) => item.value === unit ) ? units : [ { value: unit, label: unit }, ...units ] }
					step={ step }
					onChange={ ( next ) => onChange( parseSize( next )[ 0 ] === undefined ? undefined : next ) }
				/>
			</FlexBlock>
			<FlexBlock>
				<Range
					{ ...NEW_SIZE }
					hideLabelFromVision
					label={ label }
					withInputField={ false }
					value={ number ?? min }
					min={ min }
					max={ max }
					step={ step }
					onChange={ ( next ) => onChange( `${ next }${ unit }` ) }
				/>
			</FlexBlock>
		</Flex>
	);
}

function SizeControl( props ) {
	const {
		options: [ option ],
		values,
		save,
		reset,
		label,
	} = props;
	const { device, screens } = useScreens( props );
	const value = values[ option.name ];
	return (
		<Field label={ label } screens={ screens }>
			<SizeField
				option={ option }
				label={ label }
				value={ readSize( option, value, device ) }
				onChange={ ( size ) =>
					size === undefined
						? device === 'global' && reset()
						: save( { [ option.name ]: writeSize( option, value, size, device ) } )
				}
			/>
		</Field>
	);
}

function RangeControl( { options: [ option ], values, save, reset, label } ) {
	const { name, min = 0, max = 1000, step = 1, help } = option;
	return (
		<Range
			{ ...NEW_SIZE }
			label={ label }
			help={ help && translateLabel( help ) }
			value={ Number( values[ name ] ) }
			min={ min }
			max={ max }
			step={ step }
			onChange={ ( value ) => ( value === undefined ? reset() : save( { [ name ]: value } ) ) }
		/>
	);
}

const HALF_TURN = 180;

function AngleControl( { options: [ option ], values, save, label } ) {
	return (
		<AnglePicker
			{ ...NEW_SIZE }
			label={ label }
			value={ parseSize( values[ option.name ] )[ 0 ] ?? 0 }
			onChange={ ( angle ) =>
				save( {
					[ option.name ]: `${ angle > HALF_TURN ? angle - 2 * HALF_TURN : angle }deg`,
				} )
			}
		/>
	);
}

const SIDES = [ 'top', 'right', 'bottom', 'left' ];
const getSide = ( { cssProperty } ) => cssProperty.match( /top|right|bottom|left/ )[ 0 ];

function SpacingControl( props ) {
	const { options, values, save, reset, label } = props;
	const { device, screens } = useScreens( props );
	const bySide = Object.fromEntries( options.map( ( option ) => [ getSide( option ), option ] ) );
	const isMargin = options[ 0 ].cssProperty.startsWith( 'margin' );
	// The alignment of the block decides its margins left and right
	const sides = isMargin ? [ 'top', 'bottom' ] : SIDES;
	const read = ( side ) => readSize( bySide[ side ], values[ bySide[ side ].name ], device );
	return (
		<div className="dobra-blocks-spacing">
			{ screens }
			<BoxControl
				{ ...NEW_SIZE }
				key={ device }
				label={ label }
				values={ Object.fromEntries( sides.map( ( side ) => [ side, read( side ) ] ) ) }
				sides={ sides }
				units={ getUnits( options[ 0 ] ) }
				inputProps={ { min: isMargin ? -Infinity : 0 } }
				allowReset={ false }
				onChange={ ( next ) => {
					const updates = {};
					sides.forEach( ( side ) => {
						if ( next?.[ side ] && next[ side ] !== read( side ) ) {
							const option = bySide[ side ];
							updates[ option.name ] = writeSize( option, values[ option.name ], next[ side ], device );
						}
					} );
					if ( Object.keys( updates ).length > 0 ) {
						save( updates );
					} else if ( ! next || sides.every( ( side ) => ! next[ side ] ) ) {
						reset();
					}
				} }
			/>
		</div>
	);
}

/* ---------- Text ---------- */

const flatten = ( ...lists ) => lists.flatMap( ( list ) => list || [] );

// Fonts every device has, spelled as in saved posts
const getSystemFonts = () => [
	{
		name: __( 'System Default', 'dobra-blocks' ),
		fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
	},
	{ name: 'Arial', fontFamily: 'Arial, Helvetica, sans-serif' },
	{ name: 'Georgia', fontFamily: "Georgia, 'Times New Roman', serif" },
	{
		name: 'Palatino',
		fontFamily: "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
	},
	{ name: 'Courier New', fontFamily: "'Courier New', Courier, monospace" },
	{ name: 'Verdana', fontFamily: 'Verdana, Geneva, sans-serif' },
	{ name: 'Trebuchet MS', fontFamily: "'Trebuchet MS', sans-serif" },
];

function FontFamilyControl( { options: [ { name } ], values, save, label } ) {
	const [ themeFonts, customFonts, defaultFonts ] = useSettings(
		'typography.fontFamilies.theme',
		'typography.fontFamilies.custom',
		'typography.fontFamilies.default'
	);
	const { fontsUrl } = getEditorSettings();
	const value = values[ name ];
	const isInherited = ! value || value === 'inherit';
	const fonts = flatten( themeFonts, customFonts, defaultFonts, getSystemFonts() ).filter(
		( font, index, list ) =>
			list.findIndex( ( { fontFamily } ) => fontFamily === font.fontFamily ) === index
	);
	// Chosen before, but not on this site. It stays in the list after another is chosen: when
	// the selected item disappears, the native list goes back to "Default" by itself
	const [ firstValue ] = useState( value );
	[ firstValue, value ].forEach( ( font ) => {
		if ( font && font !== 'inherit' && ! fonts.some( ( { fontFamily } ) => fontFamily === font ) ) {
			fonts.push( { name: font.split( ',' )[ 0 ].replace( /["']/g, '' ), fontFamily: font } );
		}
	} );
	return (
		<VStack spacing={ 2 }>
			<FontFamily
				{ ...NEW_SIZE }
				label={ label }
				fontFamilies={ fonts }
				value={ isInherited ? '' : value }
				onChange={ ( font ) => ( font ? save( { [ name ]: font } ) : save( { [ name ]: 'inherit' } ) ) }
			/>
			{ fontsUrl && (
				<Button variant="link" href={ fontsUrl } target="_blank">
					{ __( 'Add fonts', 'dobra-blocks' ) }
				</Button>
			) }
		</VStack>
	);
}

function FontSizeControl( props ) {
	const {
		options: [ option ],
		values,
		save,
		reset,
		label,
	} = props;
	const { device, screens } = useScreens( props );
	const [ themeSizes, customSizes, defaultSizes ] = useSettings(
		'typography.fontSizes.theme',
		'typography.fontSizes.custom',
		'typography.fontSizes.default'
	);
	const sizes = [ customSizes, themeSizes, defaultSizes ].find( ( list ) => list?.length > 0 ) || [];
	const value = values[ option.name ];
	return (
		<Field label={ label } screens={ screens }>
			<FontSizePicker
				{ ...NEW_SIZE }
				key={ device }
				fontSizes={ sizes }
				units={ getUnits( option ).map( ( unit ) => unit.value ) }
				value={ readSize( option, value, device ) }
				withReset={ false }
				withSlider
				onChange={ ( next ) => {
					if ( next ) {
						const size = typeof next === 'number' ? `${ next }px` : next;
						save( { [ option.name ]: writeSize( option, value, size, device ) } );
					} else if ( device === 'global' ) {
						reset();
					}
				} }
			/>
		</Field>
	);
}

function LineHeight( { options: [ option ], values, save, reset } ) {
	return (
		<LineHeightControl
			{ ...NEW_SIZE }
			__unstableInputWidth="100%"
			value={ readSize( option, values[ option.name ] ) }
			onChange={ ( value ) =>
				value ? save( { [ option.name ]: toSaved( option, String( value ) ) } ) : reset()
			}
		/>
	);
}

function LetterSpacingControl( { options: [ option ], values, save, reset } ) {
	const value = readSize( option, values[ option.name ] );
	return (
		<LetterSpacing
			{ ...NEW_SIZE }
			__unstableInputWidth="100%"
			value={ parseSize( value )[ 0 ] === undefined ? '' : value }
			onChange={ ( next ) =>
				parseSize( next )[ 0 ] === undefined ? reset() : save( { [ option.name ]: next } )
			}
		/>
	);
}

function TextTransformControl( { options: [ { name } ], values, save, reset } ) {
	return (
		<TextTransform
			{ ...NEW_SIZE }
			value={ values[ name ] }
			onChange={ ( value ) => ( value ? save( { [ name ]: value } ) : reset() ) }
		/>
	);
}

const LINES = [ 'underline', 'overline', 'line-through' ];
const joinLines = ( lines ) => LINES.filter( ( line ) => lines.includes( line ) ).join( ' ' ) || 'none';

function TextDecorationControl( { options: [ { name } ], values, save, reset } ) {
	const lines = String( values[ name ] ?? '' ).split( ' ' ).filter( ( line ) => LINES.includes( line ) );
	const main = [ 'underline', 'line-through' ].find( ( line ) => lines.includes( line ) );
	const others = lines.filter( ( line ) => line !== main );
	const names = {
		underline: __( 'Underline', 'dobra-blocks' ),
		overline: __( 'Overline', 'dobra-blocks' ),
		'line-through': __( 'Line Through', 'dobra-blocks' ),
	};
	const available = LINES.filter( ( line ) => line !== main && ( main || line === 'overline' ) );
	return (
		<VStack spacing={ 2 }>
			<TextDecoration
				{ ...NEW_SIZE }
				value={ main ?? ( others.length > 0 ? undefined : 'none' ) }
				onChange={ ( line ) => {
					if ( ! line ) {
						reset();
					} else {
						save( { [ name ]: line === 'none' ? 'none' : joinLines( [ line, ...others ] ) } );
					}
				} }
			/>
			<Select
				{ ...NEW_SIZE }
				label={ __( 'Second line', 'dobra-blocks' ) }
				value={ others.join( ' ' ) }
				options={ [
					{ value: '', label: __( 'None', 'dobra-blocks' ) },
					...available.map( ( line ) => ( { value: line, label: names[ line ] } ) ),
					...( available.length > 1
						? [
								{
									value: available.join( ' ' ),
									label: available.map( ( line ) => names[ line ] ).join( ' + ' ),
								},
						  ]
						: [] ),
				] }
				onChange={ ( line ) => save( { [ name ]: joinLines( [ main, ...line.split( ' ' ) ] ) } ) }
			/>
		</VStack>
	);
}

const WEIGHTS = { normal: '400', bold: '700' };
const toWeight = ( weight ) => WEIGHTS[ weight ] ?? String( weight ?? '400' );

function FontAppearanceControl( { options, values, save, reset, expected, label } ) {
	const weight = options.find( ( option ) => option.cssProperty === 'font-weight' );
	const style = options.find( ( option ) => option.cssProperty === 'font-style' );
	const currentStyle = style ? values[ style.name ] : 'normal';
	const isSlanted = [ 'italic', 'oblique' ].includes( currentStyle );
	// The control calls itself "Appearance"; a weight on its own is of a particular state
	const isAlone = options.length === 1;
	return (
		<VStack spacing={ 2 }>
			{ isAlone && <BaseControl.VisualLabel>{ label }</BaseControl.VisualLabel> }
			<FontAppearance
				{ ...NEW_SIZE }
				hideLabelFromVision={ isAlone }
				hasFontStyles={ Boolean( style ) }
				hasFontWeights={ Boolean( weight ) }
				value={ {
					fontWeight: weight && toWeight( values[ weight.name ] ),
					fontStyle: style && ( isSlanted ? 'italic' : 'normal' ),
				} }
				onChange={ ( { fontStyle, fontWeight } ) => {
					if ( ! fontStyle && ! fontWeight ) {
						reset();
						return;
					}
					const updates = {};
					if ( weight && fontWeight && fontWeight !== toWeight( values[ weight.name ] ) ) {
						const theme = expected[ weight.name ];
						updates[ weight.name ] =
							toWeight( theme ) === fontWeight ? theme : toSaved( weight, fontWeight );
					}
					if ( style && fontStyle && ( fontStyle === 'italic' ) !== isSlanted ) {
						updates[ style.name ] = fontStyle;
					}
					save( updates );
				} }
			/>
			{ isSlanted && (
				<Toggle
					__nextHasNoMarginBottom
					label={ __( 'Oblique instead of italic', 'dobra-blocks' ) }
					checked={ currentStyle === 'oblique' }
					onChange={ ( oblique ) => save( { [ style.name ]: oblique ? 'oblique' : 'italic' } ) }
				/>
			) }
		</VStack>
	);
}

/* ---------- Borders ---------- */

const PARTS = [ 'color', 'width', 'style' ];
const NATIVE_STYLES = [ 'solid', 'dashed', 'dotted' ];

/**
 * Read and save borders the same way, whether each side is an option or one option has all
 *
 * @param {Object[]} options Options of the border
 * @param {Object}   values  Block attributes
 * @param {Object}   palette Palette of the site
 * @return {Object} sides, read( side ) and getUpdates( borders by side )
 */
function getBorders( options, values, palette ) {
	const list = options.map( ( option ) => {
		const [ , side, part ] =
			option.cssProperty?.match( /^border-(top|right|bottom|left)-(color|width|style)$/ ) || [];
		// "border-bottom-color" of an option that names its part is one border, not one side
		return option.borderPart ? { option, part: option.borderPart } : { option, side, part };
	} );
	const own = [ ...new Set( list.map( ( { side } ) => side ).filter( Boolean ) ) ];
	const sides = own.length > 0 ? SIDES.filter( ( side ) => own.includes( side ) ) : SIDES;
	const find = ( side, part ) =>
		list.find( ( item ) => item.part === part && ( ! item.side || item.side === side ) );

	const read = ( side ) => {
		const border = {};
		PARTS.forEach( ( part ) => {
			const item = find( side, part );
			if ( ! item ) {
				return;
			}
			const saved = values[ item.option.name ];
			const value = saved?.[ side ] ?? saved;
			border[ part ] =
				part === 'width' ? readSize( item.option, value ) : part === 'color' ? palette.resolve( value ) : value;
		} );
		return border;
	};

	return {
		sides,
		read,
		has: ( part ) => list.some( ( item ) => item.part === part ),
		getUpdates: ( borders ) => {
			const updates = {};
			sides.forEach( ( side ) => {
				PARTS.forEach( ( part ) => {
					const item = find( side, part );
					const value = borders[ side ]?.[ part ];
					if ( ! item || value === undefined || value === read( side )[ part ] ) {
						return;
					}
					const { name } = item.option;
					const next =
						part === 'width'
							? toSaved( item.option, value )
							: part === 'color'
							? palette.link( value )
							: value;
					const before = updates[ name ] ?? values[ name ];
					updates[ name ] =
						typeof before === 'object' && before !== null ? { ...before, [ side ]: next } : next;
				} );
			} );
			return updates;
		},
	};
}

/**
 * What the native control means by a change
 *
 * It drops the color and the style of a border when its width becomes zero, and brings them
 * back only while the control stays open. Here they are kept.
 *
 * @param {Object} next   Border from the control
 * @param {Object} before Border shown until now
 * @return {Object} Only what the person changed
 */
function readBorderChange( next = {}, before = {} ) {
	const isZero = ( width ) => parseSize( width )[ 0 ] === 0;
	const change = {};
	PARTS.forEach( ( part ) => {
		if ( next[ part ] !== undefined && next[ part ] !== before[ part ] ) {
			change[ part ] = next[ part ];
		}
	} );
	if ( change.width !== undefined && isZero( change.width ) ) {
		return { width: change.width };
	}
	if ( isZero( before.width ) && change.width !== undefined && ( change.style ?? before.style ) === 'none' ) {
		change.style = 'solid';
	}
	return change;
}

function BorderControl( { options, values, save, label, isSimple } ) {
	const palette = usePalette();
	const { sides, read, has, getUpdates } = getBorders( options, values, palette );
	const borders = Object.fromEntries( sides.map( ( side ) => [ side, read( side ) ] ) );
	const shared = {};
	let isMixed = false;
	PARTS.forEach( ( part ) => {
		const result = getShared( sides.map( ( side ) => borders[ side ][ part ] ) );
		shared[ part ] = result.value;
		isMixed = isMixed || result.isMixed;
	} );
	const saveAll = ( change ) =>
		save( getUpdates( Object.fromEntries( sides.map( ( side ) => [ side, change ] ) ) ) );

	const common = {
		__next40pxDefaultSize: true,
		size: '__unstable-large',
		colors: palette.settings.colors,
		disableCustomColors: palette.settings.disableCustomColors,
		enableAlpha: true,
		enableStyle: has( 'style' ),
		__experimentalIsRenderedInSidebar: true,
		...GROUPED_COLORS,
	};
	// Widths of the other blocks are one number for the whole border
	const canSplit = ! isSimple && sides.length === 4 && options.some( ( option ) => ! option.borderPart );

	return (
		<VStack spacing={ 2 }>
			{ canSplit ? (
				<BorderBoxControl
					{ ...common }
					label={ label }
					value={ isMixed ? borders : shared }
					onChange={ ( next ) => {
						const isSplit = next && SIDES.some( ( side ) => side in next );
						save(
							getUpdates(
								Object.fromEntries(
									sides.map( ( side ) => [
										side,
										readBorderChange( isSplit ? next[ side ] : next, borders[ side ] ),
									] )
								)
							)
						);
					} }
				/>
			) : (
				<Border
					{ ...common }
					label={ withMixed( label, isMixed ) }
					value={ shared }
					shouldSanitizeBorder={ false }
					withSlider
					width="50%"
					onChange={ ( next ) => saveAll( readBorderChange( next, shared ) ) }
				/>
			) }
			{ has( 'style' ) && (
				<Select
					{ ...NEW_SIZE }
					label={ __( 'Other border styles', 'dobra-blocks' ) }
					value={ NATIVE_STYLES.includes( shared.style ) ? '' : shared.style ?? '' }
					options={ [
						{ value: '', label: '–' },
						...getChoices( options.find( ( option ) => option.options ) ).filter(
							( { value } ) => ! NATIVE_STYLES.includes( value )
						),
					] }
					onChange={ ( style ) => saveAll( { style: style || 'solid' } ) }
				/>
			) }
		</VStack>
	);
}

const CORNERS = [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ];
const toCorner = ( { cssProperty } ) => {
	const [ , vertical, horizontal ] = cssProperty.match( /(top|bottom)-(left|right)/ ) || [];
	return vertical && `${ vertical }${ horizontal === 'left' ? 'Left' : 'Right' }`;
};
const toPresetVar = ( value ) =>
	String( value ).replace( /^var:preset\|([\w-]+)\|(.+)$/, 'var(--wp--preset--$1--$2)' );
const fromPresetVar = ( value ) =>
	value?.replace( /^var\(--wp--preset--(border-radius)--([\w-]+)\)$/, 'var:preset|$1|$2' );

function RadiusControl( { options, values, save, reset, label, isSimple } ) {
	const [ option ] = options;
	const isOneOption = options.length === 1;
	const saved = values[ option.name ];
	const getOption = ( corner ) => options.find( ( item ) => toCorner( item ) === corner );
	const corner = { ...option, default: isOneOption ? 0 : option.default, unit: isOneOption ? saved?.unit : undefined };
	const read = ( name ) =>
		isOneOption
			? readSize( corner, saved?.[ name ] ?? saved )
			: readSize( getOption( name ), values[ getOption( name ).name ] );
	const current = Object.fromEntries( CORNERS.map( ( name ) => [ name, read( name ) ] ) );
	const { value, isMixed } = getShared( Object.values( current ) );

	const saveCorners = ( next ) => {
		const sizes = CORNERS.map( ( name ) =>
			toPresetVar( ( typeof next === 'string' ? next : next?.[ name ] ) || current[ name ] )
		);
		if ( ! next || ( typeof next === 'object' && ! Object.values( next ).some( Boolean ) ) ) {
			reset();
		} else if ( isOneOption ) {
			const inPixels = { ...corner, unit: 'px' };
			save( {
				[ option.name ]: {
					...Object.fromEntries(
						CORNERS.map( ( name, index ) => [ name, toSaved( inPixels, sizes[ index ] ) ] )
					),
					...( option.default?.unit && { unit: 'px' } ),
				},
			} );
		} else {
			save(
				Object.fromEntries(
					CORNERS.map( ( name, index ) => [
						getOption( name ).name,
						toSaved( getOption( name ), sizes[ index ] ),
					] )
				)
			);
		}
	};

	if ( isSimple ) {
		return (
			<Field label={ label }>
				<SizeField
					option={ { cssProperty: 'border-radius' } }
					label={ label }
					value={ value }
					isMixed={ isMixed }
					onChange={ saveCorners }
				/>
			</Field>
		);
	}
	return (
		<BorderRadiusControl
			{ ...NEW_SIZE }
			values={ Object.fromEntries(
				Object.entries( current ).map( ( [ name, size ] ) => [ name, fromPresetVar( size ) ] )
			) }
			onChange={ saveCorners }
		/>
	);
}

/**
 * Controls by the name the schemas give them
 */
export const CONTROLS = {
	AngleControl,
	BorderControl,
	FilterControl,
	FontAppearanceControl,
	FontFamilyControl,
	FontSizeControl,
	GlassControl,
	IconPicker: IconRow,
	ImageControl,
	LetterSpacingControl,
	LineHeightControl: LineHeight,
	RadiusControl,
	RangeControl,
	SelectControl,
	ShadowControl,
	SizeControl,
	SpacingControl,
	TextControl,
	TextDecorationControl,
	TextTransformControl,
	ToggleControl,
	ToggleGroupControl,
};
