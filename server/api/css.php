<?php
/**
 * Theme CSS Generator
 *
 * Implements Tier 2 CSS generation for optimal theme performance.
 * Generates CSS classes in <head> for themes actually used on the page.
 *
 * Architecture:
 * - Tier 1: CSS defaults (assets/css/*.css - :root variables)
 * - Tier 2: Theme CSS (this file - CSS classes in <head>)
 * - Tier 3: Block customizations (inline styles in save.js)
 *
 * Performance:
 * - Only generates CSS for themes used on current page
 * - CSS is cacheable by browser
 * - Reduces inline CSS payload by ~70% per block
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Get themes used on the current page
 *
 * Parses post content to detect which theme IDs are referenced by blocks.
 * Returns array like: ['accordion' => ['theme-id-1'], 'tabs' => ['theme-id-2']]
 *
 * @return array Associative array of block_type => array of theme IDs
 */
function dobra_blocks_get_used_themes_on_page() {
	global $post;

	if ( ! isset( $post ) || ! isset( $post->post_content ) ) {
		return array();
	}

	// Asked for more than once per page. Without our names there is nothing to look for.
	static $found = array();
	$key          = md5( $post->post_content );
	if ( isset( $found[ $key ] ) || strpos( $post->post_content, 'dobra' ) === false ) {
		return $found[ $key ] ?? array();
	}

	// Parse blocks from post content.
	$blocks = parse_blocks( $post->post_content );

	// Track which themes are used for each block type.
	$used_themes = array(
		'accordion' => array(),
		'tabs'      => array(),
		'toc'       => array(),
	);

	// Recursively process blocks and their inner blocks.
	$process_blocks = function ( $blocks_array ) use ( &$process_blocks, &$used_themes ) {
		foreach ( $blocks_array as $block ) {
			// Check if this is one of our blocks.
			$block_types_map = array(
				'dobra-blocks/accordion' => 'accordion',
				'dobra-blocks/tabs'      => 'tabs',
				'dobra-blocks/toc'       => 'toc',
			);

			if ( DOBRA_BLOCKS_EDITION === 'native' && isset( DOBRA_BLOCKS_NATIVE[ $block['blockName'] ] ) && dobra_blocks_is_enhanced( $block ) ) {
				$block_type                   = DOBRA_BLOCKS_NATIVE[ $block['blockName'] ];
				$used_themes[ $block_type ][] = dobra_blocks_get_look( $block )['theme'];
				// In the head, before an article that classic themes only draw after it.
				wp_enqueue_style( "dobra-blocks-{$block_type}" );
			} elseif ( isset( $block_types_map[ $block['blockName'] ] ) ) {
				$block_type = $block_types_map[ $block['blockName'] ];

				// Check if block has a currentTheme attribute.
				if ( isset( $block['attrs']['currentTheme'] ) && ! empty( $block['attrs']['currentTheme'] ) ) {
					$theme_id = $block['attrs']['currentTheme'];

					// Add to used themes if not already present.
					if ( ! in_array( $theme_id, $used_themes[ $block_type ], true ) ) {
						$used_themes[ $block_type ][] = $theme_id;
					}
				}
			}

			// Process inner blocks recursively.
			if ( ! empty( $block['innerBlocks'] ) ) {
				$process_blocks( $block['innerBlocks'] );
			}
		}
	};

	$process_blocks( $blocks );

	// Filter out empty arrays.
	$found[ $key ] = array_filter( array_map( 'array_unique', $used_themes ) );
	return $found[ $key ];
}

/**
 * Load generated mappings data
 *
 * @return array Mappings array indexed by block type
 */
function dobra_blocks_load_mappings_data() {
	static $mappings = null;
	if ( null === $mappings ) {
		$mappings = require DOBRA_BLOCKS_PLUGIN_DIR . 'server/css-defaults/css-mappings-generated.php';
	}
	return $mappings;
}

/**
 * Get mapping info for an attribute
 *
 * Returns array with 'cssVar', 'unit', and 'type' or null if not found.
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param string $attr_name  Attribute name (e.g., 'titleBackgroundColor').
 * @return array|null Mapping info or null if no mapping
 */
function dobra_blocks_get_attribute_mapping( $block_type, $attr_name ) {
	$mappings = dobra_blocks_load_mappings_data();

	if ( ! isset( $mappings[ $block_type ] ) ) {
		return null;
	}

	return $mappings[ $block_type ][ $attr_name ] ?? null;
}

/**
 * Compress CSS box values using shorthand notation
 *
 * Handles: border-width, border-color, border-style, padding, margin
 *
 * @param array  $values Array of [top, right, bottom, left] values.
 * @param string $unit   CSS unit to append (empty string for non-numeric values).
 * @return string Compressed CSS shorthand value
 */
function dobra_blocks_compress_box_value( $values, $unit = '' ) {
	list( $top, $right, $bottom, $left ) = $values;
	$add_unit                            = function ( $value ) use ( $unit ) {
		if ( $unit ) {
			return "{$value}{$unit}";
		}
		return (string) $value;
	};

	if ( $top === $right && $right === $bottom && $bottom === $left ) {
		return $add_unit( $top );
	}
	if ( $top === $bottom && $left === $right ) {
		return $add_unit( $top ) . ' ' . $add_unit( $left );
	}
	if ( $left === $right ) {
		return $add_unit( $top ) . ' ' . $add_unit( $right ) . ' ' . $add_unit( $bottom );
	}
	return $add_unit( $top ) . ' ' . $add_unit( $right ) . ' ' . $add_unit( $bottom ) . ' ' . $add_unit( $left );
}

/**
 * Format a shadow value object to a CSS string with unit.
 *
 * @param mixed $value Shadow value or structured { value, unit }.
 * @return string Formatted CSS value
 */
function dobra_blocks_format_shadow_value( $value ) {
	if ( null === $value ) {
		return '0px';
	}
	if ( is_string( $value ) ) {
		return $value;
	}
	if ( is_int( $value ) || is_float( $value ) ) {
		return "{$value}px";
	}
	if ( is_array( $value ) ) {
		$numeric = $value['value'] ?? 0;
		$unit    = $value['unit'] ?? 'px';
		return "{$numeric}{$unit}";
	}
	return '0px';
}

/**
 * CSS unit of a number written as text, such as "1.5rem"
 *
 * @param mixed $value Value.
 * @return string Empty when it is not a number with a unit.
 */
function dobra_blocks_get_unit_from_string( $value ) {
	if ( ! is_string( $value ) ) {
		return '';
	}
	$trimmed = trim( $value );
	if ( preg_match( '/^-?\d+(?:\.\d+)?\s*([a-zA-Z%]+)$/', $trimmed, $matches ) ) {
		return $matches[1];
	}
	return '';
}

/**
 * CSS unit of a value by side or by corner: its own, or the one of its first side that has one
 *
 * @param mixed  $value    Value.
 * @param string $fallback Unit when none is found.
 * @return string
 */
function dobra_blocks_infer_box_unit( $value, $fallback = '' ) {
	if ( ! is_array( $value ) ) {
		return $fallback;
	}

	if ( array_key_exists( 'unit', $value ) && null !== $value['unit'] && '' !== $value['unit'] ) {
		return $value['unit'];
	}

	if ( isset( $value['value'] ) && is_array( $value['value'] ) ) {
		return dobra_blocks_infer_box_unit( $value['value'], $fallback );
	}

	$candidates = array( 'top', 'right', 'bottom', 'left', 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' );
	foreach ( $candidates as $key ) {
		if ( ! array_key_exists( $key, $value ) ) {
			continue;
		}
		$candidate = $value[ $key ];
		if ( is_string( $candidate ) ) {
			$unit = dobra_blocks_get_unit_from_string( $candidate );
			if ( '' !== $unit ) {
				return $unit;
			}
			continue;
		}
		if ( is_array( $candidate ) ) {
			if ( array_key_exists( 'unit', $candidate ) && null !== $candidate['unit'] && '' !== $candidate['unit'] ) {
				return $candidate['unit'];
			}
			if ( array_key_exists( 'value', $candidate ) && is_string( $candidate['value'] ) ) {
				$unit = dobra_blocks_get_unit_from_string( $candidate['value'] );
				if ( '' !== $unit ) {
					return $unit;
				}
			}
		}
	}

	return $fallback;
}

/**
 * Build CSS box-shadow value from an array of shadow layer objects.
 *
 * @param array|null $shadows Array of shadow layers.
 * @return string CSS box-shadow value or 'none'
 */
function dobra_blocks_build_box_shadow( $shadows ) {
	if ( empty( $shadows ) || ! is_array( $shadows ) ) {
		return 'none';
	}

	$valid_layers = array_filter(
		$shadows,
		function ( $layer ) {
			return is_array( $layer ) && ! empty( $layer['color'] ) && trim( $layer['color'] ) !== '';
		}
	);

	if ( empty( $valid_layers ) ) {
		return 'none';
	}

	$shadow_strings = array_map(
		function ( $layer ) {
			$parts = array();
			if ( ! empty( $layer['inset'] ) ) {
				$parts[] = 'inset';
			}

			$parts[] = dobra_blocks_format_shadow_value( $layer['x'] ?? null );
			$parts[] = dobra_blocks_format_shadow_value( $layer['y'] ?? null );
			$parts[] = dobra_blocks_format_shadow_value( $layer['blur'] ?? null );
			$parts[] = dobra_blocks_format_shadow_value( $layer['spread'] ?? null );
			$parts[] = $layer['color'];

			return implode( ' ', $parts );
		},
		$valid_layers
	);

	return implode( ', ', $shadow_strings );
}

/**
 * Format a value with its unit for CSS output
 *
 * @param mixed $value   The value to format.
 * @param array $mapping Mapping info with unit/type.
 * @return string|null Formatted CSS value or null if not mappable
 */
function dobra_blocks_format_css_value( $value, $mapping ) {
	if ( null === $value ) {
		return null;
	}

	$unit = $mapping['unit'] ?? ( $mapping['defaultUnit'] ?? '' );
	$type = $mapping['type'] ?? null;

	if ( isset( $mapping['valueMap'] ) && is_scalar( $value ) ) {
		$key = is_bool( $value ) ? ( $value ? 'true' : 'false' ) : (string) $value;
		return $mapping['valueMap'][ $key ] ?? null;
	}

	// Handle numeric objects that carry their own unit (e.g., { value, unit }).
	if ( is_array( $value ) && array_key_exists( 'value', $value ) && ! is_array( $value['value'] ) && null !== $value['value'] ) {
		if ( ! is_numeric( $value['value'] ) ) {
			return $value['value'];
		}
		if ( array_key_exists( 'unit', $value ) && null !== $value['unit'] ) {
			$value_unit = $value['unit'];
		} else {
			$value_unit = $unit ?? '';
		}
		return "{$value['value']}{$value_unit}";
	}

	// Handle object types (border radius, padding, colors, styles).
	if ( 'object' === $type && is_array( $value ) ) {
		// Handle responsive objects (tablet/mobile keys) - use base value if nested.
		if ( ( array_key_exists( 'tablet', $value ) || array_key_exists( 'mobile', $value ) ) && isset( $value['value'] ) && is_array( $value['value'] ) ) {
			return dobra_blocks_format_css_value( $value['value'], $mapping );
		}

		// Border radius format: topLeft topRight bottomRight bottomLeft.
		if ( isset( $value['topLeft'] ) ) {
			$radius_unit = dobra_blocks_infer_box_unit( $value, $mapping['defaultUnit'] ?? ( $mapping['unit'] ?? 'px' ) );
			$values      = array( $value['topLeft'], $value['topRight'], $value['bottomRight'], $value['bottomLeft'] );
			return dobra_blocks_compress_box_value( $values, $radius_unit );
		}

		// Directional properties (border-width, border-color, border-style, padding, margin).
		if ( isset( $value['top'] ) || isset( $value['right'] ) || isset( $value['bottom'] ) || isset( $value['left'] ) ) {
			$get_val = function ( $side ) use ( $value ) {
				if ( isset( $value[ $side ] ) && is_array( $value[ $side ] ) && array_key_exists( 'value', $value[ $side ] ) ) {
					return $value[ $side ]['value'];
				}
				return $value[ $side ] ?? '';
			};

			$values = array( $get_val( 'top' ), $get_val( 'right' ), $get_val( 'bottom' ), $get_val( 'left' ) );

			$first_value = null;
			foreach ( $values as $candidate ) {
				if ( '' !== $candidate && null !== $candidate ) {
					$first_value = $candidate;
					break;
				}
			}

			$is_numeric = is_int( $first_value ) || is_float( $first_value );
			$value_unit = $is_numeric
				? dobra_blocks_infer_box_unit( $value, $mapping['defaultUnit'] ?? ( $mapping['unit'] ?? 'px' ) )
				: '';

			return dobra_blocks_compress_box_value( $values, $value_unit );
		}

		return wp_json_encode( $value );
	}

	// Handle lists (box-shadow layers).
	if ( is_array( $value ) && ( 'array' === $type || isset( $value[0] ) || empty( $value ) ) ) {
		return dobra_blocks_build_box_shadow( $value );
	}

	// Handle numeric values with units.
	if ( $unit && is_numeric( $value ) ) {
		return "{$value}{$unit}";
	}

	if ( is_bool( $value ) ) {
		return $value ? 'true' : 'false';
	}

	return $value;
}

/**
 * CSS custom properties of one option
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param string $attr_name  Option name.
 * @param mixed  $value      Option value; tablet and mobile keys hold device values.
 * @return array Safe values by custom property name, empty when the option has no CSS
 */
function dobra_blocks_get_css_variables( $block_type, $attr_name, $value ) {
	$mapping = dobra_blocks_get_attribute_mapping( $block_type, $attr_name );
	if ( null === $value || '' === $value || null === $mapping ) {
		return array();
	}

	$name = '--' . $mapping['cssVar'];
	$vars = array();
	$add  = function ( $device_value, $suffix ) use ( &$vars, $name, $mapping ) {
		$formatted = dobra_blocks_format_css_value( $device_value, $mapping );
		if ( null !== $formatted ) {
			$vars[ $name . $suffix ] = $formatted;
		}
		return $formatted;
	};

	$has_tablet = is_array( $value ) && array_key_exists( 'tablet', $value );
	$has_mobile = is_array( $value ) && array_key_exists( 'mobile', $value );
	if ( $has_tablet || $has_mobile ) {
		$base = $add( array_key_exists( 'value', $value ) ? $value['value'] : $value, '' );
		if ( $has_tablet ) {
			$add( $value['tablet'], '-tablet' );
		} elseif ( null !== $base ) {
			$vars[ $name . '-tablet' ] = $base;
		}
		if ( $has_mobile ) {
			$add( $value['mobile'], '-mobile' );
		}
	} else {
		$formatted = dobra_blocks_format_css_value( $value, $mapping );
		if ( null === $formatted ) {
			return array();
		}
		$add( $value, '' );
		// Every device variable has its own default, so a single value must set all of them.
		if ( ! empty( $mapping['responsive'] ) ) {
			$vars[ $name . '-tablet' ] = $formatted;
			$vars[ $name . '-mobile' ] = $formatted;
		}
	}

	return array_map( 'dobra_blocks_css_safe', $vars );
}

/**
 * Generate CSS rules for a single theme
 *
 * Converts theme values array to CSS custom properties with proper formatting.
 * Handles different value types: colors, numbers, objects (padding, borderRadius).
 * Uses explicit attribute-to-CSS-variable mapping to ensure consistency.
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param string $theme_id   Theme ID (used for class name).
 * @param array  $values     Theme values array.
 * @return string CSS rules for this theme
 */
function dobra_blocks_generate_theme_css_rules( $block_type, $theme_id, $values ) {
	if ( empty( $values ) || ! is_array( $values ) ) {
		return '';
	}

	$safe_theme_id = dobra_blocks_theme_slug( $theme_id );

	// Generate CSS class selector.
	$css = ".dobra-{$block_type}-theme-{$safe_theme_id} {\n";

	foreach ( $values as $attr_name => $value ) {
		foreach ( dobra_blocks_get_css_variables( $block_type, $attr_name, $value ) as $var_name => $var_value ) {
			$css .= '  ' . $var_name . ': ' . $var_value . ";\n";
		}
	}

	$css .= "}\n\n";

	return $css;
}

/**
 * CSS class suffix for a theme name
 *
 * Must match getThemeClass() in shared/utils/theme-class.js.
 *
 * @param string $name Theme name.
 * @return string
 */
function dobra_blocks_theme_slug( $name ) {
	$name = preg_replace_callback(
		'/[^\x00-\x7F]/u',
		function ( $char ) {
			// Code point from UTF-8 bytes (mbstring is optional in WordPress).
			$bytes = array_values( unpack( 'C*', $char[0] ) );
			$code  = $bytes[0] & ( 0xFF >> ( count( $bytes ) + 1 ) );
			foreach ( array_slice( $bytes, 1 ) as $byte ) {
				$code = ( $code << 6 ) | ( $byte & 0x3F );
			}
			return 'u' . dechex( $code );
		},
		(string) $name
	);
	return preg_replace( '/[^a-zA-Z0-9\-]/', '', (string) $name );
}

/**
 * Remove characters that could end a declaration, a rule or the style element
 *
 * @param mixed $value CSS value.
 * @return string
 */
function dobra_blocks_css_safe( $value ) {
	return preg_replace( '/[<>{};\\\\]/', '', (string) $value );
}

/**
 * A saved theme by the name a block has stored
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param string $theme_id   Theme name as saved in the block.
 * @return array|null
 */
function dobra_blocks_find_theme( $block_type, $theme_id ) {
	// Every block of a page asks several times.
	static $themes = array();
	$key           = get_current_blog_id() . " {$block_type} {$theme_id}";
	if ( ! array_key_exists( $key, $themes ) ) {
		$themes[ $key ] = \DobraBlocks\ThemeStorage\resolve_theme( $block_type, $theme_id );
	}
	return $themes[ $key ];
}

/**
 * The theme that decides how a saved block looks today
 *
 * A theme that no longer exists counts as one without values: the page then shows the
 * default look, as the editor does, and not leftovers of the old theme.
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param array  $attributes Block attributes.
 * @return array|null Theme, or null for a block without one.
 */
function dobra_blocks_get_block_theme( $block_type, $attributes ) {
	if ( empty( $attributes['currentTheme'] ) || ! is_string( $attributes['currentTheme'] ) ) {
		return null;
	}
	return dobra_blocks_find_theme( $block_type, $attributes['currentTheme'] ) ?? array( 'values' => array() );
}

/**
 * Give a saved block the current behaviour options of its theme
 *
 * Behaviour options live in the saved HTML as data attributes, so a theme changed later
 * would only reach the posts that are opened and saved again. Options customised in the
 * block itself are left alone.
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param array  $attributes Block attributes.
 * @param string $content    Saved HTML of the block.
 * @return string
 */
function dobra_blocks_apply_theme_behaviors( $block_type, $attributes, $content ) {
	static $behaviors = null;
	if ( null === $behaviors ) {
		$behaviors = require DOBRA_BLOCKS_PLUGIN_DIR . 'server/css-defaults/behaviors-generated.php';
	}

	$theme = dobra_blocks_get_block_theme( $block_type, $attributes );
	$html  = new WP_HTML_Tag_Processor( $content );
	if ( ! $theme || ! $html->next_tag( array( 'class_name' => "dobra-{$block_type}" ) ) ) {
		return $content;
	}

	$customized = (array) ( $attributes['customizations'] ?? array() );
	$style      = (string) $html->get_attribute( 'style' );
	$numbering  = array();
	foreach ( $behaviors[ $block_type ] ?? array() as $name => $option ) {
		if ( array_key_exists( $name, $customized ) ) {
			continue;
		}
		$value = $theme['values'][ $name ] ?? $option['default'];
		if ( is_bool( $value ) ) {
			$value = $value ? 'true' : 'false';
		}
		$value = is_array( $value ) ? implode( ',', $value ) : (string) $value;
		$html->set_attribute( $option['data'], $value );

		if ( isset( $option['inlineVar'] ) ) {
			$numbering[ $option['data'] ] = $value;
			$style                        = preg_replace_callback(
				'/(' . preg_quote( $option['inlineVar'], '/' ) . '\s*:)[^;]*/',
				function ( $found ) use ( $value ) {
					return $found[1] . dobra_blocks_css_safe( $value );
				},
				$style
			);
		}
	}
	if ( $numbering ) {
		$html->set_attribute( 'style', $style );
		// The list repeats its numbering styles.
		if ( $html->next_tag( array( 'class_name' => 'toc-list' ) ) ) {
			foreach ( $numbering as $data => $value ) {
				$html->set_attribute( $data, $value );
			}
		}
	}
	return $html->get_updated_html();
}

/**
 * CSS of one theme, once per page
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param string $theme_id   Theme name as saved in the block.
 * @return string CSS, or empty if unknown or already returned
 */
function dobra_blocks_get_theme_css_once( $block_type, $theme_id ) {
	static $done = array();
	if ( isset( $done[ $block_type ][ $theme_id ] ) ) {
		return '';
	}
	$done[ $block_type ][ $theme_id ] = true;

	$theme = dobra_blocks_find_theme( $block_type, $theme_id );
	return $theme ? dobra_blocks_generate_theme_css_rules( $block_type, $theme_id, $theme['values'] ?? array() ) : '';
}

/**
 * Remember the theme of a block that is being rendered
 *
 * Covers every place blocks can appear (templates, synced patterns, widgets,
 * archives), not only the content of the main post.
 *
 * @param string $block_type Block type.
 * @param array  $attributes Block attributes.
 */
function dobra_blocks_queue_block_theme( $block_type, $attributes ) {
	global $dobra_blocks_theme_queue;
	if ( ! empty( $attributes['currentTheme'] ) && is_string( $attributes['currentTheme'] ) ) {
		$dobra_blocks_theme_queue[ $block_type ][ $attributes['currentTheme'] ] = true;
	}
}

/**
 * CSS for all queued themes that were not printed yet
 *
 * @return string
 */
function dobra_blocks_flush_theme_queue() {
	global $dobra_blocks_theme_queue;
	$css = '';
	foreach ( (array) $dobra_blocks_theme_queue as $block_type => $themes ) {
		foreach ( array_keys( $themes ) as $theme_id ) {
			$css .= dobra_blocks_get_theme_css_once( $block_type, (string) $theme_id );
		}
	}
	$dobra_blocks_theme_queue = array();
	return $css;
}

/**
 * Print theme CSS in the head: themes in the main post, plus blocks already rendered
 */
function dobra_blocks_enqueue_theme_css() {
	foreach ( dobra_blocks_get_used_themes_on_page() as $block_type => $theme_ids ) {
		foreach ( $theme_ids as $theme_id ) {
			dobra_blocks_queue_block_theme( $block_type, array( 'currentTheme' => $theme_id ) );
		}
	}

	$css = dobra_blocks_flush_theme_queue();
	if ( '' !== $css ) {
		// A name of its own: other plugins and themes remove the styles of WordPress.
		wp_register_style( 'dobra-blocks-theme-styles', false, array(), DOBRA_BLOCKS_VERSION );
		wp_enqueue_style( 'dobra-blocks-theme-styles' );
		wp_add_inline_style( 'dobra-blocks-theme-styles', $css );
	}
}
add_action( 'wp_enqueue_scripts', 'dobra_blocks_enqueue_theme_css', 20 );

/**
 * Print CSS for blocks rendered after the head (classic themes)
 */
function dobra_blocks_print_late_theme_css() {
	$css = dobra_blocks_flush_theme_queue();
	if ( '' !== $css ) {
		echo "<style id=\"dobra-blocks-late-themes\">\n" . $css . "</style>\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- values pass dobra_blocks_css_safe().
	}
}
add_action( 'wp_footer', 'dobra_blocks_print_late_theme_css', 20 );
