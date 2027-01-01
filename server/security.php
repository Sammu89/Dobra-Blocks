<?php
/**
 * Security Functions
 *
 * REST API nonce verification and security utilities.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Verify REST API nonce for write operations
 *
 * This protects against CSRF attacks by ensuring requests
 * include a valid WordPress nonce.
 *
 * @param WP_REST_Request $request Request object.
 * @return bool|WP_Error True if valid, WP_Error if invalid.
 */
function dobra_blocks_verify_rest_nonce( $request ) {
	// Skip GET requests (read-only operations).
	if ( $request->get_method() === 'GET' ) {
		return true;
	}

	// Get nonce from request header.
	$nonce = $request->get_header( 'X-WP-Nonce' );

	// Check if nonce exists.
	if ( empty( $nonce ) ) {
		return new WP_Error(
			'missing_nonce',
			__( 'Missing security token. Please refresh the page and try again.', 'dobra-blocks' ),
			array( 'status' => 403 )
		);
	}

	// Verify nonce.
	if ( ! wp_verify_nonce( $nonce, 'wp_rest' ) ) {
		return new WP_Error(
			'invalid_nonce',
			__( 'Security token is invalid. Please refresh the page and try again.', 'dobra-blocks' ),
			array( 'status' => 403 )
		);
	}

	return true;
}

/**
 * Add nonce verification to REST API requests
 *
 * Hooks into WordPress REST API to verify nonces before
 * processing requests to our endpoints.
 *
 * @param mixed           $result  Response to replace the requested version with.
 * @param WP_REST_Server  $server  Server instance.
 * @param WP_REST_Request $request Request used to generate the response.
 * @return mixed Response or WP_Error.
 */
function dobra_blocks_rest_nonce_check( $result, $server, $request ) {
	$route = $request->get_route();

	// Only check our plugin's endpoints.
	if ( strpos( $route, '/dobra-blocks/v1/' ) === false ) {
		return $result;
	}

	// Verify nonce.
	$nonce_check = dobra_blocks_verify_rest_nonce( $request );

	if ( is_wp_error( $nonce_check ) ) {
		return $nonce_check;
	}

	return $result;
}
add_filter( 'rest_pre_dispatch', 'dobra_blocks_rest_nonce_check', 10, 3 );

/**
 * Keep shadows and transparent colors in posts of people who cannot save any HTML
 *
 * WordPress drops from their posts every declaration with a parenthesis it does not expect,
 * and "0px 8px 12px rgba(0,0,0,0.2)" is one. Only the variables of these blocks, and only
 * color functions made of numbers.
 *
 * @param bool   $allow Whether WordPress keeps the declaration.
 * @param string $css   Declaration, without the functions WordPress knows.
 * @return bool
 */
function dobra_blocks_allow_color_functions( $allow, $css ) {
	if ( $allow || ! preg_match( '/^\s*--(accordion|tabs?|toc)-[\w-]+\s*:/', $css ) ) {
		return $allow;
	}
	$rest = preg_replace( '/\b(?:rgb|hsl)a?\([\d\s.,%\/]*\)/i', '', $css );
	$rest = preg_replace( '/\b(?:repeating-)?(?:linear|radial|conic)-gradient\([^()]*\)/i', '', $rest );
	// A color or gradient of the site, with its value as a fallback.
	$rest = preg_replace( '/\bvar\(\s*--wp--preset--[\w-]+\s*(?:,[^()]*)?\)/i', '', $rest );
	// A photo behind the block: only an address of the web.
	$rest = preg_replace( '%^(\s*--(?:accordion|tabs|toc)-box-image\s*:\s*)url\(https?://[^\s()\'"<>\\\\;]*\)$%i', '$1', $rest );
	return ! preg_match( '%[\\\\(&=}]|/\*%', $rest );
}
add_filter( 'safecss_filter_attr_allow_css', 'dobra_blocks_allow_color_functions', 10, 2 );

/**
 * Keep the HTML of the blocks in posts of people who cannot save any HTML
 *
 * WordPress takes from their posts what it does not know, and the editor then says that the
 * block has invalid content. Nothing here can run code or load a file: they are the
 * accessibility attributes of the tabs and the drawings of the Lucide icons.
 *
 * @param array  $tags    Allowed tags and attributes.
 * @param string $context Where the HTML goes.
 * @return array
 */
function dobra_blocks_allow_block_html( $tags, $context ) {
	if ( 'post' !== $context || ! is_array( $tags ) ) {
		return $tags;
	}
	$needed = array(
		'div'    => array( 'aria-orientation', 'hidden' ),
		'nav'    => array( 'hidden' ),
		'button' => array( 'aria-controls', 'aria-expanded', 'aria-selected', 'tabindex' ), // The first two are allowed only in recent versions.
		'svg'    => array( 'xmlns', 'width', 'height', 'viewbox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'class', 'aria-hidden' ),
	);
	$shape  = array( 'd', 'points', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'fill' );
	foreach ( array( 'path', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'rect' ) as $name ) {
		$needed[ $name ] = $shape;
	}
	foreach ( $needed as $tag => $attributes ) {
		$known        = isset( $tags[ $tag ] ) && is_array( $tags[ $tag ] ) ? $tags[ $tag ] : array();
		$tags[ $tag ] = $known + array_fill_keys( $attributes, true );
	}
	return $tags;
}
add_filter( 'wp_kses_allowed_html', 'dobra_blocks_allow_block_html', 10, 2 );
