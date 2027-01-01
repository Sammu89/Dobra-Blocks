/**
 * Take the colours and other styles of WordPress out of an element
 *
 * They reach it through the variables of the theme, where the ones for the mouse and for the
 * open tab can still win.
 *
 * @package
 * @since 1.0.0
 */

const PRESET =
	/^has-(background|text-color|border-color|.+-(color|background|background-color|gradient-background|border-color|font-size|font-family))$/;

/**
 * @param {Object}   props  Props of the element
 * @param {string[]} starts Starts of the names of the CSS properties to take out
 * @return {Object} Props
 */
export function withoutNativeStyle( { className = '', style = {}, ...props }, starts ) {
	return {
		...props,
		className: className
			.split( ' ' )
			.filter( ( name ) => name && ! PRESET.test( name ) )
			.join( ' ' ),
		style: Object.fromEntries(
			Object.entries( style ).filter( ( [ name ] ) => ! starts.some( ( start ) => name.startsWith( start ) ) )
		),
	};
}
