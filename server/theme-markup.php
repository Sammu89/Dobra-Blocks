<?php
/**
 * Theme options that are part of the HTML
 *
 * Most options reach saved posts through the theme's CSS class or through data attributes.
 * The ones here (icon, title alignment, optional borders, link colours per level, position)
 * change the HTML itself, which is stored in each post. This file redraws those parts when
 * the page is shown, so a changed theme reaches every post without saving it again.
 *
 * The HTML must match save.js: shared/utils/title-content.js, icon-renderer.js,
 * tab-buttons.js, tabs-borders.js and blocks/toc/save.js.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Redraw the parts of a saved block that its theme decides
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param array  $attributes Block attributes.
 * @param string $content    Saved HTML of the block.
 * @return string
 */
function dobra_blocks_apply_theme_markup( $block_type, $attributes, $content ) {
	$theme = dobra_blocks_get_block_theme( $block_type, $attributes );
	if ( ! $theme ) {
		return $content;
	}

	$customized = (array) ( $attributes['customizations'] ?? array() );
	$markup     = dobra_blocks_get_markup_values( $block_type, $customized + $theme['values'] );

	// Saved values are what the HTML was drawn with.
	$icon_changed = false;
	foreach ( dobra_blocks_get_markup_options( $block_type ) as $name => $option ) {
		if ( isset( $option['icon'] ) ) {
			$icon_changed = $icon_changed || ( $attributes[ $name ] ?? $option['default'] ) != $markup['icon'][ $option['icon'] ]; // phpcs:ignore Universal.Operators.StrictComparisons.LooseNotEqual -- key order does not matter.
		}
	}

	if ( 'tabs' === $block_type ) {
		return dobra_blocks_theme_tabs_markup( $markup['values'], $markup['icon'], $icon_changed, $customized, $content );
	}
	$content = dobra_blocks_theme_title_markup( $block_type, $markup['values']['titleAlignment'], $markup['icon'], $icon_changed, $content );
	return 'toc' === $block_type ? dobra_blocks_theme_toc_markup( $markup['values'], $markup['icon'], $content ) : $content;
}

/**
 * Options of a block type that are part of its HTML
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @return array Default and shared icon name, by option.
 */
function dobra_blocks_get_markup_options( $block_type ) {
	static $options = null;
	if ( null === $options ) {
		$options = require DOBRA_BLOCKS_PLUGIN_DIR . 'server/css-defaults/theme-markup-generated.php';
	}
	return $options[ $block_type ];
}

/**
 * Their values, the ones of the icon apart
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param array  $chosen     Values of the block and its theme.
 * @return array{values: array, icon: array}
 */
function dobra_blocks_get_markup_values( $block_type, $chosen ) {
	$markup = array(
		'values' => array(),
		'icon'   => array(),
	);
	foreach ( dobra_blocks_get_markup_options( $block_type ) as $name => $option ) {
		$value = array_key_exists( $name, $chosen ) ? $chosen[ $name ] : $option['default'];
		if ( isset( $option['icon'] ) ) {
			$markup['icon'][ $option['icon'] ] = $value;
		} else {
			$markup['values'][ $name ] = $value;
		}
	}
	return $markup;
}

/**
 * Title of an accordion or table of contents: alignment, icon and its position
 *
 * @param string $prefix       Class prefix: accordion or toc.
 * @param string $alignment    left, center or right.
 * @param array  $icon         Icon options by shared name.
 * @param bool   $icon_changed Whether the icon must be drawn again.
 * @param string $content      Block HTML.
 * @return string
 */
function dobra_blocks_theme_title_markup( $prefix, $alignment, $icon, $icon_changed, $content ) {
	$title = dobra_blocks_find_element( $content, "{$prefix}-title" );
	if ( ! $title ) {
		return $content;
	}
	$position  = $icon['iconPosition'] ? $icon['iconPosition'] : 'right';
	$is_button = 'button' === $title['tag'];
	$inner     = substr( $content, $title['inner_start'], $title['inner_end'] - $title['inner_start'] );

	$open = dobra_blocks_replace_class( $title['open'], 'title-align-', 'title-align-' . ( $alignment ? $alignment : 'left' ) );
	if ( $is_button && $icon_changed ) {
		$open = dobra_blocks_replace_class( $open, 'icon-', "icon-{$position}" );
		// With a badge or a subtitle, the title is inside another element.
		$text = dobra_blocks_find_element( $inner, "{$prefix}-title-body" ) ?? dobra_blocks_find_element( $inner, "{$prefix}-title-text" );
		if ( $text ) {
			$text_html = substr( $inner, $text['start'], $text['end'] - $text['start'] );
			$icon_html = dobra_blocks_render_icon( $icon, $prefix );
			if ( 'box-left' === $position || 'box-right' === $position ) {
				$slot  = '' === $icon_html ? '' : "<span class=\"{$prefix}-icon-slot\">{$icon_html}</span>";
				$inner = "<div class=\"{$prefix}-title-text-wrapper\">{$text_html}</div>";
				$inner = 'box-left' === $position ? $slot . $inner : $inner . $slot;
			} else {
				$inner = 'left' === $position ? $icon_html . $text_html : $text_html . $icon_html;
				$inner = "<div class=\"{$prefix}-title-inline\">{$inner}</div>";
			}
		}
	}

	return substr( $content, 0, $title['start'] ) . $open . $inner . substr( $content, $title['inner_end'] );
}

/**
 * Table of contents: classes and fixed position
 *
 * @param array  $values  Options.
 * @param array  $icon    Icon options by shared name.
 * @param string $content Block HTML.
 * @return string
 */
function dobra_blocks_theme_toc_markup( $values, $icon, $content ) {
	$html = new WP_HTML_Tag_Processor( $content );
	if ( ! $html->next_tag( array( 'class_name' => 'dobra-toc' ) ) ) {
		return $content;
	}

	$classes = (string) $html->get_attribute( 'class' );
	$classes = dobra_blocks_swap_class( $classes, 'toc-position-', 'toc-position-' . $values['positionType'] );
	$classes = dobra_blocks_swap_class( $classes, 'icon-', $icon['iconPosition'] ? 'icon-' . $icon['iconPosition'] : '' );
	$classes = dobra_blocks_swap_class(
		$classes,
		'toc-link-colors-',
		false === $values['unifiedLinkColors'] ? 'toc-link-colors-per-level' : 'toc-link-colors-unified'
	);
	$levels  = array_filter( array( $values['includeH1'], $values['includeH2'], $values['includeH3'], $values['includeH4'], $values['includeH5'], $values['includeH6'] ) );
	$classes = dobra_blocks_swap_class( $classes, 'toc-no-headings-selected', $levels ? '' : 'toc-no-headings-selected' );
	$classes = dobra_blocks_swap_class( $classes, 'toc-excludes-h6', false === $values['includeH6'] ? 'toc-excludes-h6' : '' );
	$html->set_attribute( 'class', $classes );

	$html->set_attribute( 'data-show-icon', false === $icon['showIcon'] ? 'false' : 'true' );
	$html->set_attribute( 'data-icon-rotation', is_scalar( $icon['iconRotation'] ) ? (string) $icon['iconRotation'] : '' );

	$is_fixed = 'fixed' === $values['positionType'];
	$side     = 'left' === $values['positionHorizontalSide'] ? 'left' : 'right';
	$style    = (string) $html->get_attribute( 'style' );
	$style    = dobra_blocks_set_style( $style, $side, $is_fixed ? $values['positionHorizontalOffset'] : null );
	$style    = dobra_blocks_set_style( $style, 'left' === $side ? 'right' : 'left', $is_fixed ? 'auto' : null );
	$html->set_attribute( 'style', $style );

	return $html->get_updated_html();
}

/**
 * Tabs: optional borders, icon and its position
 *
 * @param array  $values       Options.
 * @param array  $icon         Icon options by shared name.
 * @param bool   $icon_changed Whether the icon must be drawn again.
 * @param array  $customized   Options customised in the block.
 * @param string $content      Block HTML.
 * @return string
 */
function dobra_blocks_theme_tabs_markup( $values, $icon, $icon_changed, $customized, $content ) {
	$html = new WP_HTML_Tag_Processor( $content );
	if ( ! $html->next_tag( array( 'class_name' => 'dobra-tabs' ) ) ) {
		return $content;
	}
	$position = $icon['iconPosition'] ? $icon['iconPosition'] : 'right';
	$html->set_attribute( 'data-icon-position', $position );

	// A border that is switched off points at the one it falls back to.
	$fallbacks = array();
	foreach ( array( 'color', 'width', 'style' ) as $part ) {
		$fallbacks[ "--tabs-button-active-content-border-{$part}" ] = false === $values['enableFocusBorder']
			? ( 'color' === $part ? 'var(--tabs-button-active-border-color)' : "var(--tabs-button-border-{$part})" )
			: null;
		$fallbacks[ "--tabs-list-divider-border-{$part}" ]          = false === $values['enableTabsListContentBorder']
			? "var(--tabs-row-border-{$part})"
			: null;
	}
	$own = array();
	foreach ( $customized as $name => $value ) {
		$own += dobra_blocks_get_css_variables( 'tabs', $name, $value );
	}
	$style = (string) $html->get_attribute( 'style' );
	foreach ( $fallbacks as $name => $fallback ) {
		$style = dobra_blocks_set_style( $style, $name, $fallback ?? $own[ $name ] ?? null );
	}
	$html->set_attribute( 'style', $style );
	$content = $html->get_updated_html();

	$list = $icon_changed ? dobra_blocks_find_element( $content, 'tabs-list' ) : null;
	if ( ! $list ) {
		return $content;
	}
	$icon_html = dobra_blocks_render_icon( $icon, 'tab' );
	$buttons   = substr( $content, $list['inner_start'], $list['inner_end'] - $list['inner_start'] );
	$offset    = 0;
	while ( true ) {
		$button = dobra_blocks_find_element( $buttons, 'tab-button', $offset );
		if ( ! $button ) {
			break;
		}
		$inner = substr( $buttons, $button['inner_start'], $button['inner_end'] - $button['inner_start'] );
		// Between the two places of this icon: the tab's own icon, title, badge and subtitle.
		$old = dobra_blocks_find_element( $inner, 'tab-icon-wrapper' );
		if ( $old ) {
			$inner = substr( $inner, 0, $old['start'] ) . substr( $inner, $old['end'] );
		}
		$inner   = ( 'left' === $position ? $icon_html : '' ) . $inner . ( 'right' === $position ? $icon_html : '' );
		$before  = substr( $buttons, 0, $button['inner_start'] ) . $inner;
		$buttons = $before . substr( $buttons, $button['inner_end'] );
		$offset  = strlen( $before );
	}
	return substr( $content, 0, $list['inner_start'] ) . $buttons . substr( $content, $list['inner_end'] );
}

/**
 * Icon HTML, with the open and closed versions when they differ
 *
 * @param array  $icon   Icon options by shared name.
 * @param string $prefix Class prefix: accordion, tab or toc.
 * @return string Empty when there is no icon
 */
function dobra_blocks_render_icon( $icon, $prefix ) {
	if ( false === $icon['showIcon'] || empty( $icon['iconInactiveSource']['value'] ) ) {
		return '';
	}
	$html = dobra_blocks_render_single_icon( $icon['iconInactiveSource'], 'inactive', $prefix );
	if ( ! empty( $icon['useDifferentIcons'] ) && ! empty( $icon['iconActiveSource']['value'] ) ) {
		$html .= dobra_blocks_render_single_icon( $icon['iconActiveSource'], 'active', $prefix );
	}
	return "<span class=\"{$prefix}-icon-wrapper\" aria-hidden=\"true\">{$html}</span>";
}

/**
 * One icon
 *
 * @param array  $source Icon source: kind (char, image or library) and value.
 * @param string $state  inactive or active.
 * @param string $prefix Class prefix: accordion, tab or toc.
 * @return string
 */
function dobra_blocks_render_single_icon( $source, $state, $prefix ) {
	$class = "{$prefix}-icon {$prefix}-icon-{$state}";
	$value = (string) $source['value'];
	$kind  = $source['kind'] ?? '';

	if ( 'char' === $kind ) {
		return "<span class=\"{$class} {$prefix}-icon-char\" aria-hidden=\"true\">" . esc_html( $value ) . '</span>';
	}
	if ( 'image' === $kind ) {
		return "<img class=\"{$class} {$prefix}-icon-image\" src=\"" . esc_url( $value ) . '" alt="" aria-hidden="true"/>';
	}
	if ( 'library' !== $kind || strpos( $value, ':' ) === false ) {
		return '';
	}

	list( $library, $name ) = explode( ':', $value, 2 );
	if ( 'dashicons' === $library ) {
		$drawing = '<span class="dashicons dashicons-' . esc_attr( sanitize_html_class( $name ) ) . '"></span>';
	} elseif ( 'lucide' === $library ) {
		static $lucide = null;
		if ( null === $lucide ) {
			$lucide = require DOBRA_BLOCKS_PLUGIN_DIR . 'server/css-defaults/lucide-icons-generated.php';
		}
		$drawing = $lucide['icons'][ $lucide['aliases'][ $name ] ?? $name ] ?? '';
		$drawing = '' === $drawing ? '' : $lucide['start'] . $drawing . '</svg>';
	} else {
		return '';
	}
	return "<span class=\"{$class} {$prefix}-icon-library {$prefix}-icon-{$library}\" aria-hidden=\"true\">{$drawing}</span>";
}

/**
 * First element with a class, with everything inside it
 *
 * @param string $html       HTML.
 * @param string $class_name Class.
 * @param int    $offset     Where to start.
 * @return array|null Tag name, opening tag, and positions: start, inner_start, inner_end, end
 */
function dobra_blocks_find_element( $html, $class_name, $offset = 0 ) {
	$rest  = '(?:[^>"\']++|"[^"]*+"|\'[^\']*+\')*+';
	$class = preg_quote( $class_name, '/' );
	if ( ! preg_match( "/<([a-z][a-z0-9]*)\\b(?=[^>]*?\\sclass=\"(?:[^\"]*\\s)?{$class}[\\s\"]){$rest}>/i", $html, $found, PREG_OFFSET_CAPTURE, $offset ) ) {
		return null;
	}
	$tag         = strtolower( $found[1][0] );
	$start       = $found[0][1];
	$inner_start = $start + strlen( $found[0][0] );
	$position    = $inner_start;
	$depth       = 1;
	while ( preg_match( "/<(\\/?){$tag}(?![a-z0-9-]){$rest}>/i", $html, $next, PREG_OFFSET_CAPTURE, $position ) ) {
		$position = $next[0][1] + strlen( $next[0][0] );
		$depth   += '/' === $next[1][0] ? -1 : 1;
		if ( 0 === $depth ) {
			return array(
				'tag'         => $tag,
				'open'        => $found[0][0],
				'start'       => $start,
				'inner_start' => $inner_start,
				'inner_end'   => $next[0][1],
				'end'         => $position,
			);
		}
	}
	return null;
}

/**
 * Swap the class that starts with a prefix in an opening tag
 *
 * @param string $tag       Opening tag.
 * @param string $prefix    Start of the class to remove.
 * @param string $new_class Class to add.
 * @return string
 */
function dobra_blocks_replace_class( $tag, $prefix, $new_class ) {
	return preg_replace_callback(
		'/(\sclass=")([^"]*)/',
		function ( $found ) use ( $prefix, $new_class ) {
			return $found[1] . esc_attr( dobra_blocks_swap_class( $found[2], $prefix, $new_class ) );
		},
		$tag,
		1
	);
}

/**
 * Swap the class that starts with a prefix in a list of classes
 *
 * @param string $classes   Classes separated by spaces.
 * @param string $prefix    Start of the class to remove.
 * @param string $new_class Class to add, or empty for none.
 * @return string
 */
function dobra_blocks_swap_class( $classes, $prefix, $new_class ) {
	$kept = array_filter(
		preg_split( '/\s+/', $classes ),
		function ( $name ) use ( $prefix ) {
			return '' !== $name && strpos( $name, $prefix ) !== 0;
		}
	);
	if ( '' !== $new_class ) {
		$kept[] = $new_class;
	}
	return implode( ' ', $kept );
}

/**
 * Set or remove one declaration of a style attribute
 *
 * @param string      $style Style attribute.
 * @param string      $name  Property.
 * @param string|null $value Value, or null to remove it.
 * @return string
 */
function dobra_blocks_set_style( $style, $name, $value ) {
	$style = preg_replace( '/(^|;)\s*' . preg_quote( $name, '/' ) . '\s*:[^;]*/', '$1', $style );
	$style = trim( preg_replace( '/;(\s*;)+/', ';', $style ), "; \n" );
	if ( null === $value || ! is_scalar( $value ) ) {
		return $style;
	}
	return ( '' === $style ? '' : $style . ';' ) . $name . ':' . dobra_blocks_css_safe( $value );
}
