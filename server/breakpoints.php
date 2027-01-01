<?php
/**
 * Screen widths for the tablet and mobile values, the same in every block of the site
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// The ones of WordPress.
const DOBRA_BLOCKS_BREAKPOINTS = array(
	'mobile' => 480,
	'tablet' => 782,
);

/**
 * Widths in use
 *
 * @return array{mobile: int, tablet: int}
 */
function dobra_blocks_get_breakpoints() {
	$saved = get_option( 'dobra_blocks_breakpoints' );
	return is_array( $saved )
		? array_map( 'intval', array_intersect_key( $saved, DOBRA_BLOCKS_BREAKPOINTS ) + DOBRA_BLOCKS_BREAKPOINTS )
		: DOBRA_BLOCKS_BREAKPOINTS;
}

/**
 * Widths sent by the settings screen. An empty field goes back to the usual one.
 *
 * @param mixed $value Sent value.
 * @return array
 */
function dobra_blocks_clean_breakpoints( $value ) {
	$widths = array();
	foreach ( DOBRA_BLOCKS_BREAKPOINTS as $device => $usual ) {
		$widths[ $device ] = min( 10000, absint( is_array( $value ) ? $value[ $device ] ?? 0 : 0 ) );
		if ( 0 === $widths[ $device ] ) {
			$widths[ $device ] = $usual;
		}
	}
	if ( $widths['tablet'] <= $widths['mobile'] ) {
		add_settings_error( 'dobra_blocks_breakpoints', 'dobra_blocks_breakpoints', __( 'The tablet width must be larger than the mobile width.', 'dobra-blocks' ) );
		return dobra_blocks_get_breakpoints();
	}
	return $widths;
}

/**
 * Tell the scripts of the page, which know the usual widths
 */
function dobra_blocks_print_breakpoints() {
	$breakpoints = dobra_blocks_get_breakpoints();
	if ( DOBRA_BLOCKS_BREAKPOINTS === $breakpoints ) {
		return;
	}
	$script = 'window.dobraBlocksSettings = ' . wp_json_encode( array( 'breakpoints' => $breakpoints ) ) . ';';
	foreach ( array( 'accordion', 'tabs', 'toc' ) as $block_type ) {
		$block = WP_Block_Type_Registry::get_instance()->get_registered( "dobra-blocks/{$block_type}" );
		// The second name is for the blocks of WordPress (server/native/assets.php).
		foreach ( array_merge( $block ? $block->view_script_handles : array(), array( "dobra-blocks-{$block_type}" ) ) as $handle ) {
			wp_add_inline_script( $handle, $script, 'before' );
		}
	}
}
add_action( 'wp_enqueue_scripts', 'dobra_blocks_print_breakpoints' );
