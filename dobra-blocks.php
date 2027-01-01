<?php
/**
 * Plugin Name:       Dobra Blocks
 * Plugin URI:        https://github.com/Sammu89/dobra-blocks
 * Description:       Accordion, tabs and table of contents blocks, with themes you create and reuse across your site.
 * Version:           1.0.1
 * Update URI:           https://github.com/Sammu89/Dobra-Blocks
 * Requires at least: 6.2
 * Requires PHP:      7.4
 * Author:            Samuel Leça
 * Author URI:        https://github.com/Sammu89
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       dobra-blocks
 * Domain Path:       /languages
 *
 * @package DobraBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

// Define plugin constants.
define( 'DOBRA_BLOCKS_VERSION', '1.0.1' );
define( 'DOBRA_BLOCKS_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'DOBRA_BLOCKS_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
define( 'DOBRA_BLOCKS_PLUGIN_BASENAME', plugin_basename( __FILE__ ) );

// WordPress has an Accordion and Tabs of its own since 7.1. There the plugin adds to them
// ("native"); before, it brings its own blocks ("own"), with the same options and themes.
define( 'DOBRA_BLOCKS_EDITION', version_compare( get_bloginfo( 'version' ), '7.1-alpha', '>=' ) ? 'native' : 'own' );

// First of all, to also see the errors of the rest.
require_once DOBRA_BLOCKS_PLUGIN_DIR . 'server/class-dobra-blocks-usage-statistics.php';
Dobra_Blocks_Usage_Statistics::init();

/**
 * Check PHP version requirement
 */
if ( version_compare( PHP_VERSION, '7.4', '<' ) ) {
	add_action( 'admin_notices', 'dobra_blocks_php_version_notice' );
	return;
}

/**
 * PHP version notice
 */
function dobra_blocks_php_version_notice() {
	?>
	<div class="notice notice-error">
		<p>
			<?php
			printf(
				/* translators: %s: Required PHP version */
				esc_html__( 'Dobra Blocks requires PHP %s or higher. Please upgrade PHP.', 'dobra-blocks' ),
				'7.4'
			);
			?>
		</p>
	</div>
	<?php
}

/**
 * Check WordPress version requirement
 */
if ( version_compare( get_bloginfo( 'version' ), '6.2', '<' ) ) {
	add_action( 'admin_notices', 'dobra_blocks_wp_version_notice' );
	return;
}

/**
 * WordPress version notice
 */
function dobra_blocks_wp_version_notice() {
	?>
	<div class="notice notice-error">
		<p>
			<?php
			printf(
				/* translators: %s: Required WordPress version */
				esc_html__( 'Dobra Blocks requires WordPress %s or higher. Please upgrade WordPress.', 'dobra-blocks' ),
				'6.2'
			);
			?>
		</p>
	</div>
	<?php
}

/**
 * Load backend PHP files
 */
$dobra_blocks_required_files = array(
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/old-wordpress.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/storage/themes.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/storage/builtin-themes.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/storage/theme-usage.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/storage/theme-import.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/api/themes.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/api/css.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/security.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/theme-markup.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/backdrop.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/i18n.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/toc-list.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/unique-ids.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/settings.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/breakpoints.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/editor.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/examples.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/themes-screen.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/auto-toc.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/init.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/accordion-group.php',
	DOBRA_BLOCKS_PLUGIN_DIR . 'server/usage-totals.php',
);

if ( DOBRA_BLOCKS_EDITION === 'native' ) {
	foreach ( array( 'attributes', 'values', 'render', 'assets', 'convert', 'convert-all' ) as $dobra_blocks_file ) {
		$dobra_blocks_required_files[] = DOBRA_BLOCKS_PLUGIN_DIR . "server/native/{$dobra_blocks_file}.php";
	}
}

$dobra_blocks_missing_files = array();
foreach ( $dobra_blocks_required_files as $dobra_blocks_file ) {
	if ( ! file_exists( $dobra_blocks_file ) ) {
		$dobra_blocks_missing_files[] = basename( $dobra_blocks_file );
	} else {
		require_once $dobra_blocks_file;
	}
}

if ( ! empty( $dobra_blocks_missing_files ) ) {
	add_action( 'admin_notices', 'dobra_blocks_missing_files_notice' );
	return;
}

/**
 * Missing files notice
 */
function dobra_blocks_missing_files_notice() {
	global $dobra_blocks_missing_files;
	?>
	<div class="notice notice-error">
		<p>
			<?php
			printf(
				/* translators: %s: List of missing files */
				esc_html__( 'Dobra Blocks is missing required files: %s', 'dobra-blocks' ),
				esc_html( implode( ', ', $dobra_blocks_missing_files ) )
			);
			?>
		</p>
	</div>
	<?php
}

/**
 * Plugin activation hook
 */
function dobra_blocks_activate() {
	// Check WordPress version.
	if ( version_compare( get_bloginfo( 'version' ), '6.2', '<' ) ) {
		deactivate_plugins( DOBRA_BLOCKS_PLUGIN_BASENAME );
		wp_die(
			/* translators: %s: Required WordPress version */
			sprintf( esc_html__( 'Dobra Blocks requires WordPress %s or higher. Please upgrade WordPress.', 'dobra-blocks' ), '6.2' ),
			esc_html__( 'Plugin Activation Error', 'dobra-blocks' ),
			array( 'back_link' => true )
		);
	}

	dobra_blocks_store_version();
}
register_activation_hook( __FILE__, 'dobra_blocks_activate' );
register_activation_hook( __FILE__, array( 'Dobra_Blocks_Usage_Statistics', 'schedule_cron' ) );
register_deactivation_hook( __FILE__, array( 'Dobra_Blocks_Usage_Statistics', 'unschedule_cron' ) );

/**
 * Remember the version the site runs
 *
 * Also outside the activation hook, which does not run after an update nor on the sites of a
 * network. A release that has to change stored data does it here, before the new number.
 */
function dobra_blocks_store_version() {
	if ( get_option( 'dobra_blocks_version' ) !== DOBRA_BLOCKS_VERSION ) {
		update_option( 'dobra_blocks_version', DOBRA_BLOCKS_VERSION );
		// Every page reads these two. One that does not exist costs a query each time.
		add_option( 'dobra_blocks_auto_toc', array() );
		add_option( 'dobra_blocks_breakpoints', array() );
	}
}
add_action( 'admin_init', 'dobra_blocks_store_version' );

// Updates from GitHub. Not in the version of WordPress.org.
if ( is_file( __DIR__ . '/github-updater/updater.php' ) ) {
	require_once __DIR__ . '/github-updater/updater.php';
}
