<?php
/**
 * Uninstall Script
 *
 * Themes stay in the database, so reinstalling the plugin brings them back. They are only
 * deleted when the person chose that in Settings, Dobra Blocks.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

/**
 * Clean the current site
 */
function dobra_blocks_uninstall_site() {
	delete_option( 'dobra_blocks_version' );
	delete_option( 'dobra_blocks_breakpoints' );
	delete_transient( 'dobra_blocks_examples_notice' );
	delete_option( 'dobra_blocks_usage_statistics' );
	delete_option( 'dobra_blocks_plugin_errors' );
	// Deactivating only stops it in one site of a network
	wp_clear_scheduled_hook( 'dobra_blocks_send_usage_statistics' );

	// Blurred copies of photos: made again when they are needed
	$copies = wp_get_upload_dir()['basedir'] . '/dobra-blocks';
	foreach ( glob( $copies . '/*.jpg' ) ?: array() as $file ) { // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- glob() can give false.
		wp_delete_file( $file );
	}
	if ( is_dir( $copies ) ) {
		@rmdir( $copies ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged, WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- stays when it has other files.
	}

	if ( get_option( 'dobra_blocks_delete_data' ) ) {
		foreach ( array( 'accordion', 'tabs', 'toc' ) as $type ) {
			delete_option( "dobra_blocks_{$type}_themes" );
			delete_option( "dobra_blocks_{$type}_deleted" );
			delete_option( "dobra_blocks_{$type}_redirects" );
		}
		delete_option( 'dobra_blocks_hidden_themes' );
		delete_option( 'dobra_blocks_auto_toc' );
		delete_post_meta_by_key( 'dobra_blocks_no_toc' );
		delete_option( 'dobra_blocks_delete_data' );
		delete_option( 'dobra_blocks_examples_created' );
	}
}

// In a network, each site has its own themes and its own choice
if ( is_multisite() ) {
	foreach ( get_sites( array( 'fields' => 'ids', 'number' => 0 ) ) as $dobra_blocks_site ) {
		switch_to_blog( $dobra_blocks_site );
		dobra_blocks_uninstall_site();
		restore_current_blog();
	}
} else {
	dobra_blocks_uninstall_site();
}

// Posts are never changed: they keep the text inside the blocks.
