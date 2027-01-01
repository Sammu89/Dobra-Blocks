<?php
/**
 * Settings > Dobra Blocks: everything that is for the whole site
 *
 * The parts of the screen come from the files that use them: auto-toc.php, examples.php,
 * class-dobra-blocks-usage-statistics.php and native/convert-all.php. Themes have their own screen (themes-screen.php).
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const DOBRA_BLOCKS_SETTINGS_PAGE = 'dobra-blocks';

/**
 * Address of the screen
 *
 * @return string
 */
function dobra_blocks_settings_url() {
	return admin_url( 'options-general.php?page=' . DOBRA_BLOCKS_SETTINGS_PAGE );
}

/**
 * Register the settings
 */
function dobra_blocks_register_settings() {
	register_setting( DOBRA_BLOCKS_SETTINGS_PAGE, 'dobra_blocks_breakpoints', array( 'sanitize_callback' => 'dobra_blocks_clean_breakpoints' ) );
	register_setting(
		DOBRA_BLOCKS_SETTINGS_PAGE,
		'dobra_blocks_delete_data',
		array(
			'type'              => 'boolean',
			'default'           => false,
			'sanitize_callback' => 'rest_sanitize_boolean',
		)
	);
}
add_action( 'admin_init', 'dobra_blocks_register_settings' );

/**
 * Add the screen to the menu
 */
function dobra_blocks_add_settings_screen() {
	add_options_page( 'Dobra Blocks', 'Dobra Blocks', 'manage_options', DOBRA_BLOCKS_SETTINGS_PAGE, 'dobra_blocks_render_settings_screen' );
}
add_action( 'admin_menu', 'dobra_blocks_add_settings_screen' );

/**
 * Link in the list of plugins
 *
 * @param string[] $links Links of the plugin.
 * @return string[]
 */
function dobra_blocks_settings_link( $links ) {
	if ( current_user_can( 'manage_options' ) ) {
		array_unshift( $links, sprintf( '<a href="%s">%s</a>', esc_url( dobra_blocks_settings_url() ), esc_html__( 'Settings', 'dobra-blocks' ) ) );
	}
	return $links;
}
add_filter( 'plugin_action_links_' . DOBRA_BLOCKS_PLUGIN_BASENAME, 'dobra_blocks_settings_link' );

/**
 * The screen
 */
function dobra_blocks_render_settings_screen() {
	$widths = dobra_blocks_get_breakpoints();
	$labels = array(
		'mobile' => __( 'Mobile, up to', 'dobra-blocks' ),
		'tablet' => __( 'Tablet, up to', 'dobra-blocks' ),
	);
	?>
	<div class="wrap">
		<h1>Dobra Blocks</h1>
		<form action="options.php" method="post">
			<?php
			settings_fields( DOBRA_BLOCKS_SETTINGS_PAGE );
			dobra_blocks_render_auto_toc_settings();
			?>
			<h2><?php esc_html_e( 'Screen widths', 'dobra-blocks' ); ?></h2>
			<p><?php esc_html_e( 'They decide when the tablet and mobile values apply, in every block of the site. At first they are the ones of WordPress.', 'dobra-blocks' ); ?></p>
			<table class="form-table" role="presentation">
				<?php foreach ( $labels as $device => $label ) : ?>
					<tr>
						<th scope="row"><label for="dobra-blocks-<?php echo esc_attr( $device ); ?>"><?php echo esc_html( $label ); ?></label></th>
						<td><input id="dobra-blocks-<?php echo esc_attr( $device ); ?>" class="small-text" type="number" min="1" max="10000" name="dobra_blocks_breakpoints[<?php echo esc_attr( $device ); ?>]" value="<?php echo esc_attr( $widths[ $device ] ); ?>" placeholder="<?php echo esc_attr( DOBRA_BLOCKS_BREAKPOINTS[ $device ] ); ?>"> px</td>
					</tr>
				<?php endforeach; ?>
			</table>
			<h2><?php esc_html_e( 'Usage statistics', 'dobra-blocks' ); ?></h2>
			<?php Dobra_Blocks_Usage_Statistics::render_consent( Dobra_Blocks_Usage_Statistics::is_allowed() ); ?>
			<h2><?php esc_html_e( 'When the plugin is deleted', 'dobra-blocks' ); ?></h2>
			<p><label><input type="checkbox" name="dobra_blocks_delete_data" value="1" <?php checked( (bool) get_option( 'dobra_blocks_delete_data' ) ); ?>> <?php esc_html_e( 'Delete all themes when the plugin is deleted', 'dobra-blocks' ); ?></label></p>
			<p class="description"><?php esc_html_e( 'Leave this off to find your themes again if you reinstall the plugin.', 'dobra-blocks' ); ?></p>
			<?php submit_button(); ?>
		</form>
		<?php
		dobra_blocks_render_examples_settings();
		if ( DOBRA_BLOCKS_EDITION === 'native' ) {
			dobra_blocks_render_convert_settings();
		}
		?>
	</div>
	<?php
}
