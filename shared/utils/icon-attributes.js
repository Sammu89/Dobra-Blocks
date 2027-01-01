/**
 * Icon attribute names
 *
 * The schema expands each block's icon-panel macro into kebab-case attributes
 * (`title-icon-source`, `tab-icon-source`, `toc-icon-source`), while the icon
 * controls and renderers work with one shared set of names for all blocks.
 * The list comes from "iconKey" in schemas/parsers/expansors/icon.js.
 *
 * @package
 * @since 1.0.0
 */

import { ICON_ATTRIBUTES } from '../config/icon-attributes-generated';

/**
 * Read a block's icon attributes under their shared names
 *
 * @param {string} blockType - Block type (accordion, tabs, toc)
 * @param {Object} values    - Block attributes or schema defaults
 * @return {Object} Icon values keyed by shared name (unset values are omitted)
 */
export function readIconAttributes( blockType, values = {} ) {
	const icon = {};
	Object.entries( ICON_ATTRIBUTES[ blockType ] ).forEach( ( [ name, attribute ] ) => {
		if ( values[ attribute ] !== undefined ) {
			icon[ name ] = values[ attribute ];
		}
	} );
	return icon;
}
