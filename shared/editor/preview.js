/**
 * Whether a block is drawn in a preview, such as the one of the inserter
 *
 * @package
 * @since 1.0.0
 */

import { store as blockEditorStore } from '@wordpress/block-editor';
import { useSelect } from '@wordpress/data';

/**
 * @return {boolean} Preview
 */
export const useIsPreview = () =>
	useSelect( ( select ) => {
		const settings = select( blockEditorStore ).getSettings();
		// Its name before WordPress 6.8
		return Boolean( settings.isPreviewMode ?? settings.__unstableIsPreviewMode );
	}, [] );
