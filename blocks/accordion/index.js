/**
 * Accordion Block - Entry Point
 *
 * The title, icon and other details come from block.json through the server.
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { accordionIcon } from '@shared/editor/block-icons';
import { registerBlock } from '@shared/utils/register-block';
import schema from '@shared/config/accordion-schema-generated.json';
import { accordionTransforms } from '@shared/utils/core-blocks';
import metadata from './block.json';
import edit from './edit';
import save from './save';

registerBlock( metadata.name, schema, {
	icon: accordionIcon,
	example: {
		attributes: { title: __( 'When do you open?', 'dobra-blocks' ) },
		innerBlocks: [
			{
				name: 'core/paragraph',
				attributes: { content: __( 'From Monday to Friday, from 9 to 18.', 'dobra-blocks' ) },
			},
		],
	},
	edit,
	save,
	transforms: accordionTransforms,
} );
