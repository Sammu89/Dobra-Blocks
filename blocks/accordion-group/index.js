/**
 * Accordion Group Block - Entry Point
 *
 * Options in schemas/blocks/accordion-group.json. The page script and the styles are the ones
 * of the accordion, and server/accordion-group.php adds the search box and the "Open all" button.
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { createBlock, registerBlockType } from '@wordpress/blocks';
import { accordionGroupIcon } from '@shared/editor/block-icons';
import schema from '@shared/config/accordion-group-schema-generated.json';
import { getBlockAttributes } from '@shared/utils/schema';
import { groupTransforms } from '@shared/utils/core-blocks';
import metadata from './block.json';
import edit from './edit';
import save from './save';

const ACCORDION = 'dobra-blocks/accordion';

registerBlockType( metadata.name, {
	attributes: getBlockAttributes( schema ),
	icon: accordionGroupIcon,
	example: {
		innerBlocks: [
			{
				name: ACCORDION,
				attributes: { title: __( 'When do you open?', 'dobra-blocks' ) },
				innerBlocks: [
					{
						name: 'core/paragraph',
						attributes: { content: __( 'From Monday to Friday, from 9 to 18.', 'dobra-blocks' ) },
					},
				],
			},
			{
				name: ACCORDION,
				attributes: { title: __( 'Where are you?', 'dobra-blocks' ) },
				innerBlocks: [
					{
						name: 'core/paragraph',
						attributes: { content: __( 'Next to the station.', 'dobra-blocks' ) },
					},
				],
			},
		],
	},
	edit,
	save,
	transforms: {
		from: [
			{
				type: 'block',
				blocks: [ ACCORDION ],
				isMultiBlock: true,
				transform: ( attributes, innerBlocks ) =>
					createBlock(
						metadata.name,
						{},
						attributes.map( ( values, index ) =>
							createBlock( ACCORDION, values, innerBlocks[ index ] )
						)
					),
			},
			...groupTransforms,
		],
		to: [
			{
				type: 'block',
				blocks: [ ACCORDION ],
				isMatch: ( attributes, block ) => block?.innerBlocks.length > 0,
				transform: ( attributes, innerBlocks ) =>
					innerBlocks.map( ( block ) =>
						createBlock( block.name, block.attributes, block.innerBlocks )
					),
			},
		],
	},
} );
