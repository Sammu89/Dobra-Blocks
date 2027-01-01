<?php
/**
 * Appearance > Dobra themes: the screen to manage themes, and the previews it shows
 *
 * The screen itself is shared/themes-screen/. Colors and letters are changed in the blocks,
 * not here.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const DOBRA_BLOCKS_THEMES_PAGE = 'dobra-blocks-themes';

/**
 * Address of the screen
 *
 * @return string
 */
function dobra_blocks_themes_url() {
	return admin_url( 'themes.php?page=' . DOBRA_BLOCKS_THEMES_PAGE );
}

/**
 * Add the screen to the menu
 */
function dobra_blocks_add_themes_screen() {
	$hook = add_theme_page(
		__( 'Dobra themes', 'dobra-blocks' ),
		__( 'Dobra themes', 'dobra-blocks' ),
		'edit_others_posts',
		DOBRA_BLOCKS_THEMES_PAGE,
		'dobra_blocks_render_themes_screen'
	);
	add_action( "admin_print_styles-{$hook}", 'dobra_blocks_enqueue_themes_screen' );
}
add_action( 'admin_menu', 'dobra_blocks_add_themes_screen' );

/**
 * The screen is drawn by its script
 */
function dobra_blocks_render_themes_screen() {
	echo '<div class="wrap"><div id="dobra-blocks-themes"></div></div>';
}

/**
 * Load the script and styles of the screen
 */
function dobra_blocks_enqueue_themes_screen() {
	$asset = require DOBRA_BLOCKS_PLUGIN_DIR . 'build/themes/index.asset.php';
	wp_enqueue_script(
		'dobra-blocks-themes',
		DOBRA_BLOCKS_PLUGIN_URL . 'build/themes/index.js',
		$asset['dependencies'],
		$asset['version'],
		true
	);
	wp_set_script_translations( 'dobra-blocks-themes', 'dobra-blocks', DOBRA_BLOCKS_PLUGIN_DIR . 'languages' );
	wp_add_inline_script(
		'dobra-blocks-themes',
		'window.dobraBlocksSettings = ' . wp_json_encode(
			array(
				'edition'      => DOBRA_BLOCKS_EDITION,
				'previewUrl'   => add_query_arg( 'dobra_blocks_preview', wp_create_nonce( 'dobra_blocks_preview' ), home_url( '/' ) ),
				// Empty without permission to send statistics.
				'reportErrors' => Dobra_Blocks_Usage_Statistics::is_allowed() ? DOBRA_BLOCKS_VERSION : '',
			)
		) . ';',
		'before'
	);
	wp_enqueue_style(
		'dobra-blocks-themes',
		DOBRA_BLOCKS_PLUGIN_URL . 'build/themes/index.css',
		array( 'wp-components' ),
		$asset['version']
	);
	wp_style_add_data( 'dobra-blocks-themes', 'rtl', 'replace' );
}

/**
 * Link in the list of plugins
 *
 * @param string[] $links Links of the plugin.
 * @return string[]
 */
function dobra_blocks_plugin_links( $links ) {
	if ( current_user_can( 'edit_others_posts' ) ) {
		array_unshift( $links, sprintf( '<a href="%s">%s</a>', esc_url( dobra_blocks_themes_url() ), esc_html__( 'Themes', 'dobra-blocks' ) ) );
	}
	return $links;
}
add_filter( 'plugin_action_links_' . DOBRA_BLOCKS_PLUGIN_BASENAME, 'dobra_blocks_plugin_links' );

/**
 * Page with one sample block, drawn as visitors see it: site styles, theme CSS and scripts
 */
function dobra_blocks_show_preview() {
	// phpcs:disable WordPress.Security.NonceVerification.Recommended -- verified here.
	if ( ! isset( $_GET['dobra_blocks_preview'] ) ) {
		return;
	}
	$nonce      = sanitize_text_field( wp_unslash( $_GET['dobra_blocks_preview'] ) );
	$block_type = isset( $_GET['block'] ) ? sanitize_key( $_GET['block'] ) : '';
	$theme      = isset( $_GET['theme'] ) ? sanitize_text_field( wp_unslash( $_GET['theme'] ) ) : '';
	// phpcs:enable
	// Pages use the language of the site, and this one belongs to the themes screen.
	switch_to_user_locale( get_current_user_id() );
	$sample = dobra_blocks_get_example_samples()[ $block_type ] ?? '';
	if ( ! current_user_can( 'edit_others_posts' ) || ! wp_verify_nonce( $nonce, 'dobra_blocks_preview' ) || ! $sample ) {
		wp_die( esc_html__( 'This preview is not available.', 'dobra-blocks' ), '', array( 'response' => 403 ) );
	}

	$html = '';
	if ( DOBRA_BLOCKS_EDITION === 'native' ) {
		$sample = dobra_blocks_convert_content( $sample )['content'];
	}
	foreach ( parse_blocks( $sample ) as $block ) {
		if ( "core/{$block_type}" === $block['blockName'] ) {
			$block['attrs']['dobraTheme'] = $theme;
		} elseif ( '' !== $theme && "dobra-blocks/{$block_type}" === $block['blockName'] ) {
			$block['attrs']['currentTheme'] = $theme;
			// The class the block has when it is saved with the theme.
			$class                    = "dobra-{$block_type}-theme-" . dobra_blocks_theme_slug( $theme );
			$block['innerContent'][0] = preg_replace( '/class="/', "class=\"{$class} ", $block['innerContent'][0], 1 );
		}
		$html .= render_block( $block );
	}

	show_admin_bar( false );
	nocache_headers();
	?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width">
	<meta name="robots" content="noindex">
	<?php wp_head(); ?>
	<style>
		html, body { margin: 0 !important; padding: 0 !important; min-height: 0 !important; }
		/* Only the block is in sight: the headings below it are for the table of contents */
		.dobra-blocks-preview { box-sizing: border-box; padding: 16px; }
		.dobra-blocks-preview > :not(.dobra-<?php echo esc_attr( $block_type ); ?>, .wp-block-<?php echo esc_attr( $block_type ); ?>) { position: absolute; top: 200vh; }
	</style>
</head>
<body>
	<?php // The table of contents only reads the headings of "entry-content". ?>
	<div class="dobra-blocks-preview entry-content"><?php echo $html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- blocks that come with the plugin. ?></div>
	<?php wp_footer(); ?>
</body>
</html>
	<?php
	exit;
}
add_action( 'template_redirect', 'dobra_blocks_show_preview' );
