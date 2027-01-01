<?php
/**
 * Table of contents in the HTML of the page
 *
 * The list needs every heading of the article, so it is written after WordPress has put the
 * whole article together. Readers without JavaScript and search engines get it, and the page
 * does not move when the script arrives. blocks/toc/frontend.js does the same work for a table
 * of contents outside the article, in a template or a widget: both must find the same headings
 * and write the same HTML.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Words read per minute, and characters in languages written without spaces.
const DOBRA_BLOCKS_WORDS_PER_MINUTE      = 200;
const DOBRA_BLOCKS_CHARACTERS_PER_MINUTE = 500;

// Tags. Comments and elements whose contents are not HTML come first, to be skipped whole.
// Groups of a tag: 2 closing slash, 3 name, 4 attributes.
const DOBRA_BLOCKS_TAGS = '/<!--.*?-->|<(script|style|template|textarea|noscript|iframe)\b.*?<\/\1\s*>|<(\/?)([a-z][a-z0-9]*)\b((?:[^>"\']++|"[^"]*+"|\'[^\']*+\')*+)>/is';

/**
 * Give the headings of an article their names and write its tables of contents
 *
 * @param string $content HTML of the article.
 * @return string
 */
function dobra_blocks_complete_toc( $content ) {
	$parts = dobra_blocks_get_other_parts();
	if ( strpos( $content . implode( '', $parts ), 'dobra-toc' ) === false ) {
		return $content;
	}

	// Several whole articles in one page can have equal headings.
	$is_only_article = is_singular() && get_the_ID() === get_queried_object_id();
	$suffix          = $is_only_article || ! get_the_ID() ? '' : '-' . get_the_ID();

	// Also without a table of contents in this part: the one in another part links to its headings.
	list( $content, $headings ) = dobra_blocks_name_headings( $content, $suffix );
	$headings                   = dobra_blocks_add_other_headings( $headings, $parts );
	$minutes                    = null;
	$offset                     = 0;
	while ( true ) {
		$block = dobra_blocks_find_element( $content, 'dobra-toc', $offset );
		if ( ! $block ) {
			return $content;
		}
		$html = substr( $content, $block['start'], $block['end'] - $block['start'] );
		if ( strpos( $html, 'data-reading-time="true"' ) !== false && null === $minutes ) {
			$minutes = dobra_blocks_get_reading_minutes( implode( ' ', array_merge( array( $content ), $parts ) ) );
		}
		$html    = dobra_blocks_write_toc( $html, $headings, $minutes );
		$content = substr( $content, 0, $block['start'] ) . $html . substr( $content, $block['end'] );
		$offset  = $block['start'] + strlen( $html );
	}
}
// After shortcodes, embeds and most plugins.
add_filter( 'the_content', 'dobra_blocks_complete_toc', 100 );

/**
 * The other parts of an article divided with page breaks, as they were saved
 *
 * Showing them whole would run their shortcodes and load their styles for nothing. Headings
 * that only exist once the part is shown, such as those of a shortcode, are not found.
 *
 * @return string[] HTML by number of the part, empty for an article with only one.
 */
function dobra_blocks_get_other_parts() {
	global $pages, $page;
	if ( ! is_singular() || get_the_ID() !== get_queried_object_id() || ! is_array( $pages ) || count( $pages ) < 2 ) {
		return array();
	}
	$parts   = array();
	$current = min( max( 1, (int) $page ), count( $pages ) );
	foreach ( array_values( $pages ) as $index => $html ) {
		if ( $index + 1 !== $current ) {
			$parts[ $index + 1 ] = dobra_blocks_insert_patterns( $html );
		}
	}
	return $parts;
}

/**
 * Put the contents of synced patterns in their place
 *
 * @param string $html  Saved HTML.
 * @param int    $depth Patterns around this one.
 * @return string
 */
function dobra_blocks_insert_patterns( $html, $depth = 0 ) {
	return (string) preg_replace_callback(
		'/<!-- wp:block (\{.*?\}) \/-->/s',
		function ( $found ) use ( $depth ) {
			$ref     = json_decode( $found[1], true )['ref'] ?? 0;
			$pattern = $ref && $depth < 5 ? get_post( (int) $ref ) : null;
			return $pattern && 'wp_block' === $pattern->post_type && 'publish' === $pattern->post_status && '' === $pattern->post_password
				? dobra_blocks_insert_patterns( $pattern->post_content, $depth + 1 )
				: '';
		},
		$html
	);
}

/**
 * Join the headings of the other parts of an article to the ones of the part being shown
 *
 * @param array    $headings Headings of this part.
 * @param string[] $parts    Result of dobra_blocks_get_other_parts().
 * @return array Headings of the article in order. The ones of other parts have their address in "url".
 */
function dobra_blocks_add_other_headings( $headings, $parts ) {
	$before = array();
	$after  = array();
	$last   = 0;
	foreach ( $parts as $number => $html ) {
		// The part being shown is the number that is missing.
		$is_after = $number !== $last + 1 || $after;
		$last     = $number;
		// WordPress does this to the text of the page, and the names come from it: "2x3" becomes "2×3".
		list( , $found ) = dobra_blocks_name_headings( has_filter( 'the_content', 'wptexturize' ) ? wptexturize( $html ) : $html );
		if ( ! $found ) {
			continue;
		}
		$url = preg_match( '/href="([^"]*)"/', _wp_link_page( $number ), $link ) ? html_entity_decode( $link[1], ENT_QUOTES, 'UTF-8' ) : '';
		foreach ( $found as $heading ) {
			$heading['url'] = $url;
			if ( $is_after ) {
				$after[] = $heading;
			} else {
				$before[] = $heading;
			}
		}
	}
	return array_merge( $before, $headings, $after );
}

/**
 * Name for the address of a heading, made from its text
 *
 * @param string $text   Text.
 * @param array  $taken  Names in use, as keys.
 * @param string $suffix Added to every name.
 * @return string
 */
function dobra_blocks_make_anchor( $text, $taken, $suffix = '' ) {
	$text = remove_accents( $text );
	$text = function_exists( 'mb_strtolower' ) ? mb_strtolower( $text, 'UTF-8' ) : strtolower( $text );
	$base = trim( (string) preg_replace( '/[^\p{L}\p{M}\p{N}]+/u', '-', $text ), '-' );
	$base = ( '' === $base ? 'section' : $base ) . $suffix;
	$name = $base;
	for ( $number = 2; isset( $taken[ $name ] ); $number++ ) {
		$name = "{$base}-{$number}";
	}
	return $name;
}

/**
 * Give a name to every heading that has none
 *
 * @param string $content HTML of the article.
 * @param string $suffix  Added to every new name.
 * @return array HTML, and the headings: level, text, id, classes, key
 */
function dobra_blocks_name_headings( $content, $suffix = '' ) {
	$headings = array();
	$taken    = array();
	preg_match_all( '/\sid\s*=\s*(?:"([^"]*)"|\'([^\']*)\')/i', $content, $ids, PREG_SET_ORDER );
	foreach ( $ids as $id ) {
		$taken[ html_entity_decode( end( $id ), ENT_QUOTES, 'UTF-8' ) ] = true;
	}

	preg_match_all( DOBRA_BLOCKS_TAGS, $content, $tags, PREG_SET_ORDER | PREG_OFFSET_CAPTURE );

	$skipped_tag   = null;
	$skipped_depth = 0;
	$accordion_id  = '';
	$open          = null;
	$result        = '';
	$written       = 0;
	foreach ( $tags as $tag ) {
		if ( ! isset( $tag[3] ) ) {
			continue;
		}
		$name       = strtolower( $tag[3][0] );
		$is_closing = '/' === $tag[2][0];
		if ( $skipped_tag ) {
			if ( $name === $skipped_tag ) {
				$skipped_depth += $is_closing ? -1 : 1;
				$skipped_tag    = $skipped_depth > 0 ? $skipped_tag : null;
			}
			continue;
		}

		if ( $is_closing ) {
			if ( ! $open || $name !== $open['name'] ) {
				continue;
			}
			$inner = substr( $content, $open['inner_start'], $tag[0][1] - $open['inner_start'] );
			$text  = dobra_blocks_get_heading_text( substr( $content, $open['start'], $tag[0][1] + strlen( $tag[0][0] ) - $open['start'] ) );
			$id    = $open['id'];
			if ( '' === $id && '' !== $text ) {
				$id           = dobra_blocks_make_anchor( $text, $taken, $suffix );
				$taken[ $id ] = true;
				$place        = $open['start'] + 1 + strlen( $open['name'] );
				$result      .= substr( $content, $written, $place - $written ) . ' id="' . esc_attr( $id ) . '"';
				$written      = $place;
			}
			$key = $id;
			if ( in_array( 'accordion-heading', $open['classes'], true ) ) {
				$key = '' === $accordion_id ? $id : $accordion_id;
			} elseif ( in_array( 'tab-heading', $open['classes'], true ) ) {
				$key = preg_match( '/\sid="tab-([^"]*)"/', $inner, $button ) ? $button[1] : '';
				// A tab of WordPress: the anchor the person gave it, never an automatic one.
				if ( '' === $key ) {
					$key = preg_match( '/\saria-controls="(?!tabs_\d+-tab-\d+")([^"]*)"/', $inner, $button ) ? $button[1] : $id;
				}
			}
			if ( '' !== $text ) {
				$headings[] = array(
					'level'   => (int) substr( $name, 1 ),
					'text'    => $text,
					'id'      => $id,
					'classes' => $open['classes'],
					'key'     => $key,
				);
			}
			$open = null;
			continue;
		}

		$attributes = $tag[4][0];
		$classes    = preg_split( '/\s+/', dobra_blocks_read_attribute( $attributes, 'class' ), -1, PREG_SPLIT_NO_EMPTY );
		if (
			in_array( $name, array( 'header', 'footer', 'nav', 'aside' ), true )
			|| array_intersect( $classes, array( 'sidebar', 'widget', 'dobra-toc' ) )
		) {
			$skipped_tag   = $name;
			$skipped_depth = 1;
			continue;
		}
		if ( in_array( 'dobra-accordion', $classes, true ) ) {
			$accordion_id = dobra_blocks_read_attribute( $attributes, 'data-accordion-id' );
		}
		if ( ! $open && preg_match( '/^h[1-6]$/', $name ) ) {
			$open = array(
				'name'        => $name,
				'start'       => $tag[0][1],
				'inner_start' => $tag[0][1] + strlen( $tag[0][0] ),
				'id'          => dobra_blocks_read_attribute( $attributes, 'id' ),
				'classes'     => $classes,
			);
		}
	}
	return array( $result . substr( $content, $written ), $headings );
}

/**
 * Value of an attribute
 *
 * @param string $attributes Attributes, as written in a tag.
 * @param string $name       Attribute.
 * @return string
 */
function dobra_blocks_read_attribute( $attributes, $name ) {
	return preg_match( "/(?:^|\\s){$name}\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'>]+))/i", $attributes, $found )
		? html_entity_decode( end( $found ), ENT_QUOTES, 'UTF-8' )
		: '';
}

/**
 * Text of a heading; of an accordion or tab, only its title
 *
 * Without what readers do not see or that is only decoration. shared/utils/heading-text.js
 * does the same work and must give the same text.
 *
 * @param string $html HTML of the heading, its own tag included.
 * @return string Empty for a heading that is itself hidden.
 */
function dobra_blocks_get_heading_text( $html ) {
	preg_match_all( DOBRA_BLOCKS_TAGS, $html, $tags, PREG_SET_ORDER | PREG_OFFSET_CAPTURE );
	if ( isset( $tags[0][4] ) && dobra_blocks_is_ignored_in_heading( strtolower( $tags[0][3][0] ), $tags[0][4][0] ) ) {
		return '';
	}
	$title = dobra_blocks_find_element( $html, 'accordion-title-text' ) ?? dobra_blocks_find_element( $html, 'tab-button-text' );
	if ( $title ) {
		$html = substr( $html, $title['inner_start'], $title['inner_end'] - $title['inner_start'] );
		preg_match_all( DOBRA_BLOCKS_TAGS, $html, $tags, PREG_SET_ORDER | PREG_OFFSET_CAPTURE );
	}

	$text    = '';
	$place   = 0;
	$ignored = null;
	$depth   = 0;
	foreach ( $tags as $tag ) {
		if ( ! $ignored ) {
			$text .= substr( $html, $place, $tag[0][1] - $place );
		}
		$place = $tag[0][1] + strlen( $tag[0][0] );
		if ( ! isset( $tag[3] ) ) {
			continue;
		}
		$name       = strtolower( $tag[3][0] );
		$is_closing = '/' === $tag[2][0];
		if ( $ignored ) {
			$depth  += $name !== $ignored ? 0 : ( $is_closing ? -1 : 1 );
			$ignored = $depth > 0 ? $ignored : null;
		} elseif ( 'br' === $name ) {
			$text .= ' '; // Two lines are two words.
		} elseif (
			! $is_closing
			&& substr( $tag[4][0], -1 ) !== '/'
			&& ! in_array( $name, array( 'img', 'wbr', 'input', 'source', 'embed', 'hr' ), true )
			&& dobra_blocks_is_ignored_in_heading( $name, $tag[4][0] )
		) {
			$ignored = $name;
			$depth   = 1;
		}
	}
	if ( ! $ignored ) {
		$text .= substr( $html, $place );
	}
	$text = html_entity_decode( $text, ENT_QUOTES, 'UTF-8' );
	return trim( (string) preg_replace( '/[\s\x{00A0}]+/u', ' ', $text ) );
}

/**
 * Whether an element of a heading is hidden, or only decoration: icons, link symbols, notes for
 * screen readers and footnote numbers
 *
 * @param string $name       Tag, in lower case.
 * @param string $attributes Attributes, as written in the tag.
 * @return bool
 */
function dobra_blocks_is_ignored_in_heading( $name, $attributes ) {
	$classes = preg_split( '/\s+/', dobra_blocks_read_attribute( $attributes, 'class' ) );
	return 'svg' === $name
		|| in_array( 'screen-reader-text', $classes, true )
		|| dobra_blocks_read_attribute( $attributes, 'aria-hidden' ) === 'true'
		// Without the values: "hidden" is also a common class.
		|| preg_match( '/\s(?:hidden|data-fn)(?=[\s=\/]|$)/i', preg_replace( '/"[^"]*"|\'[^\']*\'/', '""', $attributes ) );
}

/**
 * Minutes it takes to read an article
 *
 * @param string $content HTML of the article.
 * @return int
 */
function dobra_blocks_get_reading_minutes( $content ) {
	$toc = dobra_blocks_find_element( $content, 'dobra-toc' );
	while ( $toc ) {
		$content = substr( $content, 0, $toc['start'] ) . ' ' . substr( $content, $toc['end'] );
		$toc     = dobra_blocks_find_element( $content, 'dobra-toc', $toc['start'] );
	}
	// Tags become spaces, or the words of two paragraphs would count as one.
	$text       = preg_replace( '/<(script|style)\b.*?<\/\1\s*>|<[^>]*>/is', ' ', $content );
	$text       = html_entity_decode( (string) $text, ENT_QUOTES, 'UTF-8' );
	$characters = 0;
	$text       = preg_replace( '/[\p{Han}\p{Hiragana}\p{Katakana}]/u', ' ', $text, -1, $characters );
	$words      = preg_match_all( '/[\p{L}\p{M}\p{N}]+(?:[\'’.,-][\p{L}\p{M}\p{N}]+)*/u', (string) $text );
	return max( 1, (int) round( $words / DOBRA_BLOCKS_WORDS_PER_MINUTE + $characters / DOBRA_BLOCKS_CHARACTERS_PER_MINUTE ) );
}

/**
 * Write the list and the reading time of one table of contents
 *
 * @param string   $html     HTML of the block.
 * @param array    $headings Headings of the article.
 * @param int|null $minutes  Reading time.
 * @return string
 */
function dobra_blocks_write_toc( $html, $headings, $minutes ) {
	$empty_list = '/(<ul\b[^>]*\btoc-list\b[^>]*>)\s*(?=<\/ul>)/';
	$root       = new WP_HTML_Tag_Processor( $html );
	// Already written, for an article shown inside another one.
	if ( ! preg_match( $empty_list, $html ) || ! $root->next_tag( array( 'class_name' => 'dobra-toc' ) ) ) {
		return $html;
	}
	$entries = dobra_blocks_get_toc_entries( $root, $headings );
	// Saved hidden, so nothing shows where nobody can write the list, such as without the plugin.
	if ( count( $entries ) >= (int) $root->get_attribute( 'data-min-headings' ) ) {
		$root->remove_attribute( 'hidden' );
	}

	$numbering = array();
	for ( $level = 1; $level <= 6; $level++ ) {
		$style                              = $root->get_attribute( "data-h{$level}-numbering" );
		$numbering[ "h{$level}-numbering" ] = is_string( $style ) && '' !== $style ? $style : 'decimal';
	}
	$levels = array_column( $entries, 'level' );
	$base   = $levels ? min( $levels ) : 1;
	if ( 1 === $base && 'none' === $numbering['h1-numbering'] ) {
		$base = 2;
	}

	$list = $entries
		? dobra_blocks_render_toc_entries(
			$entries,
			$root->get_attribute( 'data-enable-hierarchical-indent' ) !== 'false',
			(string) ( $root->get_attribute( 'data-level-indent' ) ?? '1.25rem' )
		)
		: '<li class="toc-empty">' . esc_html__( 'No headings found.', 'dobra-blocks' ) . '</li>';

	$html = $root->get_updated_html();
	$html = preg_replace_callback(
		$empty_list,
		function ( $found ) use ( $numbering, $base, $list ) {
			$ul = new WP_HTML_Tag_Processor( $found[1] );
			$ul->next_tag();
			$style = (string) $ul->get_attribute( 'style' );
			foreach ( $numbering as $name => $value ) {
				$ul->set_attribute( "data-{$name}", $value );
				$style = dobra_blocks_set_style( $style, "--toc-{$name}", $value );
			}
			$ul->set_attribute( 'style', $style );
			$ul->set_attribute( 'data-base-level', (string) $base );
			// Tells the page script that the list is complete.
			$ul->set_attribute( 'data-ready', 'true' );
			return $ul->get_updated_html() . $list;
		},
		$html,
		1
	);
	return $minutes && strpos( $html, 'data-reading-time="true"' ) !== false
		? dobra_blocks_add_reading_time( $html, $minutes )
		: $html;
}

/**
 * Text of the reading time
 *
 * @param int|string $minutes Minutes.
 * @return string
 */
function dobra_blocks_get_reading_text( $minutes ) {
	/* translators: %s: Number of minutes. "min" is short for minutes. */
	return sprintf( __( '%s min read', 'dobra-blocks' ), $minutes );
}

/**
 * Put the reading time under the title, or alone when there is no title
 *
 * @param string $html    HTML of the block.
 * @param int    $minutes Minutes.
 * @return string
 */
function dobra_blocks_add_reading_time( $html, $minutes ) {
	$time  = ' <span class="toc-reading-time">' . esc_html( dobra_blocks_get_reading_text( number_format_i18n( $minutes ) ) ) . '</span>';
	$place = dobra_blocks_find_element( $html, 'toc-title-text' ) ?? dobra_blocks_find_element( $html, 'toc-header-wrapper' );
	return $place
		? substr( $html, 0, $place['inner_end'] ) . $time . substr( $html, $place['inner_end'] )
		: $html;
}

/**
 * Headings one table of contents lists, in its order and with its texts
 *
 * The same as detectHeadings() in blocks/toc/frontend.js and getEntries() in
 * shared/utils/toc-entries.js.
 *
 * @param WP_HTML_Tag_Processor $root     The block, at its first tag.
 * @param array                 $headings Headings of the article.
 * @return array
 */
function dobra_blocks_get_toc_entries( $root, $headings ) {
	$is_on     = function ( $name, $default_value = true ) use ( $root ) {
		$value = $root->get_attribute( "data-include-{$name}" );
		return null === $value ? $default_value : 'true' === $value;
	};
	$read_list = function ( $name ) use ( $root ) {
		return array_map( 'trim', explode( ',', (string) $root->get_attribute( $name ) ) );
	};
	$filter    = $root->get_attribute( 'data-filter-mode' );
	$included  = $read_list( 'data-include-classes' );
	$excluded  = $read_list( 'data-exclude-classes' );

	$headings = array_values(
		array_filter(
			$headings,
			function ( $heading ) use ( $is_on, $filter, $included, $excluded ) {
				$classes = $heading['classes'];
				if (
					! $is_on( "h{$heading['level']}", 1 !== $heading['level'] )
					|| ( array_intersect( array( 'accordion-heading', 'wp-block-accordion-heading' ), $classes ) && ! $is_on( 'accordions' ) )
					|| ( in_array( 'tab-heading', $classes, true ) && ! $is_on( 'tabs' ) )
				) {
					return false;
				}
				if ( 'Include by class' === $filter ) {
					return (bool) array_intersect( $classes, $included );
				}
				return 'Exclude by class' !== $filter || ! array_intersect( $classes, $excluded );
			}
		)
	);

	$changes = json_decode( rawurldecode( (string) $root->get_attribute( 'data-toc-edits' ) ), true );
	if ( ! is_array( $changes ) ) {
		return $headings;
	}
	$entries      = array();
	$hidden_level = PHP_INT_MAX;
	foreach ( dobra_blocks_sort_headings( $headings, (array) ( $changes['order'] ?? array() ) ) as $heading ) {
		if ( $heading['level'] > $hidden_level ) {
			continue;
		}
		if ( in_array( $heading['key'], (array) ( $changes['hidden'] ?? array() ), true ) ) {
			$hidden_level = $heading['level'];
			continue;
		}
		$hidden_level = PHP_INT_MAX;
		$text         = $changes['texts'][ $heading['key'] ] ?? '';
		if ( is_string( $text ) && '' !== $text ) {
			$heading['text'] = $text;
		}
		$entries[] = $heading;
	}
	return $entries;
}

/**
 * Put the headings in the chosen order: sortHeadings() in shared/utils/toc-entries.js
 *
 * @param array $headings Headings in the order of the article.
 * @param array $order    Keys in the order chosen.
 * @return array
 */
function dobra_blocks_sort_headings( $headings, $order ) {
	$ranks  = array_flip( array_filter( $order, 'is_string' ) );
	$ranked = array();
	foreach ( $headings as $index => $heading ) {
		if ( isset( $ranks[ $heading['key'] ] ) && ! in_array( $heading['key'], $ranked, true ) ) {
			$ranked[ $index ] = $heading['key'];
		}
	}
	uasort(
		$ranked,
		function ( $a, $b ) use ( $ranks ) {
			return $ranks[ $a ] <=> $ranks[ $b ];
		}
	);
	$list = array_keys( $ranked );
	foreach ( array_keys( $headings ) as $index ) {
		if ( ! isset( $ranked[ $index ] ) ) {
			// After the heading it follows in the article.
			$place = 0 === $index ? 0 : array_search( $index - 1, $list, true ) + 1;
			array_splice( $list, $place, 0, array( $index ) );
		}
	}
	return array_map(
		function ( $index ) use ( $headings ) {
			return $headings[ $index ];
		},
		$list
	);
}

/**
 * Entries of the list: renderTOCList() in blocks/toc/frontend.js
 *
 * @param array  $entries         Entries.
 * @param bool   $is_hierarchical Whether to indent relative to the entries above.
 * @param string $indent          Indentation of one level.
 * @return string
 */
function dobra_blocks_render_toc_entries( $entries, $is_hierarchical, $indent ) {
	$html    = '';
	$parents = array();
	foreach ( $entries as $entry ) {
		$depth = $entry['level'] - 1;
		if ( $is_hierarchical ) {
			while ( $parents && end( $parents ) >= $entry['level'] ) {
				array_pop( $parents );
			}
			$parents[] = $entry['level'];
			$depth     = count( $parents ) - 1;
		}
		$url   = $entry['url'] ?? '';
		$html .= sprintf(
			'<li class="toc-item toc-h%1$d"%2$s><a class="toc-link" href="%5$s#%3$s"%6$s>%4$s</a></li>',
			$entry['level'],
			$depth > 0 ? ' style="padding-left:' . esc_attr( "calc({$depth} * " . dobra_blocks_css_safe( $indent ) . ')' ) . '"' : '',
			esc_attr( $entry['id'] ),
			htmlspecialchars( $entry['text'], ENT_QUOTES, 'UTF-8' ), // esc_html() would leave "&amp;amp;" in a title as it is.
			esc_url( $url ),
			// Only for the headings of this page: the page script follows them.
			'' === $url ? ' data-heading-id="' . esc_attr( $entry['id'] ) . '"' : ''
		);
	}
	return $html;
}
