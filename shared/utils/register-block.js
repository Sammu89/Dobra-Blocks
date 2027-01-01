/**
 * Register a block in the editor with the attributes of its schema
 *
 * @package
 * @since 1.0.0
 */

import { registerBlockType } from '@wordpress/blocks';
import { getBlockAttributes } from './schema';

/**
 * @param {string} name     Block name
 * @param {Object} schema   Editor schema of the block
 * @param {Object} settings edit, save and others
 */
export function registerBlock( name, schema, settings ) {
	registerBlockType( name, { ...settings, attributes: getBlockAttributes( schema ) } );
}
