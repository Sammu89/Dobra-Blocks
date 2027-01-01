<?php
/**
 * Our own accordions and tabs, from articles made before WordPress 7.1, turned into the ones
 * of WordPress with the same text, theme, options and links
 *
 * Nothing is converted by itself: the person asks for it, one block or many articles at a
 * time. An accordion or tabs that would lose something stays as it was, and keeps working.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A block, in the form parse_blocks() gives
 *
 * @param string $name  Block name.
 * @param array  $attrs Attributes; the empty ones are left out.
 * @param array  $inner Blocks inside.
 * @param string $open  HTML before them.
 * @param string $close HTML after them.
 * @return array
 */
function dobra_blocks_make_block( $name, $attrs, $inner, $open, $close ) {
	$content = array( $open );
	foreach ( array_keys( $inner ) as $index ) {
		if ( $index > 0 ) {
			$content[] = "\n\n";
		}
		$content[] = null;
	}
	$content[] = $close;
	// WordPress reads the name from the attribute too: without it, its tabs do not find their panels.
	$html            = new WP_HTML_Tag_Processor( $open );
	$attrs['anchor'] = $html->next_tag() ? $html->get_attribute( 'id' ) : null;
	return array(
		'blockName'    => $name,
		'attrs'        => array_filter(
			$attrs,
			function ( $value ) {
				return null !== $value && '' !== $value && false !== $value && array() !== $value;
			}
		),
		'innerBlocks'  => $inner,
		'innerHTML'    => $open . $close,
		'innerContent' => $content,
	);
}

/**
 * Options one of our blocks has, for the native block
 *
 * @param string $block_type accordion, accordion-group or tabs.
 * @param array  $attrs      Attributes of our block.
 * @return array
 */
function dobra_blocks_convert_options( $block_type, $attrs ) {
	$custom  = is_array( $attrs['customizations'] ?? null ) ? $attrs['customizations'] : array();
	$options = array();
	// Without a theme, an older block can have its changes only as attributes.
	$has_own = ! empty( $attrs['currentTheme'] ) || $custom;
	foreach ( dobra_blocks_native_list( 'defaults', $block_type ) as $name => $option ) {
		if ( $option['themed'] && $has_own ) {
			$value = $custom[ $name ] ?? null;
		} else {
			$value = $attrs[ $name ] ?? null;
			$value = $value === $option['default'] ? null : $value;
		}
		if ( null !== $value ) {
			$options[ $name ] = $value;
		}
	}
	// These are in the title, or in the block of WordPress.
	unset( $options['badge'], $options['subtitle'] );
	return $options;
}

/**
 * Attributes of the root of a native block
 *
 * A theme that was deleted leaves our blocks with the default look, which has a name here:
 * without one, a native block looks as WordPress draws it.
 *
 * @param string $block_type accordion or tabs.
 * @param array  $attrs      Attributes of our block.
 * @param array  $options    Its options.
 * @return array
 */
function dobra_blocks_convert_look( $block_type, $attrs, $options ) {
	$theme = $attrs['currentTheme'] ?? '';
	return array(
		'className'    => $attrs['className'] ?? '',
		'dobraTheme'   => dobra_blocks_find_theme( $block_type, $theme ) ? $theme : 'dobra:default',
		'dobraOptions' => $options,
	);
}

/**
 * Text of an attribute, or of an element of the saved HTML
 *
 * @param array  $block      Parsed block.
 * @param string $name       Attribute.
 * @param string $class_name Class of the element.
 * @return string HTML
 */
function dobra_blocks_read_title( $block, $name, $class_name ) {
	if ( isset( $block['attrs'][ $name ] ) ) {
		return $block['attrs'][ $name ];
	}
	$found = dobra_blocks_find_element( $block['innerHTML'], $class_name );
	return $found ? substr( $block['innerHTML'], $found['inner_start'], $found['inner_end'] - $found['inner_start'] ) : '';
}

/**
 * The name links use for an accordion: the one the person chose, or the automatic one
 *
 * @param array $block Parsed dobra-blocks/accordion.
 * @return string
 */
function dobra_blocks_read_accordion_name( $block ) {
	$html = new WP_HTML_Tag_Processor( $block['innerHTML'] );
	$id   = $html->next_tag( array( 'class_name' => 'dobra-accordion' ) ) ? $html->get_attribute( 'id' ) : null;
	return is_string( $id ) && '' !== $id ? $id : (string) ( $block['attrs']['accordionId'] ?? '' );
}

/**
 * Class attribute of an element
 *
 * @param string[] $names Class names; the empty ones are left out.
 * @return string
 */
function dobra_blocks_make_class( $names ) {
	return ' class="' . esc_attr( implode( ' ', array_filter( $names ) ) ) . '"';
}

/**
 * What makes two accordions look the same
 *
 * @param array $block Parsed dobra-blocks/accordion.
 * @return string
 */
function dobra_blocks_get_accordion_look( $block ) {
	return wp_json_encode(
		array( $block['attrs']['currentTheme'] ?? '', dobra_blocks_convert_options( 'accordion', $block['attrs'] ) )
	);
}

/**
 * What one accordion of a group has different from another with the same theme
 *
 * @param array $block Parsed dobra-blocks/accordion.
 * @param array $base  The one the others are compared with.
 * @return array Options
 */
function dobra_blocks_convert_differences( $block, $base ) {
	$own   = dobra_blocks_convert_options( 'accordion', $block['attrs'] );
	$other = dobra_blocks_convert_options( 'accordion', $base['attrs'] );
	$theme = dobra_blocks_find_theme( 'accordion', $block['attrs']['currentTheme'] ?? '' )['values'] ?? array();
	// The level of the titles is the same in the whole accordion.
	unset( $own['headingLevel'], $other['headingLevel'] );
	$result = array();
	foreach ( $own + $other as $name => $value ) {
		$clean = $theme[ $name ] ?? dobra_blocks_native_list( 'defaults', 'accordion' )[ $name ]['default'];
		$value = $own[ $name ] ?? $clean;
		if ( ( $other[ $name ] ?? $clean ) !== $value ) {
			$result[ $name ] = $value;
		}
	}
	return $result;
}

/**
 * Several of our accordions as one of WordPress
 *
 * @param array[] $accordions Parsed dobra-blocks/accordion, all with the same theme.
 * @param array   $group      Attributes of the group they were in.
 * @return array Parsed block.
 */
function dobra_blocks_convert_accordions( $accordions, $group = array() ) {
	// The look most of them have is the one of the whole; the others keep their differences.
	$looks   = array_map( 'dobra_blocks_get_accordion_look', $accordions );
	$counts  = array_count_values( $looks );
	$base    = $accordions[ array_search( array_search( max( $counts ), $counts, true ), $looks, true ) ];
	$options = dobra_blocks_convert_options( 'accordion', $base['attrs'] );
	$level   = (int) substr( $options['headingLevel'] ?? 'none', 1 );
	unset( $options['headingLevel'] );
	if ( ! $level ) {
		$options['headingLevel'] = 'none';
		$level                   = 3;
	}
	$items = array();
	foreach ( $accordions as $block ) {
		$attrs   = $block['attrs'];
		$is_open = ! empty( $attrs['initiallyOpen'] );
		$title   = dobra_blocks_read_title( $block, 'title', 'accordion-title-text' );
		$name    = dobra_blocks_read_accordion_name( $block );
		$id      = '' === $name ? '' : ' id="' . esc_attr( $name ) . '"';
		$items[] = dobra_blocks_make_block(
			'core/accordion-item',
			array(
				'openByDefault' => $is_open,
				'className'     => $attrs['className'] ?? '',
				'dobraOptions'  => dobra_blocks_convert_differences( $block, $base ),
			),
			array(
				dobra_blocks_make_block(
					'core/accordion-heading',
					array(
						'level'         => 3 === $level ? null : $level,
						'dobraSubtitle' => $attrs['subtitle'] ?? '',
						'dobraBadge'    => $attrs['badge'] ?? '',
					),
					array(),
					"<h{$level}{$id} class=\"wp-block-accordion-heading has-icon has-icon-right\"><button type=\"button\" class=\"wp-block-accordion-heading__toggle\"><span class=\"wp-block-accordion-heading__toggle-title\">{$title}</span><span class=\"wp-block-accordion-heading__toggle-icon\" aria-hidden=\"true\">+</span></button></h{$level}>",
					''
				),
				dobra_blocks_make_block( 'core/accordion-panel', array(), dobra_blocks_convert_inside( $block ), '<div role="region" class="wp-block-accordion-panel">', '</div>' ),
			),
			'<div' . dobra_blocks_make_class( array( 'wp-block-accordion-item', $is_open ? 'is-open' : '', $attrs['className'] ?? '' ) ) . '>',
			'</div>'
		);
	}
	$look              = dobra_blocks_convert_look( 'accordion', $base['attrs'], $options + dobra_blocks_convert_options( 'accordion-group', $group ) );
	$look['className'] = $group['className'] ?? '';
	$id                = empty( $group['anchor'] ) ? '' : ' id="' . esc_attr( $group['anchor'] ) . '"';
	return dobra_blocks_make_block(
		'core/accordion',
		$look + array(
			'autoclose'    => ! empty( $group['oneAtATime'] ),
			'headingLevel' => 3 === $level ? null : $level,
		),
		$items,
		"<div role=\"group\"{$id}" . dobra_blocks_make_class( array( 'wp-block-accordion', $look['className'] ) ) . '>',
		'</div>'
	);
}

/**
 * A group of our accordions as one of WordPress
 *
 * @param array $block Parsed dobra-blocks/accordion-group.
 * @return array|null Null when its accordions have several themes or heading levels: WordPress has one for all.
 */
function dobra_blocks_convert_group( $block ) {
	$list = $block['innerBlocks'];
	$kind = function ( $accordion ) {
		return wp_json_encode( array( $accordion['attrs']['currentTheme'] ?? '', $accordion['attrs']['headingLevel'] ?? 'none' ) );
	};
	if ( ! $list || count( array_unique( array_map( $kind, $list ) ) ) > 1 ) {
		return null;
	}
	$html = new WP_HTML_Tag_Processor( $block['innerHTML'] );
	$id   = $html->next_tag() ? $html->get_attribute( 'id' ) : null;
	return dobra_blocks_convert_accordions( $list, array( 'anchor' => $id ) + $block['attrs'] );
}

/**
 * Our tabs as the ones of WordPress
 *
 * @param array $block Parsed dobra-blocks/tabs.
 * @return array|null Null without any tab.
 */
function dobra_blocks_convert_tabs( $block ) {
	$buttons = '';
	$panels  = array();
	foreach ( $block['innerBlocks'] as $tab ) {
		$attrs    = $tab['attrs'];
		$title    = $attrs['title'] ?? '';
		$name     = ( $attrs['linkName'] ?? '' ) !== '' ? $attrs['linkName'] : $attrs['tabId'] ?? '';
		$id       = '' === $name ? '' : ' id="' . esc_attr( $name ) . '"';
		$buttons .= "<button type=\"button\" role=\"tab\">{$title}</button>";
		$panels[] = dobra_blocks_make_block(
			'core/tab-panel',
			array(
				'label'         => $title,
				'className'     => $attrs['className'] ?? '',
				'dobraSubtitle' => $attrs['subtitle'] ?? '',
				'dobraBadge'    => $attrs['badge'] ?? '',
				'dobraIcon'     => $attrs['icon'] ?? null,
				'dobraHidden'   => ! empty( $attrs['isDisabled'] ),
			),
			dobra_blocks_convert_inside( $tab ),
			"<section role=\"tabpanel\" tabindex=\"0\"{$id}" . dobra_blocks_make_class( array( 'wp-block-tab-panel', $attrs['className'] ?? '' ) ) . '>',
			'</section>'
		);
	}
	if ( ! $panels ) {
		return null;
	}
	$look  = dobra_blocks_convert_look( 'tabs', $block['attrs'], dobra_blocks_convert_options( 'tabs', $block['attrs'] ) );
	$align = $block['attrs']['tabsHorizontalAlign'] ?? '';
	$align = in_array( $align, array( 'left', 'right' ), true ) ? $align : '';
	$html  = new WP_HTML_Tag_Processor( $block['innerHTML'] );
	$id    = $html->next_tag() ? $html->get_attribute( 'id' ) : null;
	$id    = is_string( $id ) && '' !== $id ? ' id="' . esc_attr( $id ) . '"' : '';
	return dobra_blocks_make_block(
		'core/tabs',
		$look + array( 'align' => $align ),
		array(
			dobra_blocks_make_block( 'core/tab-list', array(), array(), "<div role=\"tablist\" class=\"wp-block-tab-list\">{$buttons}</div>", '' ),
			dobra_blocks_make_block( 'core/tab-panels', array(), $panels, '<div class="wp-block-tab-panels">', '</div>' ),
		),
		"<div{$id}" . dobra_blocks_make_class( array( 'wp-block-tabs', $align ? "align{$align}" : '', $look['className'] ) ) . '>',
		'</div>'
	);
}

/**
 * Convert a list of blocks and the HTML between them
 *
 * Accordions one after the other with the same look become items of one accordion.
 *
 * @param array $chunks Text, and parsed blocks.
 * @return array The same, converted.
 */
function dobra_blocks_convert_chunks( $chunks ) {
	$result = array();
	$run    = array();
	$space  = '';
	$finish = function () use ( &$result, &$run, &$space ) {
		if ( $run ) {
			$result[] = dobra_blocks_convert_accordions( $run );
			$run      = array();
		}
		if ( '' !== $space ) {
			$result[] = $space;
			$space    = '';
		}
	};
	foreach ( $chunks as $chunk ) {
		if ( is_string( $chunk ) ) {
			if ( trim( $chunk ) === '' ) {
				$space .= $chunk;
			} else {
				$finish();
				$result[] = $chunk;
			}
			continue;
		}
		if ( 'dobra-blocks/accordion' === $chunk['blockName'] ) {
			if ( $run && dobra_blocks_get_accordion_look( $run[0] ) === dobra_blocks_get_accordion_look( $chunk ) ) {
				$space = '';
			} else {
				$finish();
			}
			$run[] = $chunk;
			continue;
		}
		$finish();
		$converted = null;
		if ( 'dobra-blocks/accordion-group' === $chunk['blockName'] ) {
			$converted = dobra_blocks_convert_group( $chunk );
		} elseif ( 'dobra-blocks/tabs' === $chunk['blockName'] ) {
			$converted = dobra_blocks_convert_tabs( $chunk );
		}
		$result[] = $converted ?? dobra_blocks_convert_parent( $chunk );
	}
	$finish();
	return $result;
}

/**
 * Convert what is inside a block that stays
 *
 * @param array $block Parsed block.
 * @return array
 */
function dobra_blocks_convert_parent( $block ) {
	if ( ! $block['innerBlocks'] || strpos( serialize_block( $block ), '<!-- wp:dobra-blocks/' ) === false ) {
		return $block;
	}
	if ( 'dobra-blocks/accordion-group' === $block['blockName'] ) {
		// The accordions of a group stay with it; what they have inside does not.
		$block['innerBlocks'] = array_map( 'dobra_blocks_convert_parent', $block['innerBlocks'] );
		return $block;
	}
	$inner  = $block['innerBlocks'];
	$chunks = array_map(
		function ( $chunk ) use ( &$inner ) {
			return $chunk ?? array_shift( $inner );
		},
		$block['innerContent']
	);

	$block['innerContent'] = array();
	$block['innerBlocks']  = array();
	foreach ( dobra_blocks_convert_chunks( $chunks ) as $chunk ) {
		if ( is_array( $chunk ) ) {
			$block['innerBlocks'][] = $chunk;
		}
		$block['innerContent'][] = is_array( $chunk ) ? null : $chunk;
	}
	return $block;
}

/**
 * Blocks inside a panel, converted
 *
 * @param array $block Parsed accordion or tab.
 * @return array[]
 */
function dobra_blocks_convert_inside( $block ) {
	return array_values( array_filter( dobra_blocks_convert_chunks( $block['innerBlocks'] ), 'is_array' ) );
}

/**
 * Convert the content of an article
 *
 * @param string $content Content.
 * @return array{content: string, left: int} Content, and how many of our blocks stayed.
 */
function dobra_blocks_convert_content( $content ) {
	$chunks = array_map(
		function ( $block ) {
			return null === $block['blockName'] ? $block['innerHTML'] : $block;
		},
		parse_blocks( $content )
	);
	$result = '';
	foreach ( dobra_blocks_convert_chunks( $chunks ) as $chunk ) {
		$result .= is_array( $chunk ) ? serialize_block( $chunk ) : $chunk;
	}
	return array(
		'content' => $result,
		'left'    => preg_match_all( '/<!-- wp:dobra-blocks\/(accordion|tabs) /', $result ),
	);
}

/**
 * REST route the editor converts with. It changes nothing by itself.
 */
function dobra_blocks_register_convert_route() {
	register_rest_route(
		'dobra-blocks/v1',
		'/convert',
		array(
			'methods'             => 'POST',
			'callback'            => function ( $request ) {
				return rest_ensure_response( dobra_blocks_convert_content( $request['content'] ) );
			},
			'permission_callback' => function () {
				return current_user_can( 'edit_posts' );
			},
			'args'                => array(
				'content' => array(
					'type'     => 'string',
					'required' => true,
				),
			),
		)
	);
}
add_action( 'rest_api_init', 'dobra_blocks_register_convert_route' );
