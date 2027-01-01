<?php
/**
 * Example pages
 *
 * One draft page per block with complex examples in the themes that come with the plugin, in
 * English only. They are created once per site: a page the person deletes stays deleted until
 * they ask for it again in Settings > Dobra Blocks. When the plugin brings newer examples, the same
 * place offers them as new pages; pages that exist are never changed. Texts and blocks come
 * from examples/pages.json, written by tools/build-examples.mjs, which also writes the
 * blocks that preview themes, one file per language.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Raise it when the example pages change enough to offer them again to sites that have older ones
define( 'DOBRA_BLOCKS_EXAMPLES_EDITION', 3 );

/**
 * Read one file of examples/
 *
 * @param string $name File name without extension.
 * @return array Empty when the file cannot be read.
 */
function dobra_blocks_read_examples( $name ) {
	$file = DOBRA_BLOCKS_PLUGIN_DIR . "examples/{$name}.json";
	$data = is_readable( $file ) ? file_get_contents( $file ) : ''; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- local file.
	$data = json_decode( str_replace( '%images%', DOBRA_BLOCKS_PLUGIN_URL . 'images', $data ), true );
	return is_array( $data ) ? $data : array();
}

/**
 * The block that previews the themes of each block type, translated
 *
 * @return array Content by block type.
 */
function dobra_blocks_get_example_samples() {
	$texts = array(
		'When do you open?'                    => __( 'When do you open?', 'dobra-blocks' ),
		'From Monday to Friday, from 9 to 18.' => __( 'From Monday to Friday, from 9 to 18.', 'dobra-blocks' ),
		'Before'                               => __( 'Before', 'dobra-blocks' ),
		'Bring your documents.'                => __( 'Bring your documents.', 'dobra-blocks' ),
		'During'                               => __( 'During', 'dobra-blocks' ),
		'It takes half an hour.'               => __( 'It takes half an hour.', 'dobra-blocks' ),
		'After'                                => __( 'After', 'dobra-blocks' ),
		'We send you the results.'             => __( 'We send you the results.', 'dobra-blocks' ),
		'On this page'                         => __( 'On this page', 'dobra-blocks' ),
		'Before the visit'                     => __( 'Before the visit', 'dobra-blocks' ),
		'Documents'                            => __( 'Documents', 'dobra-blocks' ),
		'On the day'                           => __( 'On the day', 'dobra-blocks' ),
	);
	$swap  = array();
	foreach ( $texts as $english => $translated ) {
		// The same text can be in the HTML, in one of its attributes and in the data of the block
		$swap[ ">{$english}<" ]    = '>' . esc_html( $translated ) . '<';
		$swap[ "=\"{$english}\"" ] = '="' . esc_attr( $translated ) . '"';
		$swap[ ":\"{$english}\"" ] = ':' . wp_json_encode( $translated, JSON_HEX_TAG | JSON_HEX_AMP );
	}
	return array_map(
		function ( $content ) use ( $swap ) {
			return strtr( $content, $swap );
		},
		dobra_blocks_read_examples( 'samples' )
	);
}

/**
 * Example pages that exist, trash not included
 *
 * @return array Page ids by block type.
 */
function dobra_blocks_find_example_pages() {
	$found = array();
	$pages = get_posts(
		array(
			'post_type'   => 'page',
			'post_status' => array( 'draft', 'publish', 'private', 'pending', 'future' ),
			'meta_key'    => '_dobra_blocks_example', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- one admin screen.
			'numberposts' => -1,
			'orderby'     => 'ID',
			'order'       => 'ASC',
		)
	);
	foreach ( $pages as $page ) {
		$found[ get_post_meta( $page->ID, '_dobra_blocks_example', true ) ] = $page->ID;
	}
	return $found;
}

/**
 * Whether an example page has the examples of this version of the plugin
 *
 * @param int $page_id Page.
 * @return bool
 */
function dobra_blocks_is_current_example( $page_id ) {
	return (int) get_post_meta( $page_id, '_dobra_blocks_example_edition', true ) >= DOBRA_BLOCKS_EXAMPLES_EDITION;
}

/**
 * Create the example pages that do not exist, or exist only with older examples. The older
 * pages stay as they are: the person may have changed them.
 *
 * @return int Number of pages created
 */
function dobra_blocks_create_example_pages() {
	$current = array_filter( dobra_blocks_find_example_pages(), 'dobra_blocks_is_current_example' );
	$missing = array_diff_key( dobra_blocks_read_examples( 'pages' ), $current );
	if ( ! $missing ) {
		return 0;
	}

	// The content comes with the plugin, and the filters for people who may not write HTML
	// would remove the variables and icons of the blocks
	$filtered = has_filter( 'content_save_pre', 'wp_filter_post_kses' );
	if ( $filtered ) {
		kses_remove_filters();
	}
	$created = 0;
	foreach ( $missing as $block_type => $page ) {
		if ( DOBRA_BLOCKS_EDITION === 'native' ) {
			$page['content'] = dobra_blocks_convert_content( $page['content'] )['content'];
		}
		$id = wp_insert_post(
			wp_slash(
				array(
					'post_type'    => 'page',
					'post_status'  => 'draft',
					'post_title'   => $page['title'],
					'post_content' => $page['content'],
					'meta_input'   => array(
						'_dobra_blocks_example'         => $block_type,
						'_dobra_blocks_example_edition' => DOBRA_BLOCKS_EXAMPLES_EDITION,
					),
				)
			)
		);
		if ( $id && ! is_wp_error( $id ) ) {
			++$created;
		}
	}
	if ( $filtered ) {
		kses_init_filters();
	}
	return $created;
}

/**
 * Create the pages on the first visit to the dashboard after installing or updating
 */
function dobra_blocks_create_examples_once() {
	if ( wp_doing_ajax() || get_option( 'dobra_blocks_examples_created' ) || ! current_user_can( 'activate_plugins' ) ) {
		return;
	}
	// add_option() fails when another request was faster, so the pages are never doubled
	if ( add_option( 'dobra_blocks_examples_created', DOBRA_BLOCKS_VERSION ) && dobra_blocks_create_example_pages() ) {
		set_transient( 'dobra_blocks_examples_notice', get_current_user_id(), DAY_IN_SECONDS );
	}
}
add_action( 'admin_init', 'dobra_blocks_create_examples_once', 20 );

/**
 * Create the missing or newer pages, from the button in the settings
 */
function dobra_blocks_handle_create_examples() {
	check_admin_referer( 'dobra_blocks_create_examples' );
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You are not allowed to create the example pages.', 'dobra-blocks' ), '', array( 'response' => 403 ) );
	}
	if ( dobra_blocks_create_example_pages() ) {
		set_transient( 'dobra_blocks_examples_notice', get_current_user_id(), DAY_IN_SECONDS );
	}
	wp_safe_redirect( dobra_blocks_settings_url() );
	exit;
}
add_action( 'admin_post_dobra_blocks_create_examples', 'dobra_blocks_handle_create_examples' );

/**
 * Links to edit the example pages
 *
 * @return string HTML, empty when there are none.
 */
function dobra_blocks_example_links() {
	$labels = array(
		'accordion' => __( 'Accordion', 'dobra-blocks' ),
		'tabs'      => __( 'Tabs', 'dobra-blocks' ),
		'toc'       => __( 'Table of Contents', 'dobra-blocks' ),
	);
	$pages  = dobra_blocks_find_example_pages();
	$links  = array();
	foreach ( $labels as $block_type => $label ) {
		if ( isset( $pages[ $block_type ] ) ) {
			$links[] = sprintf( '<a href="%s">%s</a>', esc_url( get_edit_post_link( $pages[ $block_type ] ) ), esc_html( $label ) );
		}
	}
	return implode( ' | ', $links );
}

/**
 * Say once where the pages are
 */
function dobra_blocks_examples_notice() {
	if ( (int) get_transient( 'dobra_blocks_examples_notice' ) !== get_current_user_id() ) {
		return;
	}
	delete_transient( 'dobra_blocks_examples_notice' );
	$links = dobra_blocks_example_links();
	if ( $links ) {
		printf(
			'<div class="notice notice-success is-dismissible"><p>%s %s</p></div>',
			esc_html__( 'Dobra Blocks created draft pages with examples. Visitors cannot see them.', 'dobra-blocks' ),
			$links // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
		);
	}
}
add_action( 'admin_notices', 'dobra_blocks_examples_notice' );

/**
 * Their part of the settings screen
 */
function dobra_blocks_render_examples_settings() {
	echo '<h2>' . esc_html__( 'Example pages', 'dobra-blocks' ) . '</h2>';
	$links = dobra_blocks_example_links();
	if ( $links ) {
		echo '<p>' . $links . '</p>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
	}
	$pages = dobra_blocks_find_example_pages();
	$older = count( array_filter( $pages, 'dobra_blocks_is_current_example' ) ) < count( $pages );
	if ( $older || count( $pages ) < 3 ) {
		printf(
			'<p><a class="button" href="%s">%s</a></p>',
			esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=dobra_blocks_create_examples' ), 'dobra_blocks_create_examples' ) ),
			$older ? esc_html__( 'Create the new example pages', 'dobra-blocks' ) : esc_html__( 'Create the missing example pages', 'dobra-blocks' )
		);
	}
	if ( $older ) {
		echo '<p class="description">' . esc_html__( 'This version has new examples. They are created as new drafts; the example pages you already have are not changed.', 'dobra-blocks' ) . '</p>';
	}
	echo '<p class="description">' . esc_html__( 'Draft pages with complex examples of each block. Visitors cannot see them.', 'dobra-blocks' ) . '</p>';
}
