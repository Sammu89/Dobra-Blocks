/**
 * Options of a block as CSS variables, in the editor and in the saved HTML
 *
 * The rows come from shared/config/{block}-css-vars-generated.json.
 *
 * @package
 * @since 1.0.0
 */

// The build writes the default values of the stylesheets with the same function
import { toCssValue } from '../../tools/generators/css-value';
import { isFollowing } from './followed-options';
import { isSame } from './schema';
import { buildBoxShadow } from './shadow-utils';

const isEmpty = ( value ) => value === null || value === undefined;

/**
 * Add the variables of one option
 *
 * @param {Object} styles Variables so far
 * @param {Object} row    Row of the option
 * @param {*}      value  Its value; "tablet" and "mobile" hold the ones of these screens
 */
function addVars( styles, { cssVar, unit = 'px', responsive, shadow, valueMap }, value ) {
	const add = ( name, raw ) => {
		let text;
		if ( shadow ) {
			text = buildBoxShadow( raw );
		} else {
			text = valueMap ? valueMap[ raw ] : toCssValue( raw, unit );
		}
		if ( ! isEmpty( text ) ) {
			styles[ name ] = text;
		}
	};

	add( cssVar, value );
	if ( responsive ) {
		// Every device variable has its own default, so all three must be set
		const tablet = value.tablet ?? value;
		add( `${ cssVar }-tablet`, tablet );
		add( `${ cssVar }-mobile`, value.mobile ?? tablet );
	}
}

/**
 * Every option, for a block in the editor
 *
 * @param {Object} rows   Rows of the block
 * @param {Object} values Value of every option
 * @return {Object} CSS variables
 */
export function buildEditorCssVars( rows, values ) {
	const styles = {};
	Object.entries( rows ).forEach( ( [ name, row ] ) => {
		if ( isEmpty( values[ name ] ) ) {
			return;
		}
		if ( row.follows && isFollowing( values, name, row.default ) ) {
			styles[ row.cssVar ] = row.follows;
		} else {
			addVars( styles, row, values[ name ] );
		}
	} );
	return styles;
}

/**
 * Only what a block has different from its theme, for the saved HTML
 *
 * @param {Object} rows           Rows of the block
 * @param {Object} customizations Options changed in the block
 * @param {Object} attributes     Block attributes, for the options themes do not have
 * @return {Object} CSS variables
 */
export function buildSavedCssVars( rows, customizations, attributes ) {
	const styles = {};
	Object.entries( customizations || {} ).forEach( ( [ name, value ] ) => {
		if ( rows[ name ] && ! rows[ name ].own && ! isEmpty( value ) ) {
			addVars( styles, rows[ name ], value );
		}
	} );
	Object.entries( rows ).forEach( ( [ name, row ] ) => {
		// Defaults are left out, so an option added later does not change the HTML of posts saved
		// without it. Options marked "alwaysSaved" have no default here and are always written.
		if ( row.own && ! isEmpty( attributes[ name ] ) && ! isSame( attributes[ name ], row.default ) ) {
			addVars( styles, row, attributes[ name ] );
		}
	} );
	return styles;
}
