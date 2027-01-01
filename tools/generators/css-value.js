/**
 * CSS value formatting, shared by the generators and by the blocks (shared/utils/css-vars.js)
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const UNITLESS = [ 'line-height', 'font-weight', 'z-index', 'opacity' ];

/**
 * Unit that a bare number needs for an attribute
 *
 * @param {Object} attr - Schema attribute
 * @return {string} Unit, or an empty string for unitless properties
 */
function getNumberUnit( attr ) {
	return attr.unit ?? ( UNITLESS.includes( attr.cssProperty ) ? '' : 'px' );
}

/* eslint-disable */
function toCssValue( value, unit ) {
	if ( value === null || value === undefined ) {
		return null;
	}
	if ( typeof value === 'number' ) {
		return unit ? `${ value }${ unit }` : String( value );
	}
	if ( typeof value !== 'object' ) {
		// Some attributes store their number as text ("4"). Names of fonts lose their quotes, where
		// CSS does not need them: WordPress 7.0 cuts styles with quotes in posts of authors
		return unit && /^-?[0-9.]+$/.test( value )
			? `${ value }${ unit }`
			: String( value ).replace( /(["'])([a-z_][\w-]*(?: [a-z_][\w-]*)*)\1/gi, '$2' );
	}
	if ( Array.isArray( value ) ) {
		return null;
	}
	const ownUnit = value.unit || unit;
	if ( value.value !== undefined ) {
		return toCssValue( value.value, ownUnit );
	}
	const keys =
		value.topLeft !== undefined
			? [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ]
			: [ 'top', 'right', 'bottom', 'left' ];
	const sides = keys.map( ( key ) => toCssValue( value[ key ], ownUnit ) );
	if ( sides.some( ( side ) => side === null || side === '' ) ) {
		return null;
	}
	return sides.every( ( side ) => side === sides[ 0 ] ) ? sides[ 0 ] : sides.join( ' ' );
}
/* eslint-enable */

module.exports = { getNumberUnit, toCssValue };
