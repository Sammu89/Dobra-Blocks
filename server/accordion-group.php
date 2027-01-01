<?php
/**
 * Accordion group
 *
 * The saved HTML is only a container with its accordions. The search box and the "Open all"
 * button are added when the page is shown: their texts follow the language of the site, and they can
 * change without making saved posts invalid.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Register the block
 */
function dobra_blocks_register_accordion_group() {
	register_block_type(
		DOBRA_BLOCKS_PLUGIN_DIR . 'blocks/accordion-group',
		array( 'render_callback' => 'dobra_blocks_render_accordion_group' )
	);
}
add_action( 'init', 'dobra_blocks_register_accordion_group' );

/**
 * Add the search box and the button to the saved HTML
 *
 * @param array  $attributes Block attributes.
 * @param string $content    Saved HTML with the accordions already drawn.
 * @return string
 */
function dobra_blocks_render_accordion_group( $attributes, $content ) {
	if ( strpos( $content, 'dobra-accordion ' ) === false ) {
		return $content;
	}
	$content = dobra_blocks_share_backdrop( $content );
	$added   = '';
	if ( ! empty( $attributes['showSearch'] ) ) {
		$added .= dobra_blocks_render_group_search( $attributes );
	}
	if ( ! empty( $attributes['showToggleAll'] ) && empty( $attributes['oneAtATime'] ) ) {
		$added .= dobra_blocks_render_group_toggle( $attributes );
	}
	if ( $added === '' ) {
		return $content;
	}
	$opening = '/^\s*<div\b(?:[^>"\']++|"[^"]*+"|\'[^\']*+\')*+>/';
	return preg_replace_callback(
		$opening,
		function ( $found ) use ( $added ) {
			return $found[0] . $added;
		},
		$content,
		1
	);
}

/**
 * Search box: shared/page/group-search.js
 *
 * @param array $attributes Block attributes.
 * @return string
 */
function dobra_blocks_render_group_search( $attributes ) {
	$text = trim( (string) ( $attributes['searchPlaceholder'] ?? '' ) );
	$text = $text === '' ? __( 'Search', 'dobra-blocks' ) : $text;
	return sprintf(
		'<div class="accordion-group-search"><input type="search" autocomplete="off" placeholder="%1$s" aria-label="%1$s"><p class="accordion-group-search-status" role="status" data-none="%2$s" data-one="%3$s" data-many="%4$s"></p></div>',
		esc_attr( $text ),
		esc_attr__( 'No results', 'dobra-blocks' ),
		/* translators: %s: The number 1 */
		esc_attr__( '%s result', 'dobra-blocks' ),
		/* translators: %s: Number of results */
		esc_attr__( '%s results', 'dobra-blocks' )
	);
}

/**
 * "Open all" button
 *
 * @param array $attributes Block attributes.
 * @return string
 */
function dobra_blocks_render_group_toggle( $attributes ) {
	$align     = in_array( $attributes['toggleAllAlign'], array( 'left', 'center' ), true ) ? $attributes['toggleAllAlign'] : 'right';
	$is_button = $attributes['toggleAllStyle'] === 'button';
	return sprintf(
		'<div class="accordion-group-actions is-%1$s"><button type="button" class="accordion-group-toggle %2$s" data-open-text="%3$s" data-close-text="%4$s">%5$s</button></div>',
		$align,
		$is_button ? 'is-button wp-element-button' : 'is-link',
		esc_attr__( 'Open all', 'dobra-blocks' ),
		esc_attr__( 'Close all', 'dobra-blocks' ),
		esc_html__( 'Open all', 'dobra-blocks' )
	);
}
