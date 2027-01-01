/**
 * Leave one article out of the automatic table of contents
 *
 * Shows in the settings of the article, only for the kinds of content chosen in Settings >
 * Dobra Blocks (server/auto-toc.php).
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { ToggleControl } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { registerPlugin } from '@wordpress/plugins';
import { withErrorReport } from '@shared/utils/report-errors';

const META = 'dobra_blocks_no_toc';

function AutoToc() {
	// Read here and not imported: the widgets screen loads this script without them. The second
	// is its place before WordPress 6.6
	const Panel =
		window.wp.editor?.PluginDocumentSettingPanel || window.wp.editPost?.PluginDocumentSettingPanel;
	const meta = useSelect( ( select ) => select( 'core/editor' )?.getEditedPostAttribute( 'meta' ), [] );
	const editor = useDispatch( 'core/editor' );
	if ( ! Panel || meta?.[ META ] === undefined ) {
		return null;
	}
	return (
		<Panel name="dobra-blocks-toc" title={ __( 'Table of Contents', 'dobra-blocks' ) }>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Automatic table of contents', 'dobra-blocks' ) }
				help={ __( 'Not shown in articles with few headings or with the block.', 'dobra-blocks' ) }
				checked={ ! meta[ META ] }
				onChange={ ( isOn ) => editor.editPost( { meta: { [ META ]: ! isOn } } ) }
			/>
		</Panel>
	);
}

// Only the article editor has a place for it
if ( window.wp?.editPost ) {
	registerPlugin( 'dobra-blocks-toc', { render: withErrorReport( AutoToc ), icon: null } );
}
