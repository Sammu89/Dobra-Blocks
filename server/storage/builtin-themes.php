<?php
/**
 * Themes that come with the plugin
 *
 * They live in builtin-themes.json and never in the database, so nobody can change or delete
 * them: they are a start for new themes. Their ids have a colon, which the name of a saved
 * theme cannot have, so the two never collide.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

namespace DobraBlocks\ThemeStorage;

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

// The ones for everyday use, restrained first. The others are the gallery of extreme looks.
// The lists follow the order of builtin-themes.json.
const BASIC_THEMES = array(
	'dobra:plain',
	'dobra:default',
	'dobra:site',
	'dobra:card',
	'dobra:corporate',
	'dobra:clinic',
	'dobra:boutique',
	'dobra:journal',
	'dobra:graphite',
	'dobra:minimal',
	'dobra:discreet',
	'dobra:ocean',
	'dobra:terracotta',
	'dobra:night',
);

/**
 * Names in the language of the person
 *
 * @return array Names by theme id.
 */
function get_builtin_labels() {
	return array(
		'dobra:plain'        => __( 'WordPress', 'dobra-blocks' ),
		'dobra:default'      => __( 'Dobra', 'dobra-blocks' ),
		'dobra:site'         => __( 'Site colors', 'dobra-blocks' ),
		'dobra:card'         => __( 'Card', 'dobra-blocks' ),
		'dobra:corporate'    => __( 'Corporate', 'dobra-blocks' ),
		'dobra:clinic'       => __( 'Clinic', 'dobra-blocks' ),
		'dobra:boutique'     => __( 'Boutique', 'dobra-blocks' ),
		'dobra:journal'      => __( 'Journal', 'dobra-blocks' ),
		'dobra:graphite'     => __( 'Graphite', 'dobra-blocks' ),
		'dobra:ocean'        => __( 'Ocean', 'dobra-blocks' ),
		'dobra:terracotta'   => __( 'Terracotta', 'dobra-blocks' ),
		'dobra:night'        => __( 'Night', 'dobra-blocks' ),
		'dobra:minimal'      => __( 'Minimal', 'dobra-blocks' ),
		'dobra:terminal'     => __( 'Terminal', 'dobra-blocks' ),
		'dobra:poster'       => __( 'Poster', 'dobra-blocks' ),
		'dobra:comic'        => __( 'Comic book', 'dobra-blocks' ),
		'dobra:letter'       => __( 'Letter', 'dobra-blocks' ),
		'dobra:soap'         => __( 'Soap', 'dobra-blocks' ),
		'dobra:doll'         => __( 'Nesting doll', 'dobra-blocks' ),
		'dobra:help'         => __( 'Help center', 'dobra-blocks' ),
		'dobra:control-room' => __( 'Control room', 'dobra-blocks' ),
		'dobra:switch'       => __( 'Switch', 'dobra-blocks' ),
		'dobra:cutout'       => __( 'Paper cut-out', 'dobra-blocks' ),
		'dobra:calendar'     => __( 'Advent calendar', 'dobra-blocks' ),
		'dobra:magazine'     => __( 'Magazine', 'dobra-blocks' ),
		'dobra:discreet'     => __( 'Discreet', 'dobra-blocks' ),
		'dobra:herdade'      => __( 'Country estate', 'dobra-blocks' ),
		'dobra:menu'         => __( 'Restaurant menu', 'dobra-blocks' ),
		'dobra:levels'       => __( 'Five colors', 'dobra-blocks' ),
		'dobra:folded'       => __( 'Folded', 'dobra-blocks' ),
	);
}

/**
 * Whether an id belongs to a theme of the plugin
 *
 * @param string $id Theme id.
 * @return bool
 */
function is_builtin( $id ) {
	return strpos( (string) $id, 'dobra:' ) === 0;
}

/**
 * Themes of the plugin for one block type
 *
 * @param string $block_type Block type.
 * @return array Themes by id, in the same shape as the saved ones.
 */
function get_builtin_themes( $block_type ) {
	static $values = null;
	if ( null === $values ) {
		$json   = file_get_contents( __DIR__ . '/builtin-themes.json' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- local file.
		$values = json_decode( str_replace( '%images%', DOBRA_BLOCKS_PLUGIN_URL . 'images', $json ), true );
	}
	$themes = array();
	foreach ( $values[ $block_type ] ?? array() as $id => $theme_values ) {
		$themes[ $id ] = array(
			'name'    => $id,
			'values'  => $theme_values,
			'builtIn' => true,
		);
	}
	return $themes;
}

/**
 * The same themes with what a list of themes needs: name, gallery or not, hidden or not
 *
 * @param string $block_type Block type.
 * @return array Themes by id.
 */
function get_listed_builtin_themes( $block_type ) {
	$themes = get_builtin_themes( $block_type );
	$labels = get_builtin_labels();
	$hidden = get_hidden_themes()[ $block_type ] ?? array();
	if ( isset( $themes['dobra:plain'] ) && DOBRA_BLOCKS_EDITION === 'native' ) {
		// A block without a theme has the look of WordPress: this one is never chosen by name.
		$hidden[]                       = 'dobra:plain';
		$themes['dobra:plain']['plain'] = true;
	} else {
		// A block of ours without a theme has the default look already.
		unset( $themes['dobra:plain'], $themes['dobra:default'] );
	}
	foreach ( $themes as $id => $theme ) {
		$themes[ $id ]['label']   = $labels[ $id ] ?? $id;
		$themes[ $id ]['gallery'] = ! in_array( $id, BASIC_THEMES, true );
		$themes[ $id ]['hidden']  = in_array( $id, $hidden, true );
	}
	return $themes;
}

/**
 * Themes of the plugin the site does not want in its lists
 *
 * Only the lists leave them out: blocks that use one keep it, so resolve_theme() never
 * looks here.
 *
 * @return array Theme ids by block type.
 */
function get_hidden_themes() {
	return (array) get_option( 'dobra_blocks_hidden_themes', array() );
}

/**
 * Hide themes of the plugin, or bring them back
 *
 * @param string   $block_type Block type.
 * @param string[] $ids        Theme ids.
 * @param bool     $hide       Hide or show.
 * @return array|\WP_Error Hidden ids of the block type.
 */
function set_hidden_themes( $block_type, $ids, $hide ) {
	$error = first_error( validate_block_type( $block_type ) );
	if ( $error ) {
		return $error;
	}
	$builtin = get_builtin_themes( $block_type );
	foreach ( $ids as $id ) {
		if ( ! isset( $builtin[ $id ] ) ) {
			return not_found( $id );
		}
	}
	$hidden                = get_hidden_themes();
	$before                = $hidden[ $block_type ] ?? array();
	$hidden[ $block_type ] = $hide
		? array_values( array_unique( array_merge( $before, $ids ) ) )
		: array_values( array_diff( $before, $ids ) );
	update_option( 'dobra_blocks_hidden_themes', $hidden, false );
	return $hidden[ $block_type ];
}
