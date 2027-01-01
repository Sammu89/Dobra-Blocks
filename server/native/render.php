<?php
/**
 * WordPress's own Accordion and Tabs on the page, with what the plugin adds
 *
 * The native HTML gets the classes, data attributes and extras of our blocks, so the same
 * styles and page scripts serve both editions. The directives of the script of WordPress are
 * taken out of the parts of an enhanced block, before WordPress reads them: two scripts on
 * the same button would undo each other. The blocks inside its panels keep theirs.
 *
 * A block without anything of the plugin is not touched.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Leave out the tabs visitors should not see, before WordPress numbers them
 *
 * @param array $block Parsed block.
 * @return array
 */
function dobra_blocks_drop_hidden_tabs( $block ) {
	if ( ( $block['blockName'] ?? '' ) !== 'core/tabs' ) {
		return $block;
	}
	$hidden = array();
	foreach ( dobra_blocks_find_child( $block, 'core/tab-panels' )['innerBlocks'] ?? array() as $index => $tab ) {
		if ( ! empty( $tab['attrs']['dobraHidden'] ) ) {
			$hidden[] = $index;
		}
	}
	if ( ! $hidden ) {
		return $block;
	}

	foreach ( $block['innerBlocks'] as &$part ) {
		if ( 'core/tab-panels' === $part['blockName'] ) {
			$part['innerBlocks']  = array_values( array_diff_key( $part['innerBlocks'], array_flip( $hidden ) ) );
			$index                = -1;
			$part['innerContent'] = array_values(
				array_filter(
					$part['innerContent'],
					function ( $chunk ) use ( &$index, $hidden ) {
						return null !== $chunk || ! in_array( ++$index, $hidden, true );
					}
				)
			);
		} elseif ( 'core/tab-list' === $part['blockName'] ) {
			$index                = -1;
			$part['innerHTML']    = preg_replace_callback(
				'/<button\b.*?<\/button>/s',
				function ( $found ) use ( &$index, $hidden ) {
					return in_array( ++$index, $hidden, true ) ? '' : $found[0];
				},
				$part['innerHTML']
			);
			$part['innerContent'] = array( $part['innerHTML'] );
		}
	}
	unset( $part );

	$active                           = $block['attrs']['activeTabIndex'] ?? 0;
	$earlier                          = array_filter(
		$hidden,
		function ( $index ) use ( $active ) {
			return $index < $active;
		}
	);
	$block['attrs']['activeTabIndex'] = in_array( $active, $hidden, true ) ? 0 : $active - count( $earlier );
	return $block;
}
add_filter( 'render_block_data', 'dobra_blocks_drop_hidden_tabs' );

/**
 * Tell the blocks inside how to look
 *
 * @param array $context Context.
 * @param array $block   Parsed block.
 * @return array
 */
function dobra_blocks_provide_look( $context, $block ) {
	if ( isset( DOBRA_BLOCKS_NATIVE[ $block['blockName'] ?? '' ] ) ) {
		$context['dobra-blocks/look'] = null;
		if ( dobra_blocks_is_enhanced( $block ) ) {
			$context['dobra-blocks/look'] = dobra_blocks_get_look( $block ) + array(
				'active' => $block['attrs']['activeTabIndex'] ?? 0,
			);
		}
	}
	return $context;
}
add_filter( 'render_block_context', 'dobra_blocks_provide_look', 10, 2 );

/* ---------- Shared ---------- */

/**
 * Take the directives of WordPress out of the current tag
 *
 * @param WP_HTML_Tag_Processor $html At a tag.
 */
function dobra_blocks_remove_directives( $html ) {
	foreach ( $html->get_attribute_names_with_prefix( 'data-wp-' ) ?? array() as $name ) {
		$html->remove_attribute( $name );
	}
}

/**
 * Take colours and other styles that now come from variables out of the current tag
 *
 * @param WP_HTML_Tag_Processor $html       At a tag.
 * @param string[]              $properties Starts of the CSS properties.
 */
function dobra_blocks_remove_native_style( $html, $properties ) {
	$classes = preg_split( '/\s+/', (string) $html->get_attribute( 'class' ), -1, PREG_SPLIT_NO_EMPTY );
	foreach ( $classes as $name ) {
		if ( preg_match( '/^has-(background|border-color|.+-(color|background|background-color|gradient-background|border-color|font-size|font-family))$/', $name ) ) {
			$html->remove_class( $name );
		}
	}
	$style = $html->get_attribute( 'style' );
	if ( ! is_string( $style ) ) {
		return;
	}
	$pattern = '/^\s*(?:' . implode( '|', $properties ) . ')/';
	$kept    = array_filter(
		// Not at the semicolons of an address.
		preg_split( '/;(?![^(]*\))/', $style ),
		function ( $declaration ) use ( $pattern ) {
			return trim( $declaration ) !== '' && ! preg_match( $pattern, $declaration );
		}
	);
	if ( $kept ) {
		$html->set_attribute( 'style', implode( ';', $kept ) );
	} else {
		$html->remove_attribute( 'style' );
	}
}

/**
 * CSS variables of the changes made in a block
 *
 * @param string $block_type Block type.
 * @param array  $custom     Values by option.
 * @return string Declarations
 */
function dobra_blocks_get_custom_style( $block_type, $custom ) {
	$vars = array();
	foreach ( $custom as $name => $value ) {
		$vars += dobra_blocks_get_css_variables( $block_type, $name, $value );
	}
	$width = $custom[ 'tabs' === $block_type ? 'tabsWidth' : 'accordionWidth' ] ?? null;
	$vars += dobra_blocks_get_width_variables( "--{$block_type}-width", $width ) + dobra_blocks_get_width_ratio( $width );
	$css   = '';
	foreach ( $vars as $name => $value ) {
		$css .= "{$name}:{$value};";
	}
	return $css;
}

/**
 * A width on each screen
 *
 * @param string $name  CSS variable.
 * @param mixed  $width "60%", or an array with the values per screen.
 * @return array CSS variables
 */
function dobra_blocks_get_width_variables( $name, $width ) {
	$vars = array();
	foreach ( array(
		'value'  => '',
		'tablet' => '-tablet',
		'mobile' => '-mobile',
	) as $screen => $suffix ) {
		$value = is_array( $width ) ? $width[ $screen ] ?? null : ( 'value' === $screen ? $width : null );
		if ( is_array( $value ) ) {
			$value = ( $value['value'] ?? '' ) . ( $value['unit'] ?? '' );
		}
		if ( is_scalar( $value ) && '' !== (string) $value ) {
			$vars[ $name . $suffix ] = dobra_blocks_css_safe( (string) $value );
		}
	}
	return $vars;
}

/**
 * A width in % as a plain ratio: shared/utils/width-ratio.js
 *
 * @param mixed $width "60%", or an array with the values per screen.
 * @return array CSS variables
 */
function dobra_blocks_get_width_ratio( $width ) {
	$read   = function ( $value ) {
		$value = is_array( $value ) ? ( $value['value'] ?? '' ) . ( $value['unit'] ?? '' ) : $value;
		return preg_match( '/^([\d.]+)%$/', trim( (string) $value ), $found ) ? $found[1] / 100 : null;
	};
	$base   = $read( $width );
	$tablet = isset( $width['tablet'] ) && is_array( $width ) ? $read( $width['tablet'] ) : $base;
	$mobile = isset( $width['mobile'] ) && is_array( $width ) ? $read( $width['mobile'] ) : $tablet;
	$all    = array( $base, $tablet, $mobile );
	if ( in_array( null, $all, true ) || array_unique( $all ) === array( 1 ) ) {
		return array();
	}
	return array(
		'--dobra-width-ratio'        => $base,
		'--dobra-width-ratio-tablet' => $tablet,
		'--dobra-width-ratio-mobile' => $mobile,
	);
}

/**
 * Data attributes of the behaviours, for the page scripts
 *
 * @param WP_HTML_Tag_Processor $html       At the root of the block.
 * @param string                $block_type Block type.
 * @param array                 $values     Values by option.
 */
function dobra_blocks_set_behaviors( $html, $block_type, $values ) {
	foreach ( dobra_blocks_native_list( 'behaviors', $block_type ) as $name => $option ) {
		$value = $values[ $name ] ?? $option['default'];
		if ( is_scalar( $value ) ) {
			$html->set_attribute( $option['data'], is_bool( $value ) ? ( $value ? 'true' : 'false' ) : (string) $value );
		}
	}
}

/**
 * Class of an alignment
 *
 * @param mixed $align left, center or right.
 * @return string
 */
function dobra_blocks_get_align_class( $align ) {
	return 'dobra-align-' . ( in_array( $align, array( 'left', 'right' ), true ) ? $align : 'center' );
}

/**
 * Subtitle and badge next to a title
 *
 * @param string $prefix Class prefix: accordion or tab.
 * @param array  $attrs  Attributes of the title.
 * @return array{badge: string, subtitle: string} HTML; empty when nobody wrote it.
 */
function dobra_blocks_get_title_extras( $prefix, $attrs ) {
	$extras = array();
	foreach ( array( 'badge', 'subtitle' ) as $kind ) {
		$text = trim( (string) ( $attrs[ 'dobra' . ucfirst( $kind ) ] ?? '' ) );
		// The space separates the texts for screen readers. Entities stay as they were saved.
		$extras[ $kind ] = '' === $text ? '' : " <span class=\"{$prefix}-{$kind}\">" . esc_html( html_entity_decode( $text, ENT_QUOTES, 'UTF-8' ) ) . '</span>';
	}
	return $extras;
}

/* ---------- Accordion ---------- */

/**
 * One item of an accordion
 *
 * @param string   $content  HTML of the item, with its panel already drawn.
 * @param array    $block    Parsed block.
 * @param WP_Block $instance Block.
 * @return string
 */
function dobra_blocks_enhance_accordion_item( $content, $block, $instance ) {
	$look    = $instance->context['dobra-blocks/look'] ?? null;
	$heading = dobra_blocks_find_child( $block, 'core/accordion-heading' );
	if ( ! $look || ! $heading ) {
		return $content;
	}
	$options = is_array( $block['attrs']['dobraOptions'] ?? null ) ? $block['attrs']['dobraOptions'] : array();
	$values  = $options + $look['values'];
	$own     = dobra_blocks_read_native_options( 'accordion', 'core/accordion-heading', $heading['attrs'], $values );
	$custom  = $own + $options + $look['custom'];
	$is_open = ! empty( $block['attrs']['openByDefault'] );
	foreach ( array( 'text', 'background' ) as $part ) {
		// A colour chosen for one title is also its colour under the mouse.
		if ( isset( $own[ "title-color-{$part}" ] ) ) {
			$custom[ "title-color-{$part}-hover" ] = $own[ "title-color-{$part}" ];
		}
	}

	$html = new WP_HTML_Tag_Processor( $content );
	if ( ! $html->next_tag( array( 'class_name' => 'wp-block-accordion-item' ) ) ) {
		return $content;
	}
	dobra_blocks_remove_directives( $html );
	$html->add_class( 'dobra-accordion' );
	$html->add_class( 'dobra-accordion-theme-' . dobra_blocks_theme_slug( $look['theme'] ) );
	$html->add_class( dobra_blocks_get_align_class( $values['accordionHorizontalAlign'] ?? 'center' ) );
	if ( $is_open ) {
		$html->add_class( 'is-open' );
	} else {
		$html->remove_class( 'is-open' );
	}
	$html->set_attribute( 'data-dobra-device', 'global' );
	dobra_blocks_set_behaviors( $html, 'accordion', $values );
	$style = dobra_blocks_get_custom_style( 'accordion', $custom );
	if ( '' !== $style ) {
		$html->set_attribute( 'style', $style . $html->get_attribute( 'style' ) );
	}

	if ( $html->next_tag( array( 'class_name' => 'wp-block-accordion-heading' ) ) ) {
		$html->add_class( 'accordion-title-wrapper' );
		$html->add_class( 'accordion-heading' );
		if ( $own ) {
			dobra_blocks_remove_native_style( $html, array( 'color', 'background', 'font-', 'line-height', 'letter-spacing', 'text-' ) );
		}
	}
	if ( $html->next_tag( array( 'class_name' => 'wp-block-accordion-heading__toggle' ) ) ) {
		dobra_blocks_remove_directives( $html );
		$html->add_class( 'accordion-title' );
		$html->set_attribute( 'aria-expanded', $is_open ? 'true' : 'false' );
	}
	if ( $html->next_tag( array( 'class_name' => 'wp-block-accordion-heading__toggle-title' ) ) ) {
		$html->add_class( 'accordion-title-text' );
		$html->remove_attribute( 'style' );
	}
	if ( $html->next_tag( array( 'class_name' => 'wp-block-accordion-panel' ) ) ) {
		dobra_blocks_remove_directives( $html );
		$html->add_class( 'accordion-content' );
		$html->add_class( 'accordion-content-inner' );
		if ( ! $is_open ) {
			$html->set_attribute( 'hidden', 'until-found' );
		}
	}
	$content = $html->get_updated_html();

	$content = dobra_blocks_add_title_extras( $content, $heading['attrs'] );
	$markup  = dobra_blocks_get_markup_values( 'accordion', $values );
	$content = dobra_blocks_theme_title_markup( 'accordion', $markup['values']['titleAlignment'], $markup['icon'], true, $content );
	if ( ( $values['headingLevel'] ?? '' ) === 'none' ) {
		$content = dobra_blocks_unheading( $content );
	}
	dobra_blocks_enqueue_look( 'accordion', $look['theme'], $content );
	return dobra_blocks_prepare_backdrop( 'accordion', $values, $content );
}
add_filter( 'render_block_core/accordion-item', 'dobra_blocks_enhance_accordion_item', 10, 3 );

/**
 * Put the title with its subtitle and badge in one element: shared/utils/title-content.js
 *
 * @param string $content HTML of the item.
 * @param array  $attrs   Attributes of the heading.
 * @return string
 */
function dobra_blocks_add_title_extras( $content, $attrs ) {
	$extras = dobra_blocks_get_title_extras( 'accordion', $attrs );
	$text   = dobra_blocks_find_element( $content, 'accordion-title-text' );
	if ( ! $text || implode( '', $extras ) === '' ) {
		return $content;
	}
	$title = substr( $content, $text['start'], $text['end'] - $text['start'] );
	return substr( $content, 0, $text['start'] )
		. "<span class=\"accordion-title-body\">{$title}{$extras['badge']}{$extras['subtitle']}</span>"
		. substr( $content, $text['end'] );
}

/**
 * Titles that are not part of the structure of the article
 *
 * @param string $content HTML of the item.
 * @return string
 */
function dobra_blocks_unheading( $content ) {
	$heading = dobra_blocks_find_element( $content, 'wp-block-accordion-heading' );
	if ( ! $heading ) {
		return $content;
	}
	$open  = preg_replace( '/^<h[1-6]/i', '<div', $heading['open'] );
	$inner = substr( $content, $heading['inner_start'], $heading['inner_end'] - $heading['inner_start'] );
	return substr( $content, 0, $heading['start'] ) . $open . $inner . '</div>' . substr( $content, $heading['end'] );
}

/**
 * The accordion: numbers, search box and "Open all"
 *
 * @param string $content HTML of the accordion.
 * @param array  $block   Parsed block.
 * @return string
 */
function dobra_blocks_enhance_accordion( $content, $block ) {
	$html = new WP_HTML_Tag_Processor( $content );
	if ( ! dobra_blocks_is_enhanced( $block ) || ! $html->next_tag( array( 'class_name' => 'wp-block-accordion' ) ) ) {
		return $content;
	}
	$options               = dobra_blocks_get_look( $block )['values'] + array(
		'showSearch'     => false,
		'showToggleAll'  => false,
		'toggleAllStyle' => 'link',
		'toggleAllAlign' => 'right',
	);
	$options['oneAtATime'] = ! empty( $block['attrs']['autoclose'] );
	dobra_blocks_remove_directives( $html );
	$html->add_class( 'dobra-accordion-group' );
	dobra_blocks_set_behaviors( $html, 'accordion-group', $options );
	return dobra_blocks_render_accordion_group( $options, $html->get_updated_html() );
}
add_filter( 'render_block_core/accordion', 'dobra_blocks_enhance_accordion', 10, 2 );

/* ---------- Tabs ---------- */

/**
 * Panel of one tab
 *
 * @param string   $content  HTML of the panel.
 * @param array    $block    Parsed block.
 * @param WP_Block $instance Block.
 * @return string
 */
function dobra_blocks_enhance_tab_panel( $content, $block, $instance ) {
	$look = $instance->context['dobra-blocks/look'] ?? null;
	$html = new WP_HTML_Tag_Processor( $content );
	if ( ! $look || ! $html->next_tag( array( 'class_name' => 'wp-block-tab-panel' ) ) ) {
		return $content;
	}
	dobra_blocks_remove_directives( $html );
	$index     = array_search( esc_attr( (string) $html->get_attribute( 'id' ) ), $instance->context['core/tabs-list'] ?? array(), true );
	$is_active = $index === $look['active'];
	$html->add_class( 'tab-panel' );
	$html->set_attribute( 'role', 'tabpanel' );
	$html->set_attribute( 'tabindex', $is_active ? '0' : '-1' );
	// Printed above the panel on paper.
	$html->set_attribute( 'data-tab-title', html_entity_decode( wp_strip_all_tags( $block['attrs']['label'] ?? '' ), ENT_QUOTES, 'UTF-8' ) );
	if ( $is_active ) {
		$html->add_class( 'active' );
	} else {
		$html->set_attribute( 'hidden', 'until-found' );
	}
	return $html->get_updated_html();
}
add_filter( 'render_block_core/tab-panel', 'dobra_blocks_enhance_tab_panel', 10, 3 );

/**
 * The tabs
 *
 * @param string $content HTML of the block.
 * @param array  $block   Parsed block.
 * @return string
 */
function dobra_blocks_enhance_tabs( $content, $block ) {
	if ( ! dobra_blocks_is_enhanced( $block ) ) {
		return $content;
	}
	$panels = dobra_blocks_find_child( $block, 'core/tab-panels' )['innerBlocks'] ?? array();
	$html   = new WP_HTML_Tag_Processor( $content );
	if ( ! $panels || ! $html->next_tag( array( 'class_name' => 'wp-block-tabs' ) ) ) {
		return $panels ? $content : '';
	}
	$look        = dobra_blocks_get_look( $block );
	$values      = $look['values'];
	$orientation = $values['orientation'] ?? 'horizontal';
	$active      = $block['attrs']['activeTabIndex'] ?? 0;

	dobra_blocks_remove_directives( $html );
	foreach ( array( 'alignleft', 'alignright', 'aligncenter' ) as $class_name ) {
		$html->remove_class( $class_name );
	}
	$html->add_class( 'dobra-tabs' );
	$html->add_class( 'dobra-tabs-theme-' . dobra_blocks_theme_slug( $look['theme'] ) );
	$html->add_class( dobra_blocks_get_align_class( $block['attrs']['align'] ?? 'center' ) );
	$html->set_attribute( 'data-dobra-device', 'global' );
	dobra_blocks_set_behaviors( $html, 'tabs', $values );
	$html->set_attribute( 'style', dobra_blocks_get_custom_style( 'tabs', $look['custom'] ) . $html->get_attribute( 'style' ) );

	if ( $html->next_tag( array( 'class_name' => 'wp-block-tab-list' ) ) ) {
		$html->add_class( 'tabs-list' );
		$html->set_attribute( 'aria-orientation', 'horizontal' === $orientation ? 'horizontal' : 'vertical' );
		$html->set_attribute( 'data-current-tab', (string) $active );
		foreach ( array_keys( $panels ) as $index ) {
			if ( ! $html->next_tag( 'button' ) ) {
				break;
			}
			dobra_blocks_remove_directives( $html );
			dobra_blocks_remove_native_style( $html, array( 'color', 'background', 'border', 'padding', 'box-shadow' ) );
			$html->add_class( 'tab-button' );
			if ( $index === $active ) {
				$html->add_class( 'active' );
			}
			$html->set_attribute( 'aria-selected', $index === $active ? 'true' : 'false' );
			$html->set_attribute( 'tabindex', $index === $active ? '0' : '-1' );
		}
	}
	if ( $html->next_tag( array( 'class_name' => 'wp-block-tab-panels' ) ) ) {
		$html->add_class( 'tabs-panels' );
		// Each panel draws them.
		dobra_blocks_remove_native_style( $html, array( 'color', 'background-color', 'border', 'box-shadow' ) );
	}
	$content = dobra_blocks_enhance_tab_list( $html->get_updated_html(), $panels, $values, 'horizontal' === $orientation );

	$markup  = dobra_blocks_get_markup_values( 'tabs', $values );
	$content = dobra_blocks_theme_tabs_markup( $markup['values'], $markup['icon'], true, $look['custom'], $content );
	dobra_blocks_enqueue_look( 'tabs', $look['theme'], $content );
	return dobra_blocks_prepare_backdrop( 'tabs', $values, $content );
}
add_filter( 'render_block_core/tabs', 'dobra_blocks_enhance_tabs', 10, 2 );

/**
 * Titles of the tabs: shared/utils/tab-buttons.js, and the arrows of a row that does not fit
 *
 * @param string $content       HTML of the block.
 * @param array  $panels        Parsed panels.
 * @param array  $values        Values by option.
 * @param bool   $is_horizontal Whether the titles are side by side.
 * @return string
 */
function dobra_blocks_enhance_tab_list( $content, $panels, $values, $is_horizontal ) {
	$list = dobra_blocks_find_element( $content, 'tabs-list' );
	if ( ! $list ) {
		return $content;
	}
	$level = $values['headingLevel'] ?? 'none';
	$tag   = in_array( $level, array( 'h1', 'h2', 'h3', 'h4', 'h5', 'h6' ), true ) ? $level : 'span';
	$html  = '';
	$inner = substr( $content, $list['inner_start'], $list['inner_end'] - $list['inner_start'] );
	$from  = 0;
	foreach ( $panels as $index => $panel ) {
		$button = dobra_blocks_find_element( $inner, 'tab-button', $from );
		if ( ! $button ) {
			break;
		}
		$from   = $button['end'];
		$attrs  = $panel['attrs'];
		$extras = dobra_blocks_get_title_extras( 'tab', $attrs );
		$title  = trim( substr( $inner, $button['inner_start'], $button['inner_end'] - $button['inner_start'] ) );
		/* translators: %d: Number of a tab without a title */
		$title = '<span class="tab-title tab-button-text">' . ( '' === $title ? esc_html( sprintf( __( 'Tab %d', 'dobra-blocks' ), $index + 1 ) ) : $title ) . '</span>' . $extras['badge'];
		if ( is_array( $attrs['dobraIcon'] ?? null ) && ! empty( $attrs['dobraIcon']['value'] ) ) {
			$title = '<span class="tab-own-icon-wrapper" aria-hidden="true">' . dobra_blocks_render_single_icon( $attrs['dobraIcon'], 'inactive', 'tab-own' ) . '</span>' . $title;
		}
		if ( '' !== $extras['subtitle'] ) {
			$title = "<span class=\"tab-body\">{$title}{$extras['subtitle']}</span>";
		}
		$class = 'span' === $tag ? '' : ' class="tab-heading"';
		$html .= "<{$tag}{$class}>{$button['open']}{$title}</button></{$tag}>";
	}

	$html = $list['open'] . $html . '</div>';
	if ( $is_horizontal ) {
		$arrow = '<button class="tabs-scroll-button wp-exclude-emoji scroll-%1$s" aria-label="%2$s" type="button">%3$s</button>';
		$html  = '<div class="tabs-list-wrapper">'
			. sprintf( $arrow, 'left', esc_attr__( 'Scroll left', 'dobra-blocks' ), '◀' )
			. $html
			. sprintf( $arrow, 'right', esc_attr__( 'Scroll right', 'dobra-blocks' ), '▶' )
			. '</div>';
	}
	return substr( $content, 0, $list['start'] ) . $html . substr( $content, $list['end'] );
}
