/**
 * Tabs Block - Entry Point
 *
 * The title, icon and other details come from block.json through the server.
 *
 * @package
 * @since 1.0.0
 */

import './tab-panel';
import { __ } from '@wordpress/i18n';
import { tabsIcon } from '@shared/editor/block-icons';
import { registerBlock } from '@shared/utils/register-block';
import schema from '@shared/config/tabs-schema-generated.json';
import { tabsTransforms } from '@shared/utils/core-blocks';
import metadata from './block.json';
import edit from './edit';
import save from './save';

const createSampleTab = ( title, content ) => ( {
	name: 'dobra-blocks/tab-panel',
	attributes: { title },
	innerBlocks: [ { name: 'core/paragraph', attributes: { content } } ],
} );

registerBlock( metadata.name, schema, {
	icon: tabsIcon,
	example: {
		innerBlocks: [
			createSampleTab( __( 'Before', 'dobra-blocks' ), __( 'Bring your documents.', 'dobra-blocks' ) ),
			createSampleTab( __( 'During', 'dobra-blocks' ), __( 'It takes half an hour.', 'dobra-blocks' ) ),
			createSampleTab( __( 'After', 'dobra-blocks' ), __( 'We send you the results.', 'dobra-blocks' ) ),
		],
	},
	edit,
	save,
	transforms: tabsTransforms,
} );
