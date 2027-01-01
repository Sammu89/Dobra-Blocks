<?php
/**
 * What the plugin adds to WordPress's own Accordion and Tabs blocks
 *
 * The choices are attributes of the native blocks: they live in the comment of the block and
 * never in its saved HTML, so an article stays valid, and readable, without the plugin.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const DOBRA_BLOCKS_NATIVE = array(
	'core/accordion' => 'accordion',
	'core/tabs'      => 'tabs',
);

// The look of WordPress, for blocks with choices of ours but no theme.
const DOBRA_BLOCKS_PLAIN_THEME = 'dobra:plain';

/**
 * Add the attributes, for the editor and the page
 *
 * Options and theme are on the root block. The blocks inside only have what is their own.
 *
 * @param array $metadata Contents of block.json.
 * @return array
 */
function dobra_blocks_extend_native_blocks( $metadata ) {
	$text  = array( 'type' => 'string' );
	$root  = array(
		'attributes' => array(
			'dobraTheme'   => $text,
			'dobraOptions' => array( 'type' => 'object' ),
		),
	);
	$added = array(
		'core/accordion'         => $root,
		'core/tabs'              => $root,
		// Differences of one item from the others.
		'core/accordion-item'    => array(
			'attributes'  => array( 'dobraOptions' => array( 'type' => 'object' ) ),
			'usesContext' => array( 'dobra-blocks/look', 'core/accordion-icon-position', 'core/accordion-show-icon' ),
		),
		'core/accordion-heading' => array(
			'attributes' => array(
				'dobraSubtitle' => $text,
				'dobraBadge'    => $text,
			),
		),
		'core/tab-panel'         => array(
			'attributes'  => array(
				'dobraSubtitle' => $text,
				'dobraBadge'    => $text,
				'dobraIcon'     => array( 'type' => 'object' ),
				'dobraHidden'   => array( 'type' => 'boolean' ),
			),
			'usesContext' => array( 'dobra-blocks/look', 'core/tabs-list' ),
		),
	);
	if ( in_array( $metadata['name'] ?? '', array( 'dobra-blocks/accordion', 'dobra-blocks/accordion-group', 'dobra-blocks/tabs' ), true ) ) {
		// Articles made before WordPress 7.1 keep them, but nobody adds more.
		$metadata['supports']['inserter'] = false;
	}
	foreach ( $added[ $metadata['name'] ?? '' ] ?? array() as $key => $values ) {
		$metadata[ $key ] = 'usesContext' === $key
			? array_values( array_unique( array_merge( $metadata[ $key ] ?? array(), $values ) ) )
			: ( $metadata[ $key ] ?? array() ) + $values;
	}
	return $metadata;
}
add_filter( 'block_type_metadata', 'dobra_blocks_extend_native_blocks' );
