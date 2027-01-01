<?php
/**
 * Settings > Dobra Blocks: articles that still have our older blocks
 *
 * They keep working as they are. The person can convert them all at once, or one by one in the
 * editor. WordPress keeps the article as it was in its revisions.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Articles, patterns and templates with older blocks
 *
 * @return WP_Post[]
 */
function dobra_blocks_find_older_articles() {
	global $wpdb;
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- no WordPress function searches several texts in all post types.
	$ids = $wpdb->get_col(
		$wpdb->prepare(
			"SELECT ID FROM {$wpdb->posts}
			WHERE post_status NOT IN ( 'trash', 'auto-draft', 'inherit' )
			AND ( post_content LIKE %s OR post_content LIKE %s )
			ORDER BY ID",
			'%' . $wpdb->esc_like( '<!-- wp:dobra-blocks/accordion' ) . '%',
			'%' . $wpdb->esc_like( '<!-- wp:dobra-blocks/tabs' ) . '%'
		)
	);
	return array_filter( array_map( 'get_post', $ids ) );
}

/**
 * Convert as many as fit in one request
 *
 * @return int Number of articles changed.
 */
function dobra_blocks_convert_articles() {
	$end = time() + 15;
	// The content is already in the site, and the filters for people who may not write HTML
	// would remove the variables and icons of the blocks.
	$filtered = has_filter( 'content_save_pre', 'wp_filter_post_kses' );
	if ( $filtered ) {
		kses_remove_filters();
	}
	$changed = 0;
	foreach ( dobra_blocks_find_older_articles() as $post ) {
		if ( time() > $end ) {
			break;
		}
		$content = dobra_blocks_convert_content( $post->post_content )['content'];
		if ( $content === $post->post_content || ! current_user_can( 'edit_post', $post->ID ) ) {
			continue;
		}
		if ( wp_revisions_enabled( $post ) && ! wp_get_post_revisions( $post->ID, array( 'numberposts' => 1 ) ) ) {
			// Articles made by other means can have no copy of what they are now.
			wp_save_post_revision( $post->ID );
		}
		$result = wp_update_post(
			wp_slash(
				array(
					'ID'           => $post->ID,
					'post_content' => $content,
				)
			)
		);
		if ( $result && ! is_wp_error( $result ) ) {
			++$changed;
		}
	}
	if ( $filtered ) {
		kses_init_filters();
	}
	return $changed;
}

/**
 * The button of the settings
 */
function dobra_blocks_handle_convert_articles() {
	check_admin_referer( 'dobra_blocks_convert' );
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You are not allowed to convert the articles.', 'dobra-blocks' ), '', array( 'response' => 403 ) );
	}
	wp_safe_redirect( add_query_arg( 'dobra-converted', dobra_blocks_convert_articles(), dobra_blocks_settings_url() ) . '#dobra-blocks-older' );
	exit;
}
add_action( 'admin_post_dobra_blocks_convert', 'dobra_blocks_handle_convert_articles' );

/**
 * Its part of the settings screen, only while there is something to say
 */
function dobra_blocks_render_convert_settings() {
	$articles = dobra_blocks_find_older_articles();
	$changed  = isset( $_GET['dobra-converted'] ) ? absint( $_GET['dobra-converted'] ) : null; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- only a number to show.
	if ( ! $articles && null === $changed ) {
		return;
	}
	?>
	<h2 id="dobra-blocks-older"><?php esc_html_e( 'Older articles', 'dobra-blocks' ); ?></h2>
	<?php if ( null !== $changed ) : ?>
		<div class="notice notice-success inline"><p>
			<?php
			/* translators: %d: Number of articles */
			echo esc_html( sprintf( _n( '%d article converted.', '%d articles converted.', $changed, 'dobra-blocks' ), $changed ) );
			?>
		</p></div>
		<?php
	endif;
	if ( ! $articles ) {
		return;
	}
	?>
	<p>
		<?php
		if ( 0 === $changed ) {
			esc_html_e( 'These stay as they were: a group in them mixes themes or heading levels, which the accordion of WordPress cannot have. They keep working.', 'dobra-blocks' );
		} else {
			esc_html_e( 'These articles have the older accordions and tabs of this plugin. They keep working. Converting them to the blocks of WordPress keeps the text, themes, options and links, and the articles stay readable without this plugin. The earlier version of each article stays in its revisions.', 'dobra-blocks' );
		}
		?>
	</p>
	<ul class="ul-disc">
		<?php foreach ( array_slice( $articles, 0, 50 ) as $post ) : ?>
			<li><a href="<?php echo esc_url( (string) get_edit_post_link( $post ) ); ?>"><?php echo esc_html( '' === $post->post_title ? __( '(no title)', 'dobra-blocks' ) : $post->post_title ); ?></a></li>
		<?php endforeach; ?>
		<?php if ( count( $articles ) > 50 ) : ?>
			<li>
				<?php
				/* translators: %d: Number of articles */
				echo esc_html( sprintf( _n( 'and %d more', 'and %d more', count( $articles ) - 50, 'dobra-blocks' ), count( $articles ) - 50 ) );
				?>
			</li>
		<?php endif; ?>
	</ul>
	<?php if ( 0 !== $changed ) : ?>
		<form action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" method="post">
			<input type="hidden" name="action" value="dobra_blocks_convert">
			<?php
			wp_nonce_field( 'dobra_blocks_convert' );
			submit_button( __( 'Convert all', 'dobra-blocks' ), 'secondary', 'submit', false );
			?>
		</form>
		<?php
	endif;
}
