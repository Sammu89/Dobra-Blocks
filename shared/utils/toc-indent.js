/**
 * Indentation and sections of table of contents entries, shared by the editor preview and the page
 *
 * @package
 * @since 1.0.0
 */

/**
 * Indent level of every entry
 *
 * @param {number[]} levels       Heading level (1 to 6) of each entry, in order
 * @param {boolean}  hierarchical True to indent relative to the entries above,
 *                                false to indent by absolute level (H1 = 0, H2 = 1...)
 * @return {number[]} Indent level per entry
 */
export function getIndentLevels( levels, hierarchical ) {
	if ( ! hierarchical ) {
		return levels.map( ( level ) => level - 1 );
	}
	const parents = [];
	return levels.map( ( level ) => {
		while ( parents.length > 0 && parents[ parents.length - 1 ] >= level ) {
			parents.pop();
		}
		parents.push( level );
		return parents.length - 1;
	} );
}

/**
 * Position of the entry each one is below
 *
 * @param {number[]} levels Heading level (1 to 6) of each entry, in order
 * @return {number[]} Position; -1 for the main ones
 */
export const getParents = ( levels ) =>
	levels.map( ( level, index ) => {
		let parent = index - 1;
		while ( parent >= 0 && levels[ parent ] >= level ) {
			parent--;
		}
		return parent;
	} );
