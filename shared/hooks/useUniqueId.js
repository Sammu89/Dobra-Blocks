/**
 * Give a block its automatic id, and a new one when it is a copy of another block
 *
 * Duplicating or pasting a block copies its id too. Two blocks with the same one would share
 * their direct link, and screen readers would mix them up.
 *
 * @package
 * @since 1.0.0
 */

import { store as blockEditorStore } from '@wordpress/block-editor';
import { useDispatch, useSelect } from '@wordpress/data';
import { useEffect } from '@wordpress/element';

/**
 * @param {Object}   props
 * @param {string}   props.clientId  Block in the editor
 * @param {string}   props.attribute Attribute with the id
 * @param {string}   props.id        Its value
 * @param {Function} props.assign    Called when the block needs a new id
 */
export function useUniqueId( { clientId, attribute, id, assign } ) {
	const { getBlockName, getBlockAttributes, getBlockParentsByBlockName, getClientIdsWithDescendants } =
		useSelect( blockEditorStore );
	const { __unstableMarkNextChangeAsNotPersistent: skipUndo } = useDispatch( blockEditorStore );

	useEffect( () => {
		const isCopy = () => {
			// The same synced pattern can be in a post twice, and is one single block
			if ( getBlockParentsByBlockName( clientId, 'core/block' ).length > 0 ) {
				return false;
			}
			const name = getBlockName( clientId );
			const first = getClientIdsWithDescendants().find(
				( other ) =>
					getBlockName( other ) === name && getBlockAttributes( other )?.[ attribute ] === id
			);
			return Boolean( first ) && first !== clientId;
		};
		if ( ! id || isCopy() ) {
			skipUndo();
			assign();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- when it appears, and if the id goes missing
	}, [ clientId, id ] );
}
