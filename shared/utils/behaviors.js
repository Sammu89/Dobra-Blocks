/**
 * Behaviour options as data attributes
 *
 * The block writes them, the page script reads them, both from the same generated list.
 * To add one, give the option a "dataAttr" in its schema.
 *
 * @package
 * @since 1.0.0
 */

const format = ( value ) => ( Array.isArray( value ) ? value.join( ',' ) : value );

/**
 * Data attributes for a block's behaviour options
 *
 * Options that are not "alwaysSaved" are left out while they have their default value, so
 * adding an option does not change the HTML of posts that were saved without it.
 *
 * @param {Object}  behaviors  Generated list of the block
 * @param {Object}  attributes Block attributes
 * @param {boolean} everything Include defaults too (editor)
 * @return {Object} Attributes for the block's root element
 */
export function getBehaviorAttributes( behaviors, attributes, everything = false ) {
	const result = {};
	Object.entries( behaviors ).forEach( ( [ name, option ] ) => {
		const value = format( attributes[ name ] ?? option.default );
		if ( everything || option.alwaysSaved || value !== format( option.default ) ) {
			result[ option.data ] = value;
		}
	} );
	return result;
}

/**
 * CSS variables of behaviour options that also have one (list numbering)
 *
 * @param {Object} behaviors  Generated list of the block
 * @param {Object} attributes Block attributes
 * @return {Object} CSS variable map
 */
export function getBehaviorVars( behaviors, attributes ) {
	return Object.fromEntries(
		Object.entries( behaviors )
			.filter( ( [ , option ] ) => option.inlineVar )
			.map( ( [ name, option ] ) => [ option.inlineVar, attributes[ name ] ?? option.default ] )
	);
}

/**
 * Behaviour options of a block on the page
 *
 * @param {Object}  behaviors Generated list of the block
 * @param {Element} element   The block's root element
 * @return {Object} Values by option name
 */
export function readBehaviors( behaviors, element ) {
	return Object.fromEntries(
		Object.entries( behaviors ).map( ( [ name, option ] ) => {
			const text = element.getAttribute( option.data );
			if ( text === null ) {
				return [ name, option.default ];
			}
			switch ( option.type ) {
				case 'boolean':
					return [ name, text === 'true' ];
				case 'number':
					return [ name, Number( text ) ];
				case 'numbers':
					return [ name, text.split( ',' ).filter( Boolean ).map( Number ) ];
				case 'array':
					return [ name, text.split( ',' ).filter( Boolean ) ];
				default:
					return [ name, text ];
			}
		} )
	);
}
