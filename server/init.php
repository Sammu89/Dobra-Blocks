<?php
/**
 * Block Registration
 *
 * Registers all Gutenberg blocks for the plugin.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Register all blocks
 */
function dobra_blocks_register_blocks() {
	// Register Accordion Block.
	register_block_type(
		DOBRA_BLOCKS_PLUGIN_DIR . 'blocks/accordion',
		array(
			'render_callback' => 'dobra_blocks_render_accordion_block',
		)
	);

	// Register Tabs Block.
	register_block_type(
		DOBRA_BLOCKS_PLUGIN_DIR . 'blocks/tabs',
		array(
			'render_callback' => 'dobra_blocks_render_tabs_block',
		)
	);

	// Register TOC Block.
	register_block_type(
		DOBRA_BLOCKS_PLUGIN_DIR . 'blocks/toc',
		array(
			'render_callback' => 'dobra_blocks_render_toc_block',
		)
	);
}
add_action( 'init', 'dobra_blocks_register_blocks' );

/**
 * Load the Dashicons font in the editor, where any block can choose one of its icons
 *
 * "enqueue_block_assets" also reaches the editor inside a frame. It runs on
 * every page of the site too, which only loads the font for a block that shows an icon of it.
 */
function dobra_blocks_enqueue_block_assets() {
	if ( is_admin() ) {
		wp_enqueue_style( 'dashicons' );
	}
}
add_action( 'enqueue_block_assets', 'dobra_blocks_enqueue_block_assets' );

/**
 * Load it in the head when the article uses it
 *
 * Classic themes draw the article after the head: without this, the icons would appear late.
 */
function dobra_blocks_enqueue_page_dashicons() {
	$post = is_singular() ? get_queried_object() : null;
	if ( ! $post instanceof WP_Post || strpos( $post->post_content, 'dobra' ) === false ) {
		return;
	}
	$uses_font = strpos( $post->post_content, 'dashicons:' ) !== false;
	foreach ( $uses_font ? array() : dobra_blocks_get_used_themes_on_page() as $block_type => $theme_ids ) {
		foreach ( $theme_ids as $theme_id ) {
			$values    = dobra_blocks_find_theme( $block_type, $theme_id )['values'] ?? array();
			$uses_font = $uses_font || strpos( (string) wp_json_encode( $values ), 'dashicons:' ) !== false;
		}
	}
	if ( $uses_font ) {
		wp_enqueue_style( 'dashicons' );
	}
}
add_action( 'wp_enqueue_scripts', 'dobra_blocks_enqueue_page_dashicons' );

/**
 * Render callback for Accordion block
 *
 * The saved HTML plus what the block's theme says today.
 *
 * @param array  $attributes Block attributes.
 * @param string $content    Block content.
 * @return string Block HTML.
 */
function dobra_blocks_render_accordion_block( $attributes, $content ) {
	dobra_blocks_queue_block_theme( 'accordion', $attributes );
	$content = dobra_blocks_render_saved_block( 'accordion', $attributes, $content );
	return empty( $attributes['initiallyOpen'] ) ? dobra_blocks_close_accordion( $content ) : $content;
}

/**
 * Close an accordion for the page
 *
 * It is saved open: without the plugin nobody could open it, and its text would be lost.
 *
 * @param string $content Block HTML.
 * @return string
 */
function dobra_blocks_close_accordion( $content ) {
	$html = new WP_HTML_Tag_Processor( $content );
	// The first ones are its own; those of accordions inside it come later.
	if ( $html->next_tag( array( 'class_name' => 'accordion-title' ) ) ) {
		$html->set_attribute( 'aria-expanded', 'false' );
	}
	if ( $html->next_tag( array( 'class_name' => 'accordion-content' ) ) ) {
		$html->set_attribute( 'hidden', true );
	}
	return $html->get_updated_html();
}

/**
 * Render callback for Tabs block
 *
 * @param array  $attributes Block attributes.
 * @param string $content    Block content.
 * @return string Block HTML.
 */
function dobra_blocks_render_tabs_block( $attributes, $content ) {
	dobra_blocks_queue_block_theme( 'tabs', $attributes );
	return dobra_blocks_render_saved_block( 'tabs', $attributes, $content );
}

/**
 * Render callback for TOC block
 *
 * @param array  $attributes Block attributes.
 * @param string $content    Block content.
 * @return string Block HTML.
 */
function dobra_blocks_render_toc_block( $attributes, $content ) {
	dobra_blocks_queue_block_theme( 'toc', $attributes );
	return dobra_blocks_render_saved_block( 'toc', $attributes, $content );
}

/**
 * Bring a block saved earlier up to date with its theme and the site language
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param array  $attributes Block attributes.
 * @param string $content    Saved HTML of the block.
 * @return string
 */
function dobra_blocks_render_saved_block( $block_type, $attributes, $content ) {
	$content = dobra_blocks_apply_theme_behaviors( $block_type, $attributes, $content );
	$content = dobra_blocks_apply_theme_markup( $block_type, $attributes, $content );
	$content = dobra_blocks_prepare_backdrop( $block_type, dobra_blocks_get_backdrop_values( $block_type, $attributes ), $content );
	if ( strpos( $content, 'class="dashicons ' ) !== false ) {
		wp_enqueue_style( 'dashicons' );
	}
	return dobra_blocks_translate_markup( $block_type, $content );
}
