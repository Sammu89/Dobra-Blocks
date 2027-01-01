/**
 * Options that follow another one until someone chooses a value for them
 *
 * In the schema: "follows": { "option": name, "css": value in the stylesheet, "min": number }.
 * Their default stays what is saved, so the HTML of existing posts does not change.
 *
 * @package
 * @since 1.0.0
 */

import { isSame } from './schema';

/**
 * Whether nobody, neither a theme nor the block, chose a value for an option
 *
 * @param {Object} attributes   Block attributes
 * @param {string} name         Option
 * @param {*}      defaultValue Its default
 * @return {boolean} Follows
 */
export const isFollowing = ( attributes, name, defaultValue ) =>
	isSame( attributes[ name ], defaultValue );

/**
 * What the sidebar shows for the options that follow another
 *
 * @param {Object} options    Options of the schema
 * @param {Object} attributes Block attributes
 * @return {Object} Values by option
 */
export function getFollowedValues( options, attributes ) {
	const values = {};
	Object.entries( options ).forEach( ( [ name, { follows, default: defaultValue } ] ) => {
		if ( follows && isFollowing( attributes, name, defaultValue ) ) {
			const value = attributes[ follows.option ];
			values[ name ] = typeof value === 'number' ? Math.max( follows.min ?? 0, value ) : value;
		}
	} );
	return values;
}

/**
 * Keep a choice that happens to be the default: written another way, "1px" instead of 1,
 * "#DDDDDD" instead of "#dddddd" and "700" instead of "bold", it looks the same and is not taken for "nobody chose"
 *
 * @param {Object} options Options of the schema
 * @param {Object} updates Values chosen by the person
 * @return {Object} Values to save
 */
export function keepChosenDefaults( options, updates ) {
	return Object.fromEntries(
		Object.entries( updates ).map( ( [ name, value ] ) => {
			const { follows, default: defaultValue } = options[ name ] || {};
			if ( ! follows || ! isSame( value, defaultValue ) ) {
				return [ name, value ];
			}
			if ( typeof value === 'string' ) {
				return [ name, value === 'bold' ? '700' : value ];
			}
			return [
				name,
				typeof value === 'number'
					? `${ value }px`
					: Object.fromEntries(
							Object.entries( value ).map( ( [ side, color ] ) => [ side, color.toUpperCase() ] )
					  ),
			];
		} )
	);
}
