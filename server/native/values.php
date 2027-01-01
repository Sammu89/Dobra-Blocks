<?php
/**
 * Values of a native block: its theme, what WordPress's own controls set, and our options
 *
 * The same rules as native/values.js.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Generated lists: "options" WordPress sets, and "behaviors"
 *
 * @param string $list       options or behaviors.
 * @param string $block_type Block type.
 * @return array
 */
function dobra_blocks_native_list( $list, $block_type ) {
	static $lists = null;
	if ( $lists === null ) {
		$lists = require DOBRA_BLOCKS_PLUGIN_DIR . 'server/css-defaults/native-generated.php';
	}
	return $lists[ $list ][ $block_type ];
}

/**
 * CSS of a value as WordPress stores it
 *
 * @param mixed $value Such as "var:preset|color|accent-1".
 * @return mixed
 */
function dobra_blocks_native_css( $value ) {
	if ( is_array( $value ) ) {
		return array_map( 'dobra_blocks_native_css', $value );
	}
	if ( is_string( $value ) && strpos( $value, 'var:' ) === 0 ) {
		return 'var(--wp--' . str_replace( '|', '--', substr( $value, 4 ) ) . ')';
	}
	return $value;
}

/**
 * What the native controls of a block set for one CSS property
 *
 * @param string $property CSS property.
 * @param array  $attrs    Attributes of the native block.
 * @param mixed  $before   Value the option has without it, for sides nobody chose.
 * @return mixed Null when nobody chose it.
 */
function dobra_blocks_native_value( $property, $attrs, $before = null ) {
	$style  = (array) ( $attrs['style'] ?? array() );
	$preset = function ( $kind, $name ) use ( $attrs ) {
		return empty( $attrs[ $name ] ) ? null : "var(--wp--preset--{$kind}--" . _wp_to_kebab_case( $attrs[ $name ] ) . ')';
	};
	switch ( $property ) {
		case 'color':
			return $preset( 'color', 'textColor' ) ?? dobra_blocks_native_css( $style['color']['text'] ?? null );
		case 'background':
			return $preset( 'gradient', 'gradient' )
				?? dobra_blocks_native_css( $style['background']['gradient'] ?? $style['color']['gradient'] ?? null )
				?? $preset( 'color', 'backgroundColor' )
				?? dobra_blocks_native_css( $style['color']['background'] ?? null );
		case 'background-image':
			$url = $style['background']['backgroundImage']['url'] ?? '';
			return is_string( $url ) && $url !== ''
				? 'url(' . preg_replace_callback(
					'/[()\'"\\\\;\s]/',
					function ( $letter ) {
						return '%' . bin2hex( $letter[0] );
					},
					$url
				) . ')'
				: null;
		case 'font-family':
			return $preset( 'font-family', 'fontFamily' ) ?? dobra_blocks_native_css( $style['typography']['fontFamily'] ?? null );
		case 'font-size':
			$size = $style['typography']['fontSize'] ?? null;
			return $preset( 'font-size', 'fontSize' )
				?? ( $size === null ? null : dobra_blocks_native_css( wp_get_typography_font_size_value( array( 'size' => $size ) ) ) );
		case 'font-weight':
		case 'font-style':
		case 'line-height':
		case 'letter-spacing':
		case 'text-transform':
		case 'text-decoration':
			return $style['typography'][ lcfirst( str_replace( '-', '', ucwords( $property, '-' ) ) ) ] ?? null;
		case 'border-color':
		case 'border-width':
		case 'border-style':
			$part  = substr( $property, 7 );
			$whole = ( $part === 'color' ? $preset( 'color', 'borderColor' ) : null ) ?? $style['border'][ $part ] ?? null;
			if ( $whole !== null ) {
				return dobra_blocks_native_css( $whole );
			}
			$sides = array();
			foreach ( array( 'top', 'right', 'bottom', 'left' ) as $side ) {
				if ( isset( $style['border'][ $side ][ $part ] ) ) {
					$sides[ $side ] = dobra_blocks_native_css( $style['border'][ $side ][ $part ] );
				}
			}
			return $sides ? dobra_blocks_fill_sides( $sides, $before, array( 'top', 'right', 'bottom', 'left' ) ) : null;
		case 'border-radius':
			$radius = $style['border']['radius'] ?? null;
			return is_array( $radius )
				? dobra_blocks_fill_sides( dobra_blocks_native_css( $radius ), $before, array( 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ) )
				: dobra_blocks_native_css( $radius );
		case 'box-shadow':
			return dobra_blocks_native_css( $style['shadow'] ?? null );
		case 'padding':
			$padding = $style['spacing']['padding'] ?? null;
			return is_array( $padding )
				? implode( ' ', dobra_blocks_fill_sides( dobra_blocks_native_css( $padding ), $before, array( 'top', 'right', 'bottom', 'left' ) ) )
				: dobra_blocks_native_css( $padding );
		case 'gap':
			$gap = $style['spacing']['blockGap'] ?? null;
			return dobra_blocks_native_css( is_array( $gap ) ? ( $gap['left'] ?? $gap['top'] ?? null ) : $gap );
		case 'justify-content':
			$justify = $attrs['layout']['justifyContent'] ?? null;
			$names   = array(
				'left'  => 'flex-start',
				'right' => 'flex-end',
			);
			return $names[ $justify ] ?? $justify;
	}
	return null;
}

/**
 * Sides or corners nobody chose keep the value they had
 *
 * @param array    $sides  Chosen, by side.
 * @param mixed    $before Value of the option: one for all, or by side.
 * @param string[] $names  Every side, in the order of CSS.
 * @return array
 */
function dobra_blocks_fill_sides( $sides, $before, $names ) {
	$filled = array();
	foreach ( $names as $name ) {
		$value = $sides[ $name ] ?? ( is_array( $before ) ? $before[ $name ] ?? 0 : $before ) ?? 0;
		// The unit of an old value is the one of its option
		$filled[ $name ] = is_numeric( $value ) && (float) $value !== 0.0 ? $value . ( $before['unit'] ?? 'px' ) : (string) $value;
	}
	return $filled;
}

/**
 * What one native block sets, by option
 *
 * @param string $block_type  Block type.
 * @param string $native_name Name of the native block, such as core/tab-list.
 * @param array  $attrs       Its attributes.
 * @param array  $before      Values the options have without it.
 * @return array
 */
function dobra_blocks_read_native_options( $block_type, $native_name, $attrs, $before = array() ) {
	$values = array();
	foreach ( dobra_blocks_native_list( 'options', $block_type ) as $name => $native ) {
		if ( $native['block'] !== $native_name || ! isset( $native['property'] ) ) {
			continue;
		}
		$value = dobra_blocks_native_value( $native['property'], $attrs, $before[ $name ] ?? $native['default'] ?? null );
		if ( $value !== null && $value !== '' ) {
			$values[ $name ] = $value;
		}
	}
	return $values;
}

/**
 * Block of a kind right inside another
 *
 * @param array  $block Parsed block.
 * @param string $name  Block name.
 * @return array|null
 */
function dobra_blocks_find_child( $block, $name ) {
	foreach ( $block['innerBlocks'] ?? array() as $inner ) {
		if ( ( $inner['blockName'] ?? '' ) === $name ) {
			return $inner;
		}
	}
	return null;
}

/**
 * Whether a native block has anything of the plugin
 *
 * Without it the block is WordPress's own, left alone.
 *
 * @param array $block Parsed core/accordion or core/tabs.
 * @return bool
 */
function dobra_blocks_is_enhanced( $block ) {
	$attrs = $block['attrs'] ?? array();
	if ( ! empty( $attrs['dobraTheme'] ) || ! empty( $attrs['dobraOptions'] ) ) {
		return true;
	}
	$parts = $block['blockName'] === 'core/tabs'
		? dobra_blocks_find_child( $block, 'core/tab-panels' )['innerBlocks'] ?? array()
		: array_filter(
			array_map(
				function ( $item ) {
					return dobra_blocks_find_child( $item, 'core/accordion-heading' );
				},
				$block['innerBlocks'] ?? array()
			)
		);
	foreach ( $block['innerBlocks'] ?? array() as $item ) {
		if ( ! empty( $item['attrs']['dobraOptions'] ) ) {
			return true;
		}
	}
	foreach ( $parts as $part ) {
		if ( array_intersect_key( $part['attrs'], array_flip( array( 'dobraSubtitle', 'dobraBadge', 'dobraIcon', 'dobraHidden' ) ) ) ) {
			return true;
		}
	}
	return false;
}

/**
 * Everything that decides how an enhanced block looks and works
 *
 * @param array $block Parsed core/accordion or core/tabs.
 * @return array{theme: string, values: array, custom: array} Theme id, its values with the
 *               ones of the block on top, and only the ones of the block.
 */
function dobra_blocks_get_look( $block ) {
	$block_type = DOBRA_BLOCKS_NATIVE[ $block['blockName'] ];
	$attrs      = $block['attrs'];
	$theme      = is_string( $attrs['dobraTheme'] ?? null ) && $attrs['dobraTheme'] !== '' ? $attrs['dobraTheme'] : DOBRA_BLOCKS_PLAIN_THEME;
	if ( ! dobra_blocks_find_theme( $block_type, $theme ) ) {
		// Deleted: the look of WordPress, as in the editor
		$theme = DOBRA_BLOCKS_PLAIN_THEME;
	}
	$is_plain   = $theme === DOBRA_BLOCKS_PLAIN_THEME;
	$values     = dobra_blocks_find_theme( $block_type, $theme )['values'] ?? array();
	$options    = is_array( $attrs['dobraOptions'] ?? null ) ? $attrs['dobraOptions'] : array();

	$custom = array();
	if ( $is_plain && $block_type === 'accordion' ) {
		// The icon of WordPress has its own two settings; a theme decides otherwise
		$custom['title-icon-show']     = $attrs['showIcon'] ?? true;
		$custom['title-icon-position'] = ( $attrs['iconPosition'] ?? 'right' ) === 'left' ? 'box-left' : 'box-right';
	}
	$custom = $options + $custom;

	$parts = $block_type === 'tabs' ? array( 'core/tab-list', 'core/tab-panels' ) : array();
	foreach ( array( null, ...$parts ) as $part ) {
		$native = $part ? dobra_blocks_find_child( $block, $part ) : $block;
		if ( $native ) {
			$custom = dobra_blocks_read_native_options( $block_type, $native['blockName'], $native['attrs'], $custom + $values ) + $custom;
		}
	}
	if ( isset( $custom['backdropImage'] ) && ! isset( $options['backdropImage'] ) && ! isset( $options['backdrop'] ) ) {
		// Chosen in the sidebar of WordPress, which has no filter: it shows as it is
		$custom += array(
			'backdrop'       => 'photo',
			'backdropBlur'   => 0,
			'filterStrength' => 0,
		);
	}
	return array(
		'theme'  => $theme,
		'values' => $custom + $values,
		'custom' => $custom,
	);
}
