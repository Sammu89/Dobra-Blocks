<?php
/**
 * What WordPress 6.2 to 6.4 do not have
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Load the styles of the page before WordPress 6.5, which does not know "viewStyle"
 *
 * @param array $metadata Contents of block.json.
 * @return array
 */
function dobra_blocks_style_for_old_wordpress( $metadata ) {
	if (
		strpos( $metadata['name'] ?? '', 'dobra-blocks/' ) === 0
		&& isset( $metadata['viewStyle'] )
		&& ! is_wp_version_compatible( '6.5' )
	) {
		$metadata['style'] = $metadata['viewStyle'];
	}
	return $metadata;
}
add_filter( 'block_type_metadata', 'dobra_blocks_style_for_old_wordpress' );
