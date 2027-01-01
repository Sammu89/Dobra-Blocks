/**
 * Give every heading of a table of contents a key of its own
 *
 * A heading without an "HTML anchor" gets one, as WordPress itself does for its own table of
 * contents: it is the only way to know the heading again after its text changes.
 *
 * @package
 * @since 1.0.0
 */

import { store as blockEditorStore } from '@wordpress/block-editor';
import { useDispatch, useSelect } from '@wordpress/data';
import { makeAnchor } from '../utils/anchor';

/**
 * @param {Object[]} headings Headings: { key, text, blockType, sourceClientId }
 * @return {Function} Gives the missing keys and returns the headings with them
 */
export function useHeadingKeys( headings ) {
	const { getClientIdsWithDescendants, getBlockAttributes } = useSelect( blockEditorStore );
	const { updateBlockAttributes, __unstableMarkNextChangeAsNotPersistent: skipUndo } =
		useDispatch( blockEditorStore );

	return () => {
		const taken = new Set(
			getClientIdsWithDescendants().map( ( id ) => getBlockAttributes( id )?.anchor )
		);
		const used = new Set();
		return headings.map( ( heading ) => {
			const { key, text, blockType, sourceClientId } = heading;
			if ( blockType !== 'heading' || ( key && ! used.has( key ) ) ) {
				used.add( key );
				return heading;
			}
			const anchor = makeAnchor( text, ( name ) => taken.has( name ) );
			taken.add( anchor );
			used.add( anchor );
			// Undoing takes back the change to the entry, not the name
			skipUndo();
			updateBlockAttributes( sourceClientId, { anchor } );
			return { ...heading, key: anchor, id: anchor };
		} );
	};
}
