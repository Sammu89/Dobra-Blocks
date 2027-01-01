<?php
/**
 * Import of themes
 *
 * The file can come from anyone, so nothing of it is trusted: only options this version
 * knows, with values they can have, are kept. The screen writes the files
 * (shared/themes-screen/files.js).
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

namespace DobraBlocks\ThemeStorage;

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

// Fonts every device has, or something close to them.
const COMMON_FONTS = array( 'inherit', 'serif', 'sans-serif', 'monospace', 'system-ui', '-apple-system', 'arial', 'helvetica', 'georgia', 'palatino linotype', 'palatino', 'times new roman', 'courier new', 'verdana', 'trebuchet ms', 'tahoma' );

/**
 * Import one file
 *
 * @param mixed $file Content of the file.
 * @return array|\WP_Error { theme, blockType, skipped: options left out, fonts: fonts the site does not have }
 */
function import_theme( $file ) {
	if ( ! is_array( $file ) || ( $file['plugin'] ?? '' ) !== 'dobra-blocks' || ! is_array( $file['values'] ?? null ) || ! is_string( $file['name'] ?? null ) ) {
		return new \WP_Error( 'invalid_file', __( 'This file is not a Dobra Blocks theme.', 'dobra-blocks' ), array( 'status' => 400 ) );
	}
	if ( (int) ( $file['format'] ?? 0 ) !== 1 ) {
		return new \WP_Error( 'newer_file', __( 'This theme was made with a newer version of Dobra Blocks. Update the plugin first.', 'dobra-blocks' ), array( 'status' => 400 ) );
	}
	$block_type = $file['blockType'] ?? '';
	$name       = trim( sanitize_text_field( $file['name'] ) );
	$error      = first_error( validate_block_type( $block_type ), validate_theme_name( $name ) );
	if ( $error ) {
		return $error;
	}

	$values  = array();
	$skipped = 0;
	$fonts   = array();
	$options = require DOBRA_BLOCKS_PLUGIN_DIR . 'server/css-defaults/theme-options-generated.php';
	foreach ( $file['values'] as $option_name => $value ) {
		$option = $options[ $block_type ][ $option_name ] ?? null;
		if ( ! $option || ! is_valid_value( $value, $option ) ) {
			++$skipped;
		} elseif ( ( $option['control'] ?? '' ) === 'FontFamilyControl' && ! has_font( $value ) ) {
			$fonts[] = trim( explode( ',', $value )[0], " \"'" );
		} else {
			$values[ $option_name ] = $value;
		}
	}

	// A photo stays on the site it came from. Patches of colour keep the text readable without it.
	if ( ( $values['backdrop'] ?? '' ) === 'photo' && ! isset( $values['backdropImage'] ) ) {
		$values['backdrop'] = 'patches';
	}

	$theme = create_block_theme( $block_type, $name, $values );
	for ( $number = 2; $number < 50; $number++ ) {
		if ( ! is_wp_error( $theme ) || ! in_array( $theme->get_error_code(), array( 'duplicate_theme', 'name_in_posts' ), true ) ) {
			break;
		}
		$theme = create_block_theme( $block_type, mb_substr( $name, 0, 46 ) . " {$number}", $values );
	}
	if ( is_wp_error( $theme ) ) {
		return $theme;
	}
	return array(
		'theme'     => $theme,
		'blockType' => $block_type,
		'skipped'   => $skipped,
		'fonts'     => array_values( array_unique( $fonts ) ),
	);
}

/**
 * Whether an option can have a value
 *
 * @param mixed $value  Value.
 * @param array $option Row of theme-options-generated.php.
 * @return bool
 */
function is_valid_value( $value, $option ) {
	$types = $option['types'];
	if ( ( $option['control'] ?? '' ) === 'IconPicker' ) {
		return is_valid_icon( $value );
	}
	if ( is_array( $value ) ) {
		$is_list = array_values( $value ) === $value;
		return in_array( $is_list ? 'array' : 'object', $types, true ) && is_valid_list( $value, $option );
	}
	if ( is_bool( $value ) ) {
		return in_array( 'boolean', $types, true );
	}
	return in_array( is_string( $value ) ? 'string' : 'number', $types, true ) && is_valid_scalar( $value, $option );
}

/**
 * Text or number that is safe in a stylesheet and cannot load anything from another site
 *
 * @param mixed $value  Value.
 * @param array $option Row of theme-options-generated.php.
 * @return bool
 */
function is_valid_scalar( $value, $option ) {
	if ( is_bool( $value ) ) {
		return true;
	}
	if ( is_int( $value ) || is_float( $value ) ) {
		return is_finite( $value );
	}
	if ( ! is_string( $value ) || strlen( $value ) > 500 || preg_match( '/[<>{};\\\\\x00-\x1f]|\/\*|(?:url|image|image-set|src|expression)\s*\(/i', $value ) ) {
		return false;
	}
	return ! isset( $option['options'] ) || in_array( $value, $option['options'], true );
}

/**
 * Values by side, by screen, or layers of a shadow
 *
 * @param array $values List.
 * @param array $option Row of theme-options-generated.php.
 * @param int   $depth  Levels above.
 * @return bool
 */
function is_valid_list( $values, $option, $depth = 0 ) {
	if ( $depth > 3 || count( $values ) > 20 ) {
		return false;
	}
	foreach ( $values as $key => $value ) {
		if ( ! preg_match( '/^[\w-]{1,40}$/', (string) $key ) ) {
			return false;
		}
		if ( is_array( $value ) ? ! is_valid_list( $value, $option, $depth + 1 ) : ! is_valid_scalar( $value, $option ) ) {
			return false;
		}
	}
	return true;
}

/**
 * Icon of a library, or characters. An image would come from another site.
 *
 * @param mixed $value Icon source.
 * @return bool
 */
function is_valid_icon( $value ) {
	if ( ! is_array( $value ) || ! is_string( $value['value'] ?? null ) || array_diff( array_keys( $value ), array( 'kind', 'value' ) ) ) {
		return false;
	}
	switch ( $value['kind'] ?? '' ) {
		case 'char':
			return mb_strlen( $value['value'] ) <= 10 && ! preg_match( '/[<>&]/', $value['value'] );
		case 'library':
			return (bool) preg_match( '/^(?:dashicons|lucide):[\w-]+$/', $value['value'] );
		default:
			return false;
	}
}

/**
 * Whether the site can show a font
 *
 * @param string $value CSS font-family.
 * @return bool
 */
function has_font( $value ) {
	$get_first = function ( $family ) {
		return strtolower( trim( explode( ',', (string) $family )[0], " \"'" ) );
	};
	$known     = COMMON_FONTS;
	foreach ( (array) wp_get_global_settings( array( 'typography', 'fontFamilies' ) ) as $fonts ) {
		foreach ( (array) $fonts as $font ) {
			$known[] = $get_first( $font['fontFamily'] ?? '' );
			$known[] = 'var(--wp--preset--font-family--' . ( $font['slug'] ?? '' ) . ')';
		}
	}
	return in_array( $get_first( $value ), $known, true );
}
