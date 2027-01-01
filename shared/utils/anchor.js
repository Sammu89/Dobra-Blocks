/**
 * Names of headings in the address of a page
 *
 * The server gives them too: dobra_blocks_make_anchor() in server/toc-list.php.
 *
 * @package
 * @since 1.0.0
 */

/**
 * @param {string}   text    Text of the heading
 * @param {Function} isTaken Whether a name is in use
 * @return {string} Name for its "id"
 */
export function makeAnchor( text, isTaken ) {
	const base =
		text
			.normalize( 'NFD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.normalize( 'NFC' )
			.toLowerCase()
			.replace( /[^\p{L}\p{M}\p{N}]+/gu, '-' )
			.replace( /^-+|-+$/g, '' ) || 'section';
	let anchor = base;
	for ( let number = 2; isTaken( anchor ); number++ ) {
		anchor = `${ base }-${ number }`;
	}
	return anchor;
}
