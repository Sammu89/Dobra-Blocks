/**
 * Sizes: how options save them and how controls show them
 *
 * A size is saved as text ("1.5rem"). Some options, whose default is a number, save a number
 * while the unit is pixels. A size that changes with the screen is saved as an object:
 * { value: 16, unit: 'px', tablet: { value: 14, unit: 'px' }, mobile: { … } }.
 *
 * @package
 * @since 1.0.0
 */

const UNITLESS = [ 'line-height', 'font-weight', 'z-index', 'opacity' ];

// Lowest, highest and step of the slider
const RANGES = {
	px: [ 0, 100, 1 ],
	rem: [ 0, 10, 0.1 ],
	em: [ 0, 10, 0.1 ],
	'%': [ 0, 100, 1 ],
	vw: [ 0, 100, 1 ],
	vh: [ 0, 100, 1 ],
	ms: [ 0, 3000, 50 ],
	s: [ 0, 3, 0.05 ],
	deg: [ -180, 180, 1 ],
};
const OFFSETS = { px: [ -200, 200, 1 ], rem: [ -20, 20, 0.1 ], em: [ -20, 20, 0.1 ] };
const PROPERTIES = {
	width: { units: [ 'px', '%', 'rem', 'em', 'vw' ], px: [ 0, 1920, 1 ], rem: [ 0, 120, 0.5 ], em: [ 0, 120, 0.5 ] },
	top: { units: [ 'px', '%', 'rem', 'em', 'vh' ], ...OFFSETS },
	left: { units: [ 'px', '%', 'rem', 'em' ], ...OFFSETS },
	'border-radius': { units: [ 'px', 'rem', 'em', '%' ] },
	'border-width': { units: [ 'px', 'rem', 'em' ], px: [ 0, 20, 1 ], rem: [ 0, 2, 0.1 ], em: [ 0, 2, 0.1 ] },
	'transition-duration': { units: [ 'ms', 's' ] },
	'text-decoration-thickness': { units: [ 'px', 'em', 'rem' ], px: [ 0, 10, 1 ], em: [ 0, 1, 0.05 ], rem: [ 0, 1, 0.05 ] },
};
const DEFAULT_UNITS = [ 'px', 'rem', 'em', '%' ];

/**
 * Split a size
 *
 * @param {string|number} size Size
 * @return {Array} Number and unit; both undefined for words and formulas
 */
export function parseSize( size ) {
	const [ , number, unit ] = String( size ?? '' ).trim().match( /^(-?\d*\.?\d+)\s*([a-z%]*)$/i ) || [];
	return number === undefined ? [] : [ Number( number ), unit ];
}

const getUnit = ( option ) =>
	option.unit ??
	( parseSize( option.default )[ 1 ] || ( UNITLESS.includes( option.cssProperty ) ? '' : 'px' ) );

const toText = ( value, unit ) => {
	if ( value === undefined || value === null || value === '' ) {
		return undefined;
	}
	if ( typeof value === 'object' ) {
		return toText( value.value, value.unit || unit );
	}
	const [ number, ownUnit ] = parseSize( value );
	return number !== undefined && ! ownUnit ? `${ number }${ unit }` : String( value );
};

const toObject = ( size ) => {
	const [ value, unit ] = parseSize( size );
	return value === undefined ? { value: size, unit: '' } : { value, unit };
};

/**
 * Whether a value changes with the screen
 *
 * @param {*} value Saved value
 * @return {boolean} Has a tablet or mobile value
 */
export const hasScreens = ( value ) => value?.tablet !== undefined || value?.mobile !== undefined;

/**
 * Size of an option on one screen, as text
 *
 * @param {Object} option Option
 * @param {*}      value  Saved value
 * @param {string} device global, tablet or mobile
 * @return {string|undefined} Size
 */
export function readSize( option, value, device = 'global' ) {
	const unit = getUnit( option );
	const mobile = device === 'mobile' ? toText( value?.mobile, unit ) : undefined;
	const tablet = device !== 'global' ? toText( value?.tablet, unit ) : undefined;
	return mobile ?? tablet ?? toText( value, unit );
}

/**
 * A size in the form the option saves it
 *
 * @param {Object} option Option
 * @param {string} size   Size, as text
 * @return {string|number} Value to save
 */
export function toSaved( option, size ) {
	const [ number, unit ] = parseSize( size );
	if ( number !== undefined && ( ! unit || unit === getUnit( option ) ) ) {
		if ( typeof option.default === 'number' ) {
			return number;
		}
		if ( parseSize( option.default )[ 1 ] === '' ) {
			return String( number );
		}
	}
	return size;
}

/**
 * Change the size of an option on one screen
 *
 * @param {Object} option Option
 * @param {*}      value  Saved value
 * @param {string} size   New size
 * @param {string} device global, tablet or mobile
 * @return {*} Value to save
 */
export function writeSize( option, value, size, device = 'global' ) {
	if ( device === 'global' && ! hasScreens( value ) ) {
		return toSaved( option, size );
	}
	const { tablet, mobile } = value || {};
	return {
		...toObject( device === 'global' ? size : readSize( option, value ) ),
		...( tablet !== undefined && { tablet } ),
		...( mobile !== undefined && { mobile } ),
		...( device !== 'global' && { [ device ]: toObject( size ) } ),
	};
}

/**
 * The same size on every screen
 *
 * @param {Object} option Option
 * @param {*}      value  Saved value
 * @return {string|number} Value to save
 */
export const removeScreens = ( option, value ) => toSaved( option, readSize( option, value ) );

/**
 * Units a size can have
 *
 * @param {Object} option Option
 * @return {Object[]} Units, as UnitControl wants them
 */
export function getUnits( option ) {
	const known = PROPERTIES[ option.cssProperty ]?.units ?? DEFAULT_UNITS;
	const own = getUnit( option );
	const units = option.units ?? ( RANGES[ own ] && ! known.includes( own ) ? [ own ] : known );
	return units.map( ( unit ) => ( { value: unit, label: unit } ) );
}

/**
 * Limits of the slider
 *
 * @param {Object} option Option
 * @param {string} unit   Current unit
 * @return {number[]} Lowest, highest and step
 */
export function getRange( option, unit ) {
	const [ min, max, step ] =
		PROPERTIES[ option.cssProperty ]?.[ unit ] ?? RANGES[ unit ] ?? RANGES.px;
	return ! unit || unit === getUnit( option )
		? [ option.min ?? min, option.max ?? max, option.step ?? step ]
		: [ option.min < 0 ? -max : min, max, step ];
}
