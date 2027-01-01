<?php
/**
 * Theme REST API Endpoints
 *
 * Registers REST API routes for theme CRUD operations
 * All endpoints require 'edit_posts' capability
 *
 * @package DobraBlocks
 */

namespace DobraBlocks\ThemeRestAPI;

use DobraBlocks\ThemeStorage;

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

/**
 * Register REST API routes
 */
function register_routes() {
	// Base namespace for all routes.
	$namespace = 'dobra-blocks/v1';

	// GET /themes/{blockType} - Get all themes.
	register_rest_route(
		$namespace,
		'/themes/(?P<blockType>accordion|tabs|toc)',
		array(
			'methods'             => 'GET',
			'callback'            => __NAMESPACE__ . '\\get_themes_handler',
			'permission_callback' => __NAMESPACE__ . '\\check_permissions',
			'args'                => array(
				'blockType' => array(
					'required'          => true,
					'validate_callback' => function ( $param ) {
						return in_array( $param, array( 'accordion', 'tabs', 'toc' ), true );
					},
				),
			),
		)
	);

	// POST /themes - Create new theme.
	register_rest_route(
		$namespace,
		'/themes',
		array(
			'methods'             => 'POST',
			'callback'            => __NAMESPACE__ . '\\create_theme_handler',
			'permission_callback' => __NAMESPACE__ . '\\check_permissions',
			'args'                => array(
				'blockType' => array(
					'required'          => true,
					'validate_callback' => function ( $param ) {
						return in_array( $param, array( 'accordion', 'tabs', 'toc' ), true );
					},
				),
				'name'      => array(
					'required'          => true,
					'sanitize_callback' => 'sanitize_text_field',
				),
				'values'    => array(
					'required'          => true,
					'validate_callback' => function ( $param ) {
						return is_array( $param );
					},
				),
			),
		)
	);

	// PUT/DELETE /themes/{blockType}/{name} - Update or Delete theme.
	register_rest_route(
		$namespace,
		'/themes/(?P<blockType>accordion|tabs|toc)/(?P<name>[^/]+)',
		array(
			array(
				'methods'             => 'PUT',
				'callback'            => __NAMESPACE__ . '\\update_theme_handler',
				'permission_callback' => __NAMESPACE__ . '\\check_permissions',
				'args'                => array(
					'blockType' => array(
						'required'          => true,
						'validate_callback' => function ( $param ) {
							return in_array( $param, array( 'accordion', 'tabs', 'toc' ), true );
						},
					),
					'name'      => array(
						'required' => true,
					),
					'values'    => array(
						'required'          => true,
						'validate_callback' => function ( $param ) {
							return is_array( $param );
						},
					),
				),
			),
			array(
				'methods'             => 'DELETE',
				'callback'            => __NAMESPACE__ . '\\delete_theme_handler',
				'permission_callback' => __NAMESPACE__ . '\\check_permissions',
				'args'                => array(
					'blockType'   => array(
						'required'          => true,
						'validate_callback' => function ( $param ) {
							return in_array( $param, array( 'accordion', 'tabs', 'toc' ), true );
						},
					),
					'name'        => array(
						'required' => true,
					),
					'replacement' => array(
						'default'           => '',
						'sanitize_callback' => 'sanitize_text_field',
					),
				),
			),
		)
	);

	// GET /themes/{blockType}/{name}/usage - Number of places a change to the theme reaches.
	register_rest_route(
		$namespace,
		'/themes/(?P<blockType>accordion|tabs|toc)/(?P<name>[^/]+)/usage',
		array(
			'methods'             => 'GET',
			'callback'            => __NAMESPACE__ . '\\get_usage_handler',
			'permission_callback' => __NAMESPACE__ . '\\can_manage_themes',
			'args'                => array(
				'post' => array(
					'type'    => 'integer',
					'default' => 0,
				),
			),
		)
	);

	// POST /themes/{blockType}/{name}/restore - Recover a deleted theme.
	register_rest_route(
		$namespace,
		'/themes/(?P<blockType>accordion|tabs|toc)/(?P<name>[^/]+)/restore',
		array(
			'methods'             => 'POST',
			'callback'            => __NAMESPACE__ . '\\restore_theme_handler',
			'permission_callback' => __NAMESPACE__ . '\\can_manage_themes',
		)
	);

	// POST /themes/import - Create a theme from a file.
	register_rest_route(
		$namespace,
		'/themes/import',
		array(
			'methods'             => 'POST',
			'callback'            => __NAMESPACE__ . '\\import_theme_handler',
			'permission_callback' => __NAMESPACE__ . '\\can_manage_themes',
			'args'                => array(
				'file' => array( 'required' => true ),
			),
		)
	);

	// POST /hidden-themes/{blockType} - Take themes of the plugin out of the lists, or bring them back.
	register_rest_route(
		$namespace,
		'/hidden-themes/(?P<blockType>accordion|tabs|toc)',
		array(
			'methods'             => 'POST',
			'callback'            => __NAMESPACE__ . '\\hide_themes_handler',
			'permission_callback' => __NAMESPACE__ . '\\can_manage_themes',
			'args'                => array(
				'names'  => array(
					'type'     => 'array',
					'items'    => array( 'type' => 'string' ),
					'required' => true,
				),
				'hidden' => array(
					'type'     => 'boolean',
					'required' => true,
				),
			),
		)
	);

	// GET /theme-screen - Everything the themes screen shows.
	register_rest_route(
		$namespace,
		'/theme-screen',
		array(
			'methods'             => 'GET',
			'callback'            => __NAMESPACE__ . '\\get_screen_handler',
			'permission_callback' => __NAMESPACE__ . '\\can_manage_themes',
		)
	);

	// POST /themes/{blockType}/{name}/rename - Rename theme.
	register_rest_route(
		$namespace,
		'/themes/(?P<blockType>accordion|tabs|toc)/(?P<name>[^/]+)/rename',
		array(
			'methods'             => 'POST',
			'callback'            => __NAMESPACE__ . '\\rename_theme_handler',
			'permission_callback' => __NAMESPACE__ . '\\check_permissions',
			'args'                => array(
				'blockType' => array(
					'required'          => true,
					'validate_callback' => function ( $param ) {
						return in_array( $param, array( 'accordion', 'tabs', 'toc' ), true );
					},
				),
				'name'      => array(
					'required' => true,
				),
				'newName'   => array(
					'required'          => true,
					'sanitize_callback' => 'sanitize_text_field',
				),
			),
		)
	);
}

add_action( 'rest_api_init', __NAMESPACE__ . '\\register_routes' );

/**
 * Who can create, change and delete themes: editors and above, because it reaches the whole site
 *
 * @return bool
 */
function can_manage_themes() {
	return current_user_can( 'edit_others_posts' );
}

/**
 * Permission callback: who writes posts can use the themes
 *
 * @param \WP_REST_Request $request Request object.
 * @return bool True if user has permission
 */
function check_permissions( $request ) {
	return $request->get_method() === 'GET' ? current_user_can( 'edit_posts' ) : can_manage_themes();
}

/**
 * Response, or the error with the status it asks for
 *
 * @param mixed $result Result of a ThemeStorage function.
 * @return \WP_REST_Response|\WP_Error
 */
function respond( $result ) {
	if ( is_wp_error( $result ) ) {
		$data = $result->get_error_data();
		return new \WP_Error(
			$result->get_error_code(),
			$result->get_error_message(),
			array( 'status' => $data['status'] ?? 400 )
		);
	}
	return rest_ensure_response( $result );
}

/**
 * Theme name in the address
 *
 * With pretty permalinks it arrives still encoded ("My%20theme"). Cleaned only after decoding:
 * sanitize_text_field() removes what is encoded, so it cannot be a sanitize_callback here.
 *
 * @param \WP_REST_Request $request Request object.
 * @return string
 */
function get_name( $request ) {
	return sanitize_text_field( urldecode( $request->get_param( 'name' ) ) );
}

/**
 * GET /themes/{blockType} - All themes for a block type, with the ones of the plugin
 *
 * @param \WP_REST_Request $request Request object.
 * @return \WP_REST_Response
 */
function get_themes_handler( $request ) {
	return rest_ensure_response( (object) ThemeStorage\get_all_themes( $request->get_param( 'blockType' ) ) );
}

/**
 * POST /themes - Create new theme
 *
 * @param \WP_REST_Request $request Request object.
 * @return \WP_REST_Response|\WP_Error Response or error
 */
function create_theme_handler( $request ) {
	return respond(
		ThemeStorage\create_block_theme(
			$request->get_param( 'blockType' ),
			trim( $request->get_param( 'name' ) ),
			$request->get_param( 'values' )
		)
	);
}

/**
 * PUT /themes/{blockType}/{name} - Update theme
 *
 * @param \WP_REST_Request $request Request object.
 * @return \WP_REST_Response|\WP_Error Response or error
 */
function update_theme_handler( $request ) {
	return respond(
		ThemeStorage\update_block_theme( $request->get_param( 'blockType' ), get_name( $request ), $request->get_param( 'values' ) )
	);
}

/**
 * DELETE /themes/{blockType}/{name} - Delete theme
 *
 * @param \WP_REST_Request $request Request object.
 * @return \WP_REST_Response|\WP_Error Response or error
 */
function delete_theme_handler( $request ) {
	return respond(
		ThemeStorage\delete_block_theme( $request->get_param( 'blockType' ), get_name( $request ), $request->get_param( 'replacement' ) )
	);
}

/**
 * POST /themes/{blockType}/{name}/rename - Rename theme
 *
 * @param \WP_REST_Request $request Request object.
 * @return \WP_REST_Response|\WP_Error Response or error
 */
function rename_theme_handler( $request ) {
	return respond(
		ThemeStorage\rename_block_theme( $request->get_param( 'blockType' ), get_name( $request ), trim( $request->get_param( 'newName' ) ) )
	);
}

/**
 * POST /themes/{blockType}/{name}/restore - Recover a deleted theme
 *
 * @param \WP_REST_Request $request Request object.
 * @return \WP_REST_Response|\WP_Error Response or error
 */
function restore_theme_handler( $request ) {
	return respond( ThemeStorage\restore_block_theme( $request->get_param( 'blockType' ), get_name( $request ) ) );
}

/**
 * POST /themes/import - Create a theme from a file
 *
 * @param \WP_REST_Request $request Request object.
 * @return \WP_REST_Response|\WP_Error Response or error
 */
function import_theme_handler( $request ) {
	return respond( ThemeStorage\import_theme( $request->get_param( 'file' ) ) );
}

/**
 * POST /hidden-themes/{blockType} - Take themes of the plugin out of the lists, or bring them back
 *
 * @param \WP_REST_Request $request Request object.
 * @return \WP_REST_Response|\WP_Error Hidden theme ids or error
 */
function hide_themes_handler( $request ) {
	return respond(
		ThemeStorage\set_hidden_themes( $request->get_param( 'blockType' ), $request->get_param( 'names' ), $request->get_param( 'hidden' ) )
	);
}

/**
 * GET /themes/{blockType}/{name}/usage - Number of places a change to the theme reaches
 *
 * @param \WP_REST_Request $request Request object.
 * @return \WP_REST_Response { pages, shared }
 */
function get_usage_handler( $request ) {
	$usage = ThemeStorage\get_usage( $request->get_param( 'blockType' ) )[ get_name( $request ) ] ?? array();
	$pages = $usage['pages'] ?? array();
	// The post being edited, which can have changes that are not saved yet.
	unset( $pages[ $request->get_param( 'post' ) ] );
	return rest_ensure_response(
		array(
			'pages'  => count( $pages ),
			'shared' => $usage['shared'] ?? 0,
		)
	);
}

/**
 * GET /theme-screen - Everything the themes screen shows
 *
 * @return \WP_REST_Response Per block type: themes and deleted.
 */
function get_screen_handler() {
	$places = ThemeStorage\scan_site();
	$screen = array();
	foreach ( ThemeStorage\BLOCK_TYPES as $block_type ) {
		$usage  = ThemeStorage\get_usage( $block_type, $places );
		$themes = array();
		foreach ( ThemeStorage\get_block_themes( $block_type ) + ThemeStorage\get_listed_builtin_themes( $block_type ) as $name => $theme ) {
			$pages = $usage[ $name ]['pages'] ?? array();
			$links = array();
			foreach ( array_slice( $pages, 0, 50, true ) as $id => $title ) {
				$links[] = array(
					'title' => '' === $title ? __( '(no title)', 'dobra-blocks' ) : $title,
					'link'  => (string) get_edit_post_link( $id, 'raw' ),
				);
			}
			$themes[] = array(
				'label'     => $theme['label'] ?? $theme['name'],
				'pageCount' => count( $pages ),
				'pages'     => $links,
				'shared'    => $usage[ $name ]['shared'] ?? 0,
				'values'    => (object) $theme['values'],
				'previous'  => isset( $theme['previous'] ) ? (object) $theme['previous'] : null,
			) + $theme;
		}
		$deleted = array();
		foreach ( ThemeStorage\get_deleted_themes( $block_type ) as $name => $theme ) {
			$deleted[] = array(
				'name'  => (string) $name,
				'until' => wp_date( get_option( 'date_format' ), $theme['deleted'] + ThemeStorage\DAYS_TO_KEEP * DAY_IN_SECONDS ),
			);
		}
		$screen[ $block_type ] = compact( 'themes', 'deleted' );
	}
	return rest_ensure_response( $screen );
}
