<?php
/**
 * Automatic ids that appear once in the page
 *
 * A synced pattern is one block, with one id, that can be in a page many times. Two elements
 * with the same id mix up screen readers and links, so each repetition gets ids of its own
 * when the page is shown. The first one keeps its id, and the links to it.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Rename the repeated ids of the accordions, tabs and tables of contents of an article
 *
 * @param string $content HTML of the article.
 * @return string
 */
function dobra_blocks_make_ids_unique( $content ) {
	// Which article of the page has each id: a list of whole articles can repeat a pattern too.
	static $owners = array();

	if ( ! preg_match_all( '/\sdata-(accordion|tab|toc)-id="([^"]+)"/', $content, $blocks, PREG_SET_ORDER ) ) {
		return $content;
	}
	$article = (int) get_the_ID();
	$places  = array(
		'accordion' => array( '%s', '%s-header', '%s-content' ),
		'tab'       => array( '%s', 'tab-%s', 'panel-%s' ),
		'toc'       => array( '%s', 'toc-toggle-%s', 'toc-content-%s' ),
	);
	$names   = array();
	$count   = array();
	foreach ( $blocks as list( , $type, $id ) ) {
		$key            = "{$type} {$id}";
		$owners[ $key ] = $owners[ $key ] ?? $article;
		$count[ $key ]  = ( $count[ $key ] ?? 0 ) + 1;
		if ( $count[ $key ] > 1 || $owners[ $key ] !== $article ) {
			foreach ( $places[ $type ] as $place ) {
				$names[ sprintf( $place, $id ) ] = array( $place, $id, $owners[ $key ] === $article ? '' : "-{$article}" );
			}
		}
	}
	if ( ! $names ) {
		return $content;
	}

	// Each attribute appears once in each block: its second time is in the second one.
	$seen = array();
	return (string) preg_replace_callback(
		'/(\s(?:id|aria-controls|aria-labelledby|data-(?:accordion|tab|toc)-id)=")([^"]+)"/',
		function ( $found ) use ( $names, &$seen ) {
			if ( ! isset( $names[ $found[2] ] ) ) {
				return $found[0];
			}
			list( $place, $id, $suffix ) = $names[ $found[2] ];
			$seen[ $found[0] ]           = ( $seen[ $found[0] ] ?? 0 ) + 1;
			$number                      = $seen[ $found[0] ] > 1 ? "-{$seen[ $found[0] ]}" : '';
			return $found[1] . sprintf( $place, $id . $suffix . $number ) . '"';
		},
		$content
	);
}
// After the table of contents, which finds accordions and tabs by the ids of the editor.
add_filter( 'the_content', 'dobra_blocks_make_ids_unique', 110 );
