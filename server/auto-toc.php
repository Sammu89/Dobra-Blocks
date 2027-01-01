<?php
/**
 * Automatic table of contents, without putting the block in each article
 *
 * Settings > Dobra Blocks chooses the kinds of content, the look and the place. Articles that
 * already have the block, or too few headings, stay as they are, and each article can be left
 * out in the editor (shared/editor/AutoToc.js). Nothing is written in the articles.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const DOBRA_BLOCKS_NO_TOC_META = 'dobra_blocks_no_toc';

/* ---------- Settings ---------- */

/**
 * Settings, complete and valid
 *
 * @param mixed $value Saved or sent value.
 * @return array
 */
function dobra_blocks_clean_auto_toc( $value ) {
	$value    = is_array( $value ) ? $value : array();
	$position = $value['position'] ?? '';
	return array(
		'types'        => array_values( array_intersect( array_keys( dobra_blocks_get_auto_toc_types() ), (array) ( $value['types'] ?? array() ) ) ),
		'min_headings' => min( 10, max( 1, (int) ( $value['min_headings'] ?? 3 ) ) ),
		'position'     => in_array( $position, array( 'top', 'paragraph' ), true ) ? $position : 'heading',
		'theme'        => sanitize_text_field( (string) ( $value['theme'] ?? '' ) ),
		// Any text on one line, "<" included: it is escaped where it is printed.
		'title'        => trim( (string) preg_replace( '/[\x00-\x20\x7F]+/', ' ', wp_check_invalid_utf8( (string) ( $value['title'] ?? '' ) ) ) ),
		'collapsed'    => ! empty( $value['collapsed'] ),
	);
}

/**
 * Settings in use
 *
 * @return array
 */
function dobra_blocks_get_auto_toc() {
	return dobra_blocks_clean_auto_toc( get_option( 'dobra_blocks_auto_toc' ) );
}

/**
 * Kinds of content that can have it
 *
 * @return string[] Names by post type.
 */
function dobra_blocks_get_auto_toc_types() {
	$types = array();
	foreach ( get_post_types( array( 'public' => true ), 'objects' ) as $type ) {
		if ( 'attachment' !== $type->name && post_type_supports( $type->name, 'editor' ) ) {
			$types[ $type->name ] = $type->labels->name;
		}
	}
	return $types;
}

/**
 * Register the setting
 */
function dobra_blocks_register_auto_toc_setting() {
	register_setting( DOBRA_BLOCKS_SETTINGS_PAGE, 'dobra_blocks_auto_toc', array( 'sanitize_callback' => 'dobra_blocks_clean_auto_toc' ) );
}
add_action( 'admin_init', 'dobra_blocks_register_auto_toc_setting' );

/**
 * Its part of the settings screen
 */
function dobra_blocks_render_auto_toc_settings() {
	$settings = dobra_blocks_get_auto_toc();
	// Its current name, if it was renamed or replaced.
	$settings['theme'] = \DobraBlocks\ThemeStorage\resolve_theme( 'toc', $settings['theme'] )['name'] ?? '';

	$positions = array(
		'heading'   => __( 'Before the first heading', 'dobra-blocks' ),
		'paragraph' => __( 'After the first paragraph', 'dobra-blocks' ),
		'top'       => __( 'At the top', 'dobra-blocks' ),
	);
	$themes    = array( '' => __( 'Default', 'dobra-blocks' ) );
	foreach ( \DobraBlocks\ThemeStorage\get_all_themes( 'toc' ) as $id => $theme ) {
		if ( empty( $theme['hidden'] ) || $id === $settings['theme'] ) {
			$themes[ $id ] = $theme['label'] ?? $theme['name'] ?? $id;
		}
	}
	?>
			<h2><?php esc_html_e( 'Automatic table of contents', 'dobra-blocks' ); ?></h2>
			<p><?php esc_html_e( 'Shows a table of contents without adding the block to each article. Articles that already have the block are not changed.', 'dobra-blocks' ); ?></p>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><?php esc_html_e( 'Show in', 'dobra-blocks' ); ?></th>
					<td><fieldset>
						<legend class="screen-reader-text"><?php esc_html_e( 'Show in', 'dobra-blocks' ); ?></legend>
						<?php foreach ( dobra_blocks_get_auto_toc_types() as $type => $name ) : ?>
							<label><input type="checkbox" name="dobra_blocks_auto_toc[types][]" value="<?php echo esc_attr( $type ); ?>" <?php checked( in_array( $type, $settings['types'], true ) ); ?>> <?php echo esc_html( $name ); ?></label><br>
						<?php endforeach; ?>
						<p class="description"><?php esc_html_e( 'To leave out one article, open it in the editor and look for “Table of Contents” in its settings.', 'dobra-blocks' ); ?></p>
					</fieldset></td>
				</tr>
				<tr>
					<th scope="row"><label for="dobra-blocks-min"><?php esc_html_e( 'Minimum Number of Headings', 'dobra-blocks' ); ?></label></th>
					<td>
						<input id="dobra-blocks-min" class="small-text" type="number" min="1" max="10" name="dobra_blocks_auto_toc[min_headings]" value="<?php echo esc_attr( $settings['min_headings'] ); ?>">
						<p class="description"><?php esc_html_e( 'With fewer headings, visitors do not see the table of contents', 'dobra-blocks' ); ?></p>
					</td>
				</tr>
				<?php
				dobra_blocks_render_settings_select( 'position', __( 'Position', 'dobra-blocks' ), $positions, $settings['position'] );
				dobra_blocks_render_settings_select( 'theme', __( 'Theme', 'dobra-blocks' ), $themes, $settings['theme'], dobra_blocks_themes_url() );
				?>
				<tr>
					<th scope="row"><label for="dobra-blocks-title"><?php esc_html_e( 'Title Text', 'dobra-blocks' ); ?></label></th>
					<td><input id="dobra-blocks-title" class="regular-text" type="text" name="dobra_blocks_auto_toc[title]" value="<?php echo esc_attr( $settings['title'] ); ?>" placeholder="<?php esc_attr_e( 'Table of Contents', 'dobra-blocks' ); ?>"></td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Initially Collapsed', 'dobra-blocks' ); ?></th>
					<td><label><input type="checkbox" name="dobra_blocks_auto_toc[collapsed]" value="1" <?php checked( $settings['collapsed'] ); ?>> <?php esc_html_e( 'Start with TOC collapsed', 'dobra-blocks' ); ?></label></td>
				</tr>
			</table>
	<?php
}

/**
 * Row with a list to choose from
 *
 * @param string   $name       Setting.
 * @param string   $label      Label.
 * @param string[] $options    Labels by value.
 * @param string   $current    Value in use.
 * @param string   $manage_url Address of the themes screen, for the themes.
 */
function dobra_blocks_render_settings_select( $name, $label, $options, $current, $manage_url = '' ) {
	?>
	<tr>
		<th scope="row"><label for="dobra-blocks-<?php echo esc_attr( $name ); ?>"><?php echo esc_html( $label ); ?></label></th>
		<td>
			<select id="dobra-blocks-<?php echo esc_attr( $name ); ?>" name="dobra_blocks_auto_toc[<?php echo esc_attr( $name ); ?>]">
				<?php foreach ( $options as $value => $text ) : ?>
					<option value="<?php echo esc_attr( $value ); ?>" <?php selected( (string) $value, $current ); ?>><?php echo esc_html( $text ); ?></option>
				<?php endforeach; ?>
			</select>
			<?php if ( $manage_url ) : ?>
				<a href="<?php echo esc_url( $manage_url ); ?>"><?php esc_html_e( 'Manage themes', 'dobra-blocks' ); ?></a>
			<?php endif; ?>
		</td>
	</tr>
	<?php
}

/**
 * Let the editor leave one article out
 */
function dobra_blocks_register_no_toc_meta() {
	foreach ( dobra_blocks_get_auto_toc()['types'] as $type ) {
		register_post_meta(
			$type,
			DOBRA_BLOCKS_NO_TOC_META,
			array(
				'type'          => 'boolean',
				'single'        => true,
				'default'       => false,
				'show_in_rest'  => true,
				'auth_callback' => function ( $allowed, $key, $post_id ) {
					return current_user_can( 'edit_post', $post_id );
				},
			)
		);
	}
}
// After the post types of the theme and other plugins.
add_action( 'init', 'dobra_blocks_register_no_toc_meta', 100 );

/* ---------- Page ---------- */

/**
 * Whether the page being shown is one article that can have it
 *
 * @return bool
 */
function dobra_blocks_wants_auto_toc() {
	$post = get_queried_object();
	return is_singular()
		&& $post instanceof WP_Post
		&& in_array( $post->post_type, dobra_blocks_get_auto_toc()['types'], true )
		&& ! get_post_meta( $post->ID, DOBRA_BLOCKS_NO_TOC_META, true )
		&& ! post_password_required( $post );
}

/**
 * HTML of the block, as an article with it would have, before the list is written
 *
 * @return string
 */
function dobra_blocks_get_auto_toc_html() {
	static $html = null;
	if ( null !== $html ) {
		return $html;
	}
	$settings = dobra_blocks_get_auto_toc();
	$sample   = parse_blocks( dobra_blocks_get_example_samples()['toc'] ?? '' )[0] ?? null;
	if ( ! $sample || empty( $sample['attrs']['tocId'] ) ) {
		$html = '';
		return $html;
	}
	$title = '' === $settings['title'] ? __( 'Table of Contents', 'dobra-blocks' ) : $settings['title'];
	$saved = str_replace( $sample['attrs']['tocId'], 'auto', $sample['innerContent'][0] );
	$tags  = new WP_HTML_Tag_Processor( $saved );
	$tags->next_tag( array( 'class_name' => 'dobra-toc' ) );
	if ( '' !== $settings['theme'] ) {
		$tags->add_class( 'dobra-toc-theme-' . dobra_blocks_theme_slug( $settings['theme'] ) );
	}
	if ( $settings['collapsed'] ) {
		$tags->remove_class( 'is-open' );
		$tags->set_attribute( 'data-initially-collapsed', 'true' );
	}
	$tags->next_tag( 'button' );
	$tags->set_attribute( 'aria-expanded', $settings['collapsed'] ? 'false' : 'true' );
	$tags->next_tag( 'nav' );
	$tags->set_attribute( 'aria-label', $title );
	if ( $settings['collapsed'] ) {
		$tags->set_attribute( 'hidden', true );
	}
	$saved = $tags->get_updated_html();
	$text  = dobra_blocks_find_element( $saved, 'toc-title-text' );
	$saved = substr( $saved, 0, $text['inner_start'] ) . esc_html( $title ) . substr( $saved, $text['inner_end'] );

	$sample['attrs']        = array(
		'tocId'              => 'auto',
		'titleText'          => $title,
		'currentTheme'       => $settings['theme'],
		'initiallyCollapsed' => $settings['collapsed'],
	);
	$sample['innerHTML']    = $saved;
	$sample['innerContent'] = array( $saved );
	$html                   = trim( render_block( $sample ) );
	return $html;
}

/**
 * Put it in the article
 *
 * @param string $content HTML of the article.
 * @return string
 */
function dobra_blocks_add_auto_toc( $content ) {
	if (
		is_feed()
		|| doing_filter( 'get_the_excerpt' )
		|| strpos( $content, 'dobra-toc' ) !== false
		|| strpos( implode( '', dobra_blocks_get_other_parts() ), 'dobra-toc' ) !== false
		|| ! dobra_blocks_wants_auto_toc()
		|| get_the_ID() !== get_queried_object_id()
	) {
		return $content;
	}
	$settings = dobra_blocks_get_auto_toc();
	$parts    = dobra_blocks_get_other_parts();
	if ( preg_match_all( '/<h[1-6]\b/i', $content . implode( '', $parts ) ) < $settings['min_headings'] ) {
		return $content;
	}
	$html = dobra_blocks_get_auto_toc_html();
	$root = new WP_HTML_Tag_Processor( $html );
	if ( ! $root->next_tag( array( 'class_name' => 'dobra-toc' ) ) ) {
		return $content;
	}
	// The theme can leave some levels out.
	list( , $headings ) = dobra_blocks_name_headings( $content );
	$headings           = dobra_blocks_add_other_headings( $headings, $parts );
	if ( count( dobra_blocks_get_toc_entries( $root, $headings ) ) < $settings['min_headings'] ) {
		return $content;
	}
	$place = dobra_blocks_find_toc_place( $content, $settings['position'] );
	return substr( $content, 0, $place ) . $html . substr( $content, $place );
}
// Just before dobra_blocks_complete_toc() writes the list.
add_filter( 'the_content', 'dobra_blocks_add_auto_toc', 99 );

/**
 * Where it goes: always between the main parts of the article, never inside one, or it could
 * end up in a closed accordion or in one of several columns
 *
 * @param string $content  HTML of the article.
 * @param string $position heading, paragraph or top.
 * @return int
 */
function dobra_blocks_find_toc_place( $content, $position ) {
	if ( 'top' === $position ) {
		return 0;
	}
	$void = array( 'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr' );
	preg_match_all( DOBRA_BLOCKS_TAGS, $content, $tags, PREG_SET_ORDER | PREG_OFFSET_CAPTURE );
	$depth   = 0;
	$part    = 0;
	$heading = null;
	foreach ( $tags as $tag ) {
		if ( ! isset( $tag[3] ) ) {
			continue;
		}
		$name = strtolower( $tag[3][0] );
		if ( '/' === $tag[2][0] ) {
			$depth = max( 0, $depth - 1 );
			if ( 0 === $depth && 'p' === $name && 'paragraph' === $position ) {
				return $tag[0][1] + strlen( $tag[0][0] );
			}
			continue;
		}
		if ( 0 === $depth ) {
			$part = $tag[0][1];
		}
		if ( null === $heading && preg_match( '/^h[1-6]$/', $name ) ) {
			$heading = $part;
			if ( 'heading' === $position ) {
				break;
			}
		}
		if ( ! in_array( $name, $void, true ) && substr( $tag[4][0], -1 ) !== '/' ) {
			++$depth;
		}
	}
	return $heading ?? 0;
}

/**
 * Load its styles in the head: in classic themes the article is put together after it
 */
function dobra_blocks_prepare_auto_toc() {
	if ( ! dobra_blocks_wants_auto_toc() ) {
		return;
	}
	$content = get_queried_object()->post_content;
	if (
		strpos( $content, 'dobra-toc' ) === false
		&& preg_match_all( '/<h[1-6]\b/i', $content ) >= dobra_blocks_get_auto_toc()['min_headings']
	) {
		dobra_blocks_get_auto_toc_html();
	}
}
add_action( 'wp_enqueue_scripts', 'dobra_blocks_prepare_auto_toc', 15 );
