/**
 * Look of the accordion or tabs that a block is part of
 *
 * @package
 * @since 1.0.0
 */

import { useMemo } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { findRoot, useLook } from './useLook';

// One item of an accordion can be different from the others
const findItem = ( editor, clientId ) =>
	[ clientId, editor.getBlockRootClientId( clientId ) ].find(
		( id ) => id && editor.getBlockName( id ) === 'core/accordion-item'
	);

/**
 * @param {string} clientId Block
 * @return {Object|null} Result of useLook()
 */
export function useParentLook( clientId ) {
	const { rootId, options } = useSelect(
		( select ) => {
			const editor = select( blockEditorStore );
			return {
				rootId: findRoot( editor, clientId ),
				options: editor.getBlockAttributes( findItem( editor, clientId ) )?.dobraOptions,
			};
		},
		[ clientId ]
	);
	const look = useLook( rootId );
	return useMemo(
		() => ( look && options ? { ...look, values: { ...look.values, ...options } } : look ),
		[ look, options ]
	);
}
