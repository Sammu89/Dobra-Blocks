<?php
/**
 * Theme storage
 *
 * Saved themes, one list per block type, in three options each:
 * - dobra_blocks_{type}_themes: the themes, by name.
 * - dobra_blocks_{type}_deleted: deleted themes, which can be recovered for 30 days.
 * - dobra_blocks_{type}_redirects: names that posts may still have, and the theme that took
 *   the place of the deleted one ('' for the default look).
 *
 * Posts keep the name a theme had when they were saved. They are never rewritten: renaming
 * leaves the old name in the "aliases" of the theme, and deleting leaves a redirect.
 *
 * @package DobraBlocks
 */

namespace DobraBlocks\ThemeStorage;

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

const BLOCK_TYPES  = array( 'accordion', 'tabs', 'toc' );
const DAYS_TO_KEEP = 30;

/**
 * Option name of the themes of a block type
 *
 * @param string $block_type Block type ('accordion', 'tabs', 'toc').
 * @return string
 */
function get_option_name( $block_type ) {
	return 'dobra_blocks_' . $block_type . '_themes';
}

/**
 * Validate theme name
 *
 * @param string $name Theme name.
 * @return bool|\WP_Error
 */
function validate_theme_name( $name ) {
	if ( '' === $name || null === $name ) {
		return new \WP_Error( 'invalid_name', __( 'Theme name cannot be empty', 'dobra-blocks' ) );
	}
	if ( mb_strlen( $name ) > 50 ) {
		return new \WP_Error( 'invalid_name', __( 'Theme name cannot exceed 50 characters', 'dobra-blocks' ) );
	}
	// Letters (accents included), numbers, spaces, hyphens, underscores only.
	if ( ! preg_match( '/^[\p{L}\p{M}\p{N}\s\-_]+$/u', $name ) || dobra_blocks_theme_slug( $name ) === '' ) {
		return new \WP_Error(
			'invalid_name',
			__( 'Theme name can only contain letters, numbers, spaces, hyphens, and underscores', 'dobra-blocks' )
		);
	}
	return true;
}

/**
 * Whether a name is taken, by the same name or one with the same CSS class ("Blue 1", "Blue1")
 *
 * @param string $block_type Block type.
 * @param array  $themes     Saved themes.
 * @param string $name       New theme name.
 * @param string $ignore     Theme being renamed.
 * @return bool
 */
function is_name_taken( $block_type, $themes, $name, $ignore = null ) {
	$used = array_keys( $themes );
	foreach ( get_builtin_themes( $block_type ) as $id => $theme ) {
		$used[] = $id;
		$used[] = get_builtin_labels()[ $id ] ?? $id;
	}
	$used[] = __( 'Default', 'dobra-blocks' );
	return has_same_class( $used, $name, $ignore );
}

/**
 * Whether a name, or one with the same CSS class, is in a list
 *
 * @param array  $names  Names.
 * @param string $name   Name to look for.
 * @param string $ignore Name that does not count.
 * @return bool
 */
function has_same_class( $names, $name, $ignore = null ) {
	$slug = strtolower( dobra_blocks_theme_slug( $name ) );
	foreach ( $names as $existing ) {
		if ( (string) $existing !== $ignore && strtolower( dobra_blocks_theme_slug( $existing ) ) === $slug ) {
			return true;
		}
	}
	return false;
}

/**
 * Validate block type
 *
 * @param string $block_type Block type.
 * @return bool|\WP_Error
 */
function validate_block_type( $block_type ) {
	return in_array( $block_type, BLOCK_TYPES, true )
		? true
		: new \WP_Error( 'invalid_block_type', __( 'Block type must be accordion, tabs, or toc', 'dobra-blocks' ) );
}

/**
 * Validate theme values: scalars, null and lists of them. No values is the default look.
 *
 * @param mixed $values Theme values.
 * @return bool|\WP_Error
 */
function validate_theme_values( $values ) {
	if ( ! is_array( $values ) ) {
		return new \WP_Error( 'invalid_values', __( 'Theme values must be an array', 'dobra-blocks' ) );
	}
	foreach ( $values as $key => $value ) {
		if ( is_array( $value ) ) {
			$nested = validate_theme_values( $value );
			if ( is_wp_error( $nested ) ) {
				return $nested;
			}
		} elseif ( ! is_scalar( $value ) && null !== $value ) {
			return new \WP_Error(
				'invalid_value_type',
				/* translators: %s: Attribute key */
				sprintf( __( 'Invalid value type for attribute "%s". Only strings, numbers, booleans, null, and arrays are allowed.', 'dobra-blocks' ), $key )
			);
		}
	}
	return true;
}

/**
 * First error of several checks
 *
 * @param mixed ...$checks Results of the functions above.
 * @return \WP_Error|null
 */
function first_error( ...$checks ) {
	foreach ( $checks as $check ) {
		if ( is_wp_error( $check ) ) {
			return $check;
		}
	}
	return null;
}

/**
 * Error for a theme that does not exist
 *
 * @param string $name Theme name.
 * @return \WP_Error
 */
function not_found( $name ) {
	return new \WP_Error(
		'theme_not_found',
		/* translators: %s: Theme name */
		sprintf( __( 'Theme "%s" not found', 'dobra-blocks' ), $name ),
		array( 'status' => 404 )
	);
}

/**
 * Error for a change to a theme of the plugin, or to the default look
 *
 * @return \WP_Error
 */
function read_only() {
	return new \WP_Error(
		'theme_read_only',
		__( 'This theme comes with the plugin and cannot be changed. Save your changes as a new theme.', 'dobra-blocks' ),
		array( 'status' => 403 )
	);
}

/**
 * Error for a name that exists
 *
 * @param string $name Theme name.
 * @return \WP_Error
 */
function duplicate( $name ) {
	return new \WP_Error(
		'duplicate_theme',
		/* translators: %s: Theme name */
		sprintf( __( 'Theme "%s" already exists', 'dobra-blocks' ), $name ),
		array( 'status' => 409 )
	);
}

/**
 * Themes saved for a block type
 *
 * @param string $block_type Block type.
 * @return array Themes by name.
 */
function get_block_themes( $block_type ) {
	$themes = array();
	foreach ( (array) get_option( get_option_name( $block_type ), array() ) as $name => $theme ) {
		if ( is_array( $theme ) && is_array( $theme['values'] ?? null ) ) {
			$themes[ $name ] = array( 'name' => (string) $name ) + $theme;
		}
	}
	return $themes;
}

/**
 * Save the themes of a block type
 *
 * @param string $block_type Block type.
 * @param array  $themes     Themes by name.
 */
function save_themes( $block_type, $themes ) {
	update_option( get_option_name( $block_type ), $themes, false );
}

/**
 * Names whose theme was deleted
 *
 * @param string $block_type Block type.
 * @return array Theme that took the place, by old name.
 */
function get_redirects( $block_type ) {
	return (array) get_option( "dobra_blocks_{$block_type}_redirects", array() );
}

/**
 * Save them
 *
 * @param string $block_type Block type.
 * @param array  $redirects  Theme by old name.
 */
function save_redirects( $block_type, $redirects ) {
	update_option( "dobra_blocks_{$block_type}_redirects", $redirects, false );
}

/**
 * Deleted themes that can still be recovered
 *
 * @param string $block_type Block type.
 * @return array Themes by name, with the time in "deleted".
 */
function get_deleted_themes( $block_type ) {
	return array_filter(
		(array) get_option( "dobra_blocks_{$block_type}_deleted", array() ),
		function ( $theme ) {
			return ( $theme['deleted'] ?? 0 ) > time() - DAYS_TO_KEEP * DAY_IN_SECONDS;
		}
	);
}

/**
 * Save them, without the expired ones
 *
 * @param string $block_type Block type.
 * @param array  $themes     Themes by name.
 */
function save_deleted_themes( $block_type, $themes ) {
	update_option( "dobra_blocks_{$block_type}_deleted", $themes, false );
}

/**
 * Every name posts may have for a theme
 *
 * @param string $name  Current name.
 * @param array  $theme Theme.
 * @return string[]
 */
function get_all_names( $name, $theme ) {
	return array_map( 'strval', array_merge( array( $name ), $theme['aliases'] ?? array() ) );
}

/**
 * The theme a name saved in a post stands for today
 *
 * @param string $block_type Block type.
 * @param string $name       Name as saved in the block.
 * @return array|null Theme, or null for the default look.
 */
function resolve_theme( $block_type, $name ) {
	$themes = null;
	// A replacement can be replaced later. The limit stops circles.
	for ( $step = 0; $step < 20 && '' !== (string) $name; $step++ ) {
		if ( is_builtin( $name ) ) {
			return get_builtin_themes( $block_type )[ $name ] ?? null;
		}
		$themes = $themes ?? get_block_themes( $block_type );
		if ( isset( $themes[ $name ] ) ) {
			return $themes[ $name ];
		}
		foreach ( $themes as $theme ) {
			if ( in_array( (string) $name, $theme['aliases'] ?? array(), true ) ) {
				return $theme;
			}
		}
		$name = get_redirects( $block_type )[ $name ] ?? '';
	}
	return null;
}

/**
 * Everything the editor can choose from
 *
 * The editor follows a renamed or replaced theme through its aliases.
 *
 * @param string $block_type Block type.
 * @return array Themes of the plugin and saved themes, by id.
 */
function get_all_themes( $block_type ) {
	$themes = get_listed_builtin_themes( $block_type );
	foreach ( get_block_themes( $block_type ) as $name => $theme ) {
		unset( $theme['previous'] );
		$themes[ $name ] = $theme;
	}
	foreach ( array_keys( get_redirects( $block_type ) ) as $old_name ) {
		$target = resolve_theme( $block_type, $old_name );
		if ( $target ) {
			$themes[ $target['name'] ]['aliases'][] = (string) $old_name;
		}
	}
	return $themes;
}

/**
 * Take a name for a new or renamed theme
 *
 * Posts saved before a theme was renamed or deleted still have its old name. A new theme with
 * that name would change them without anyone asking.
 *
 * @param string $block_type Block type.
 * @param array  $themes     Saved themes, changed when an old name is free again.
 * @param string $name       New name.
 * @param string $own        Theme being renamed, which can have its old names back.
 * @return bool|\WP_Error
 */
function claim_name( $block_type, &$themes, $name, $own = null ) {
	if ( is_name_taken( $block_type, $themes, $name, $own ) ) {
		return duplicate( $name );
	}
	$redirects = get_redirects( $block_type );
	$owners    = array();
	foreach ( $themes as $owner => $theme ) {
		if ( (string) $owner !== (string) $own && in_array( $name, $theme['aliases'] ?? array(), true ) ) {
			$owners[] = $owner;
		}
	}
	if ( ! $owners && ! isset( $redirects[ $name ] ) ) {
		return true;
	}
	if ( is_name_in_posts( $block_type, $name ) ) {
		return new \WP_Error(
			'name_in_posts',
			/* translators: %s: Theme name */
			sprintf( __( 'Some pages still have the name "%s" from a theme that was renamed or deleted. Choose another name, or they would change too.', 'dobra-blocks' ), $name ),
			array( 'status' => 409 )
		);
	}
	foreach ( $owners as $owner ) {
		$themes[ $owner ]['aliases'] = array_values( array_diff( $themes[ $owner ]['aliases'], array( $name ) ) );
	}
	if ( isset( $redirects[ $name ] ) ) {
		unset( $redirects[ $name ] );
		save_redirects( $block_type, $redirects );
	}
	return true;
}

/**
 * Create a new theme
 *
 * @param string $block_type Block type.
 * @param string $name       Theme name (must be unique).
 * @param array  $values     Options that differ from the defaults.
 * @return array|\WP_Error Created theme
 */
function create_block_theme( $block_type, $name, $values ) {
	$error = first_error( validate_block_type( $block_type ), validate_theme_name( $name ), validate_theme_values( $values ) );
	if ( $error ) {
		return $error;
	}
	$themes  = get_block_themes( $block_type );
	$claimed = claim_name( $block_type, $themes, $name );
	if ( is_wp_error( $claimed ) ) {
		return $claimed;
	}

	$themes[ $name ] = array(
		'name'     => $name,
		'values'   => $values,
		'created'  => current_time( 'mysql' ),
		'modified' => current_time( 'mysql' ),
	);
	save_themes( $block_type, $themes );
	return $themes[ $name ];
}

/**
 * Update an existing theme, keeping its values of before for one step back
 *
 * @param string $block_type Block type.
 * @param string $name       Theme name.
 * @param array  $values     New values.
 * @return array|\WP_Error Updated theme
 */
function update_block_theme( $block_type, $name, $values ) {
	if ( '' === (string) $name || is_builtin( $name ) ) {
		return read_only();
	}
	$error = first_error( validate_block_type( $block_type ), validate_theme_values( $values ) );
	if ( $error ) {
		return $error;
	}
	$themes = get_block_themes( $block_type );
	if ( ! isset( $themes[ $name ] ) ) {
		return not_found( $name );
	}

	$theme             = $themes[ $name ];
	$theme['previous'] = $theme['values'];
	$theme['values']   = $values;
	$theme['modified'] = current_time( 'mysql' );
	$themes[ $name ]   = $theme;
	save_themes( $block_type, $themes );

	unset( $theme['previous'] );
	return $theme;
}

/**
 * Delete a theme. It can be recovered for 30 days.
 *
 * @param string $block_type  Block type.
 * @param string $name        Theme name.
 * @param string $replacement Theme its blocks use from now on, '' for the default look.
 * @return bool|\WP_Error
 */
function delete_block_theme( $block_type, $name, $replacement = '' ) {
	if ( '' === (string) $name || is_builtin( $name ) ) {
		return read_only();
	}
	$error = first_error( validate_block_type( $block_type ) );
	if ( $error ) {
		return $error;
	}
	$themes = get_block_themes( $block_type );
	if ( ! isset( $themes[ $name ] ) ) {
		return not_found( $name );
	}
	$available = $themes + get_builtin_themes( $block_type );
	if ( '' !== $replacement && ( $replacement === $name || ! isset( $available[ $replacement ] ) ) ) {
		return not_found( $replacement );
	}

	$theme            = $themes[ $name ];
	$theme['deleted'] = time();
	save_deleted_themes( $block_type, array( $name => $theme ) + get_deleted_themes( $block_type ) );
	save_redirects(
		$block_type,
		array_fill_keys( get_all_names( $name, $theme ), $replacement ) + get_redirects( $block_type )
	);
	unset( $themes[ $name ] );
	save_themes( $block_type, $themes );
	return true;
}

/**
 * Recover a deleted theme. The pages that had it get it back.
 *
 * @param string $block_type Block type.
 * @param string $name       Theme name.
 * @return array|\WP_Error Recovered theme
 */
function restore_block_theme( $block_type, $name ) {
	$error = first_error( validate_block_type( $block_type ) );
	if ( $error ) {
		return $error;
	}
	$deleted = get_deleted_themes( $block_type );
	if ( ! isset( $deleted[ $name ] ) ) {
		return not_found( $name );
	}
	$themes = get_block_themes( $block_type );
	// It may have the name of a theme that came with a later version of the plugin.
	if ( has_same_class( array_keys( $themes ), $name ) ) {
		return duplicate( $name );
	}

	$theme = $deleted[ $name ];
	unset( $theme['deleted'], $deleted[ $name ] );
	// Old names another theme took meanwhile stay with it.
	$theme['aliases'] = array_values(
		array_filter(
			$theme['aliases'] ?? array(),
			function ( $alias ) use ( $themes ) {
				return ! isset( $themes[ $alias ] );
			}
		)
	);
	$themes[ $name ]  = $theme;
	save_themes( $block_type, $themes );
	save_redirects( $block_type, array_diff_key( get_redirects( $block_type ), array_flip( get_all_names( $name, $theme ) ) ) );
	save_deleted_themes( $block_type, $deleted );
	return $theme;
}

/**
 * Rename a theme
 *
 * @param string $block_type Block type.
 * @param string $old_name   Current theme name.
 * @param string $new_name   New theme name.
 * @return array|\WP_Error Renamed theme
 */
function rename_block_theme( $block_type, $old_name, $new_name ) {
	if ( '' === (string) $old_name || is_builtin( $old_name ) ) {
		return read_only();
	}
	$error = first_error( validate_block_type( $block_type ), validate_theme_name( $new_name ) );
	if ( $error ) {
		return $error;
	}
	$themes = get_block_themes( $block_type );
	if ( ! isset( $themes[ $old_name ] ) ) {
		return not_found( $old_name );
	}
	if ( $old_name === $new_name ) {
		return $themes[ $old_name ];
	}
	$claimed = claim_name( $block_type, $themes, $new_name, $old_name );
	if ( is_wp_error( $claimed ) ) {
		return $claimed;
	}

	// Published posts still carry the old name; keep it so they find the theme.
	$theme            = $themes[ $old_name ];
	$theme['name']    = $new_name;
	$theme['aliases'] = array_values( array_diff( array_unique( get_all_names( $old_name, $theme ) ), array( $new_name ) ) );
	unset( $themes[ $old_name ] );
	$themes[ $new_name ] = $theme;
	save_themes( $block_type, $themes );
	return $theme;
}
