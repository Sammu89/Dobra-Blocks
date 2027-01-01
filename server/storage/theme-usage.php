<?php
/**
 * Where themes are used
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

namespace DobraBlocks\ThemeStorage;

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

// Content that shows inside pages, and is not a page itself.
const SHARED_POST_TYPES = array( 'wp_block', 'wp_template', 'wp_template_part' );

/**
 * Theme names and synced patterns in some content
 *
 * @param string $content Post content.
 * @return array { names: names by block type, patterns: pattern ids }
 */
function find_names( $content ) {
	$found  = array(
		'names'    => array(),
		'patterns' => array(),
	);
	$offset = 0;
	while ( true ) {
		$start = strpos( $content, '<!-- wp:', $offset );
		if ( false === $start ) {
			break;
		}
		$end = strpos( $content, '-->', $start );
		if ( false === $end ) {
			break;
		}
		$offset  = $end;
		$comment = substr( $content, $start + 8, $end - $start - 8 );
		if ( preg_match( '/^(?:dobra-blocks|custom)\/(accordion|tabs|toc)\s/', $comment, $block ) ) {
			// Only the name: reading all the options of every block would be slow.
			if ( preg_match( '/"currentTheme":("(?:[^"\\\\]|\\\\.)*")/', $comment, $theme ) ) {
				$name = json_decode( $theme[1] );
				if ( is_string( $name ) && '' !== $name ) {
					$found['names'][ $block[1] ][ $name ] = true;
				}
			}
		} elseif ( preg_match( '/^(accordion|tabs)\s/', $comment, $block ) ) {
			// WordPress's own, with a theme of ours.
			$name = preg_match( '/"dobraTheme":("(?:[^"\\\\]|\\\\.)*")/', $comment, $theme ) ? json_decode( $theme[1] ) : '';
			if ( is_string( $name ) && '' !== $name ) {
				$found['names'][ $block[1] ][ $name ] = true;
			}
		} elseif ( preg_match( '/^block\s.*"ref":(\d+)/', $comment, $pattern ) ) {
			$found['patterns'][ (int) $pattern[1] ] = true;
		}
	}
	return $found;
}

/**
 * Names saved in every post, pattern, template and widget of the site
 *
 * @return array[] Each with type, title, and names by block type.
 */
function scan_site() {
	global $wpdb;
	$places = array();
	$last   = 0;
	do {
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- no WordPress function searches several texts in all post types.
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT ID, post_type, post_title, post_content FROM {$wpdb->posts}
				WHERE ID > %d
				AND post_status NOT IN ( 'trash', 'auto-draft', 'inherit' )
				AND ( post_content LIKE %s OR post_content LIKE %s OR post_content LIKE %s )
				ORDER BY ID LIMIT 200",
				$last,
				'%' . $wpdb->esc_like( '"currentTheme":' ) . '%',
				'%' . $wpdb->esc_like( '"dobraTheme":' ) . '%',
				'%' . $wpdb->esc_like( '<!-- wp:block {' ) . '%'
			)
		);
		foreach ( $rows as $row ) {
			$last            = (int) $row->ID;
			$places[ $last ] = find_names( $row->post_content ) + array(
				'type'  => $row->post_type,
				'title' => $row->post_title,
			);
		}
		$found = count( $rows );
	} while ( 200 === $found );

	// A page also shows what its patterns have, and patterns can be inside patterns.
	foreach ( $places as $id => $place ) {
		$queue = array_keys( $place['patterns'] );
		$seen  = array();
		while ( $queue ) {
			$pattern = array_pop( $queue );
			if ( isset( $seen[ $pattern ] ) || ! isset( $places[ $pattern ] ) ) {
				continue;
			}
			$seen[ $pattern ] = true;
			foreach ( $places[ $pattern ]['names'] as $block_type => $names ) {
				$places[ $id ]['names'][ $block_type ] = $names + ( $places[ $id ]['names'][ $block_type ] ?? array() );
			}
			$queue = array_merge( $queue, array_keys( $places[ $pattern ]['patterns'] ) );
		}
	}

	foreach ( (array) get_option( 'widget_block', array() ) as $number => $widget ) {
		if ( is_array( $widget ) && isset( $widget['content'] ) ) {
			$places[ "widget-{$number}" ] = find_names( $widget['content'] ) + array(
				'type'  => 'widget',
				'title' => '',
			);
		}
	}
	return $places;
}

/**
 * Where each theme of a block type is used today
 *
 * @param string     $block_type Block type.
 * @param array|null $places     Result of scan_site(), to read several block types at once.
 * @return array By theme: pages (title by post id) and shared (number of patterns, templates and widgets).
 */
function get_usage( $block_type, $places = null ) {
	$usage    = array();
	$resolved = array();
	foreach ( $places ?? scan_site() as $id => $place ) {
		$themes = array();
		foreach ( array_keys( $place['names'][ $block_type ] ?? array() ) as $name ) {
			if ( ! array_key_exists( $name, $resolved ) ) {
				$resolved[ $name ] = resolve_theme( $block_type, (string) $name )['name'] ?? '';
			}
			$themes[ $resolved[ $name ] ] = true;
		}
		unset( $themes[''] );
		foreach ( array_keys( $themes ) as $theme ) {
			$usage[ $theme ] = $usage[ $theme ] ?? array(
				'pages'  => array(),
				'shared' => 0,
			);
			if ( 'widget' === $place['type'] || in_array( $place['type'], SHARED_POST_TYPES, true ) ) {
				++$usage[ $theme ]['shared'];
			} else {
				$usage[ $theme ]['pages'][ $id ] = $place['title'];
			}
		}
	}
	return $usage;
}

/**
 * Whether any place still has a name as saved
 *
 * @param string $block_type Block type.
 * @param string $name       Theme name.
 * @return bool
 */
function is_name_in_posts( $block_type, $name ) {
	foreach ( scan_site() as $place ) {
		if ( isset( $place['names'][ $block_type ][ $name ] ) ) {
			return true;
		}
	}
	return false;
}
