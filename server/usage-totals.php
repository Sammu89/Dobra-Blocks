<?php
/**
 * How the plugin is used on this site, for the usage statistics
 *
 * Only runs before a report is sent (class-dobra-blocks-usage-statistics.php), never for a visitor. Totals mean the
 * same in both editions: an accordion or tabs of WordPress only count with something of ours.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Published pages with each block, themes created, and functions and ready-made themes in use
 *
 * @return array{totals: int[], features: string[]}
 */
function dobra_blocks_count_usage() {
	$pages = array(
		'accordion' => 0,
		'tabs'      => 0,
		'toc'       => 0,
	);
	$found = array();
	// Kept to add what the patterns of each page have, once every pattern is read.
	$patterns = array();
	$waiting  = array();
	$count    = function ( $names, $is_page ) use ( &$pages, &$found ) {
		$found += $names;
		foreach ( $is_page ? array_keys( $pages ) : array() as $block_type ) {
			$pages[ $block_type ] += isset( $names[ $block_type ] ) ? 1 : 0;
		}
	};

	$page_types = array_diff( get_post_types( array( 'public' => true ) ), array( 'attachment' ) );
	foreach ( dobra_blocks_read_published( array_merge( $page_types, \DobraBlocks\ThemeStorage\SHARED_POST_TYPES ) ) as $post ) {
		$usage = dobra_blocks_find_usage( parse_blocks( $post->post_content ) );
		if ( 'wp_block' === $post->post_type ) {
			// A pattern that no page shows is not in use.
			$patterns[ (int) $post->ID ] = $usage;
		} elseif ( $usage['patterns'] ) {
			$waiting[] = array( $usage, in_array( $post->post_type, $page_types, true ) );
		} else {
			$count( $usage['names'], in_array( $post->post_type, $page_types, true ) );
		}
	}
	foreach ( (array) get_option( 'widget_block', array() ) as $widget ) {
		if ( is_array( $widget ) && isset( $widget['content'] ) ) {
			$waiting[] = array( dobra_blocks_find_usage( parse_blocks( $widget['content'] ) ), false );
		}
	}
	foreach ( $waiting as list( $usage, $is_page ) ) {
		$names = $usage['names'];
		$queue = array_keys( $usage['patterns'] );
		$seen  = array();
		while ( $queue ) {
			// Patterns can be inside patterns.
			$id = array_pop( $queue );
			if ( ! isset( $seen[ $id ] ) && isset( $patterns[ $id ] ) ) {
				$seen[ $id ] = true;
				$names      += $patterns[ $id ]['names'];
				$queue       = array_merge( $queue, array_keys( $patterns[ $id ]['patterns'] ) );
			}
		}
		$count( $names, $is_page );
	}

	if ( dobra_blocks_get_auto_toc()['types'] ) {
		$found['toc_auto'] = true;
	}
	$features = array_keys( array_diff_key( $found, $pages ) );
	sort( $features );

	$themes = 0;
	foreach ( array_keys( $pages ) as $block_type ) {
		$themes += count( \DobraBlocks\ThemeStorage\get_block_themes( $block_type ) );
	}
	return array(
		'totals'   => array(
			'accordion_pages' => $pages['accordion'],
			'tabs_pages'      => $pages['tabs'],
			'toc_pages'       => $pages['toc'],
			'custom_themes'   => $themes,
		),
		// The server takes 100 at most.
		'features' => array_slice( $features, 0, 100 ),
	);
}

/**
 * Published content that can have the blocks, a few at a time
 *
 * Comparing bytes, without the rules for capitals and accents, reads a large site 5 times faster.
 *
 * @param string[] $post_types Post types.
 * @return Generator Rows with ID, post_type and post_content.
 */
function dobra_blocks_read_published( $post_types ) {
	global $wpdb;
	$last  = 0;
	$types = implode( ', ', array_fill( 0, count( $post_types ), '%s' ) );
	do {
		// phpcs:disable WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQLPlaceholders -- no WordPress function searches several texts in all post types; $types only has placeholders.
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT ID, post_type, post_content FROM {$wpdb->posts}
				WHERE ID > %d
				AND post_status = 'publish'
				AND post_type IN ( {$types} )
				AND ( post_content LIKE CAST( %s AS BINARY ) OR post_content LIKE CAST( %s AS BINARY ) OR post_content LIKE CAST( %s AS BINARY ) )
				ORDER BY ID LIMIT 50",
				array_merge(
					array( $last ),
					array_values( $post_types ),
					array(
						'%' . $wpdb->esc_like( '<!-- wp:dobra-blocks/' ) . '%',
						'%' . $wpdb->esc_like( '"dobra' ) . '%',
						'%' . $wpdb->esc_like( '<!-- wp:block {' ) . '%',
					)
				)
			)
		);
		// phpcs:enable
		foreach ( $rows as $row ) {
			$last = (int) $row->ID;
			yield $row;
		}
		$found = count( $rows );
	} while ( 50 === $found );
}

/**
 * What some blocks use
 *
 * @param array[] $blocks Parsed blocks.
 * @return array{names: true[], patterns: true[]} Block types, functions and ready-made themes, and
 *               ids of synced patterns.
 */
function dobra_blocks_find_usage( $blocks ) {
	$usage = array(
		'names'    => array(),
		'patterns' => array(),
	);
	foreach ( $blocks as $block ) {
		$name  = (string) $block['blockName'];
		$attrs = $block['attrs'];
		if ( 'core/block' === $name && ! empty( $attrs['ref'] ) ) {
			$usage['patterns'][ (int) $attrs['ref'] ] = true;
		} elseif ( strpos( $name, 'dobra-blocks/' ) === 0 ) {
			$usage['names'] += dobra_blocks_name_own_usage( substr( $name, 13 ), $attrs );
		} elseif ( DOBRA_BLOCKS_EDITION === 'native' && isset( DOBRA_BLOCKS_NATIVE[ $name ] ) && dobra_blocks_is_enhanced( $block ) ) {
			$block_type      = DOBRA_BLOCKS_NATIVE[ $name ];
			$look            = dobra_blocks_get_look( $block );
			$usage['names'] += dobra_blocks_name_look( $block_type, empty( $attrs['dobraTheme'] ) ? '' : $look['theme'], $look['values'] )
				+ dobra_blocks_name_group( $look['values'], ! empty( $attrs['autoclose'] ) );
		} elseif ( DOBRA_BLOCKS_EDITION === 'native' && in_array( $name, array( 'core/accordion-heading', 'core/tab-panel' ), true ) ) {
			$usage['names'] += dobra_blocks_name_title( $attrs['dobraSubtitle'] ?? '', $attrs['dobraBadge'] ?? '', $attrs['dobraIcon'] ?? null );
		}
		if ( $block['innerBlocks'] ) {
			$inside             = dobra_blocks_find_usage( $block['innerBlocks'] );
			$usage['names']    += $inside['names'];
			$usage['patterns'] += $inside['patterns'];
		}
	}
	return $usage;
}

/**
 * What a block of our own uses
 *
 * @param string $block Name, without "dobra-blocks/".
 * @param array  $attrs Attributes.
 * @return true[]
 */
function dobra_blocks_name_own_usage( $block, $attrs ) {
	if ( 'accordion-group' === $block ) {
		return dobra_blocks_name_group( $attrs, $attrs['oneAtATime'] ?? true );
	}
	if ( 'tab-panel' === $block ) {
		return dobra_blocks_name_title( $attrs['subtitle'] ?? '', $attrs['badge'] ?? '', $attrs['icon'] ?? null );
	}
	if ( ! in_array( $block, \DobraBlocks\ThemeStorage\BLOCK_TYPES, true ) ) {
		return array();
	}
	$theme = dobra_blocks_get_block_theme( $block, $attrs );
	$names = dobra_blocks_name_look( $block, $theme['name'] ?? '', dobra_blocks_get_backdrop_values( $block, $attrs ) + $attrs );
	if ( 'accordion' === $block ) {
		$names += dobra_blocks_name_title( $attrs['subtitle'] ?? '', $attrs['badge'] ?? '' );
	}
	if ( ! empty( $attrs['tocEdits'] ) ) {
		$names['toc_edited_entries'] = true;
	}
	return $names;
}

/**
 * The block type, its theme if it comes with the plugin, and the functions of its look
 *
 * @param string $block_type Block type.
 * @param string $theme      Theme id, empty without one. Themes created on the site are never named.
 * @param array  $values     Values by option.
 * @return true[]
 */
function dobra_blocks_name_look( $block_type, $theme, $values ) {
	// "Default" and "plain" are how a block without a theme looks
	$has_theme  = \DobraBlocks\ThemeStorage\is_builtin( $theme ) && ! in_array( $theme, array( 'dobra:default', 'dobra:plain' ), true );
	$theme_name = "theme_{$block_type}_" . str_replace( array( 'dobra:', '-' ), array( '', '_' ), $theme );
	$has_photo  = ( $values['backdrop'] ?? '' ) === 'photo';
	return array_filter(
		array(
			$block_type                => true,
			$theme_name                => $has_theme,
			'tabs_vertical'            => 'tabs' === $block_type && ( $values['orientation'] ?? 'horizontal' ) !== 'horizontal',
			'tabs_accordion_on_phones' => ( $values['mobileLayout'] ?? '' ) === 'accordion',
			'background_photo'         => $has_photo,
			'background_blur'          => ( $has_photo && (float) ( $values['backdropBlur'] ?? 22 ) > 0 ) || (float) ( $values['glassBlur'] ?? 0 ) > 0,
			'color_filter'             => ( $values['backdrop'] ?? 'none' ) !== 'none' && (float) ( $values['filterStrength'] ?? 45 ) > 0,
		)
	);
}

/**
 * Functions of a group of accordions
 *
 * @param array $values        Values by option.
 * @param bool  $one_at_a_time Whether opening one closes the others: then there is no "Open all".
 * @return true[]
 */
function dobra_blocks_name_group( $values, $one_at_a_time ) {
	return array_filter(
		array(
			'accordion_search'    => ! empty( $values['showSearch'] ),
			'accordion_numbering' => ( $values['numbering'] ?? 'none' ) !== 'none',
			'accordion_open_all'  => ! empty( $values['showToggleAll'] ) && ! $one_at_a_time,
		)
	);
}

/**
 * Functions of one title
 *
 * @param string     $subtitle Subtitle.
 * @param string     $badge    Badge.
 * @param array|null $icon     Icon, only for tabs.
 * @return true[]
 */
function dobra_blocks_name_title( $subtitle, $badge, $icon = null ) {
	return array_filter(
		array(
			'subtitles'  => '' !== $subtitle,
			'badges'     => '' !== $badge,
			'tabs_icons' => ! empty( $icon['value'] ),
		)
	);
}
