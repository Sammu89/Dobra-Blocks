<?php
/**
 * Styles and scripts of the enhanced blocks
 *
 * They have names of their own: the styles of a theme do not depend on a file of WordPress
 * that other plugins remove.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Register them
 */
function dobra_blocks_register_native_assets() {
	foreach ( DOBRA_BLOCKS_NATIVE as $block_type ) {
		$asset = require DOBRA_BLOCKS_PLUGIN_DIR . "build/blocks/{$block_type}/frontend.asset.php";
		wp_register_script( "dobra-blocks-{$block_type}", DOBRA_BLOCKS_PLUGIN_URL . "build/blocks/{$block_type}/frontend.js", $asset['dependencies'], $asset['version'], true );
		wp_register_style( "dobra-blocks-{$block_type}", DOBRA_BLOCKS_PLUGIN_URL . "build/native/{$block_type}.css", array(), $asset['version'] );
		wp_style_add_data( "dobra-blocks-{$block_type}", 'rtl', 'replace' );
	}
}
add_action( 'init', 'dobra_blocks_register_native_assets', 5 );

/**
 * Load what one block needs
 *
 * @param string $block_type Block type.
 * @param string $theme      Theme id.
 * @param string $content    HTML of the block.
 */
function dobra_blocks_enqueue_look( $block_type, $theme, $content = '' ) {
	dobra_blocks_queue_block_theme( $block_type, array( 'currentTheme' => $theme ) );
	wp_enqueue_style( "dobra-blocks-{$block_type}" );
	wp_enqueue_script( "dobra-blocks-{$block_type}" );
	if ( strpos( $content, 'class="dashicons ' ) !== false ) {
		wp_enqueue_style( 'dashicons' );
	}
}

/**
 * The same styles in the editor, also when it is inside a frame
 */
function dobra_blocks_enqueue_native_editor_styles() {
	if ( ! is_admin() ) {
		return;
	}
	foreach ( DOBRA_BLOCKS_NATIVE as $block_type ) {
		wp_enqueue_style( "dobra-blocks-{$block_type}-editor", DOBRA_BLOCKS_PLUGIN_URL . "build/native/{$block_type}-editor.css", array(), DOBRA_BLOCKS_VERSION );
		wp_style_add_data( "dobra-blocks-{$block_type}-editor", 'rtl', 'replace' );
	}
}
add_action( 'enqueue_block_assets', 'dobra_blocks_enqueue_native_editor_styles' );
