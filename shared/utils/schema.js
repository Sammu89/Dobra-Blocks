/**
 * Attributes and defaults of a block, read from its editor schema
 *
 * @package
 * @since 1.0.0
 */

/**
 * Whether two values of an option are equal
 *
 * @param {*} a Value
 * @param {*} b Value
 * @return {boolean} Same value
 */
export const isSame = ( a, b ) =>
	a === b ||
	( typeof a === 'object' && a !== null && JSON.stringify( a ) === JSON.stringify( b ) );

const cached = ( compute ) => {
	const results = new WeakMap();
	return ( schema ) => {
		if ( ! results.has( schema ) ) {
			results.set( schema, compute( schema ) );
		}
		return results.get( schema );
	};
};

/**
 * Attribute definitions for registerBlockType
 */
export const getBlockAttributes = cached( ( { attributes } ) =>
	Object.fromEntries(
		Object.entries( attributes ).map( ( [ name, { type, default: value } ] ) => [
			name,
			{ type, default: value },
		] )
	)
);

/**
 * Default value of every option that has one
 */
export const getDefaults = cached( ( { attributes } ) =>
	Object.fromEntries(
		Object.entries( attributes )
			.filter( ( [ , option ] ) => option.default !== undefined )
			.map( ( [ name, option ] ) => [ name, option.default ] )
	)
);

/**
 * Names a theme never stores
 */
export const getUnthemedNames = cached( ( { attributes } ) => [
	...Object.keys( attributes ).filter( ( name ) => ! attributes[ name ].themeable ),
	'customizations',
] );
