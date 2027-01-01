/**
 * TOC Block - Entry Point
 *
 * The title, icon and other details come from block.json through the server.
 *
 * @package
 * @since 1.0.0
 */

import { tocIcon } from '@shared/editor/block-icons';
import { registerBlock } from '@shared/utils/register-block';
import schema from '@shared/config/toc-schema-generated.json';
import metadata from './block.json';
import edit from './edit';
import save from './save';

registerBlock( metadata.name, schema, {
	icon: tocIcon,
	// edit.js lists some headings when the preview has none
	example: {},
	edit,
	save,
} );
