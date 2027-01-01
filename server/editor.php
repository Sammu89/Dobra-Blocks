<?php
/**
 * The editor script and what it needs to know about the site
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Register the script and the sidebar styles that the three blocks share
 */
function dobra_blocks_register_editor_assets() {
	$asset = require DOBRA_BLOCKS_PLUGIN_DIR . 'build/editor/index.asset.php';
	wp_register_script(
		'dobra-blocks-editor',
		DOBRA_BLOCKS_PLUGIN_URL . 'build/editor/index.js',
		$asset['dependencies'],
		$asset['version'],
		true
	);
	wp_set_script_translations( 'dobra-blocks-editor', 'dobra-blocks', DOBRA_BLOCKS_PLUGIN_DIR . 'languages' );
	wp_register_style(
		'dobra-blocks-editor',
		DOBRA_BLOCKS_PLUGIN_URL . 'build/editor/index.css',
		array( 'wp-components', 'wp-block-editor' ),
		$asset['version']
	);
	wp_style_add_data( 'dobra-blocks-editor', 'rtl', 'replace' );
}
add_action( 'init', 'dobra_blocks_register_editor_assets', 5 );

/**
 * Whether the post being edited or any theme draws a Lucide icon
 *
 * @return bool
 */
function dobra_blocks_uses_lucide() {
	$post = get_post();
	if ( $post && strpos( $post->post_content, 'lucide:' ) !== false ) {
		return true;
	}
	foreach ( array( 'accordion', 'tabs', 'toc' ) as $block_type ) {
		if ( strpos( (string) wp_json_encode( get_option( "dobra_blocks_{$block_type}_themes" ) ), 'lucide:' ) !== false ) {
			return true;
		}
	}
	return false;
}

/**
 * Load them in the editor
 */
function dobra_blocks_enqueue_editor_assets() {
	$lucide_url = add_query_arg( 'ver', DOBRA_BLOCKS_VERSION, DOBRA_BLOCKS_PLUGIN_URL . 'build/editor/lucide-icons.js' );
	$settings   = array(
		'edition'     => DOBRA_BLOCKS_EDITION,
		'lucideUrl'   => $lucide_url,
		'breakpoints' => dobra_blocks_get_breakpoints(),
		'themes'      => array(),
	);
	foreach ( array( 'accordion', 'tabs', 'toc' ) as $block_type ) {
		$settings['themes'][ $block_type ] = (object) \DobraBlocks\ThemeStorage\get_all_themes( $block_type );
	}
	if ( Dobra_Blocks_Usage_Statistics::is_allowed() ) {
		$settings['reportErrors'] = DOBRA_BLOCKS_VERSION;
	}
	if ( current_user_can( 'edit_others_posts' ) ) {
		$settings['themesUrl'] = dobra_blocks_themes_url();
	}
	if ( current_user_can( 'manage_options' ) ) {
		$settings['settingsUrl'] = dobra_blocks_settings_url();
	}
	// The screen of the Font Library exists since WordPress 7.0.
	if ( file_exists( ABSPATH . 'wp-admin/font-library.php' ) && current_user_can( 'edit_theme_options' ) ) {
		$settings['fontsUrl'] = admin_url( 'font-library.php' );
	}
	wp_add_inline_script(
		'dobra-blocks-editor',
		'window.dobraBlocksSettings = ' . wp_json_encode( $settings ) . ';',
		'before'
	);
	wp_enqueue_style( 'dobra-blocks-editor' );

	// Heavy, and drawing the blocks cannot wait for it: loaded with the page only when used.
	if ( dobra_blocks_uses_lucide() ) {
		wp_enqueue_script( 'dobra-blocks-lucide', $lucide_url, array(), null, true ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- in the address
	}
}
add_action( 'enqueue_block_editor_assets', 'dobra_blocks_enqueue_editor_assets' );
