<?php
/**
 * Photo behind a block, on the page
 *
 * Blurring a photo while the page scrolls is slow on a phone. When the photo is on this site, the
 * page gets a tiny copy already blurred (about 2 KB) instead. Any other photo is blurred by the
 * browser. Options: schemas/parsers/expansors/backdrop.js
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Below this many pixels of blur, a small copy would look worse than the photo.
const DOBRA_BLOCKS_MIN_BLUR = 6;

/**
 * Give a drawn block its blurred photo
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param array  $values     Values by option: the ones of the block over the ones of its theme.
 * @param string $content    HTML of the block.
 * @return string
 */
function dobra_blocks_prepare_backdrop( $block_type, $values, $content ) {
	$blur = $values['backdropBlur'] ?? 22;
	if ( ( $values['backdrop'] ?? '' ) !== 'photo' || ! is_scalar( $blur ) || (float) $blur < DOBRA_BLOCKS_MIN_BLUR
		|| ! is_string( $values['backdropImage'] ?? null ) || ! preg_match( '/^url\(["\']?(.+?)["\']?\)$/', $values['backdropImage'], $found ) ) {
		return $content;
	}
	$copy = dobra_blocks_get_blurred_photo( $found[1], (int) round( (float) $blur ) );
	$html = new WP_HTML_Tag_Processor( $content );
	if ( ! $copy || ! $html->next_tag( array( 'class_name' => "dobra-{$block_type}" ) ) ) {
		return $content;
	}
	$style = rtrim( trim( (string) $html->get_attribute( 'style' ) ), ';' );
	$html->set_attribute( 'style', ( '' === $style ? '' : "{$style};" ) . "--{$block_type}-box-image:url({$copy})" );
	$html->set_attribute( 'data-backdrop-ready', 'true' );
	return $html->get_updated_html();
}

/**
 * Values of a block of our own, as saved, over the ones of its theme
 *
 * @param string $block_type Block type.
 * @param array  $attributes Block attributes.
 * @return array
 */
function dobra_blocks_get_backdrop_values( $block_type, $attributes ) {
	$theme = dobra_blocks_get_block_theme( $block_type, $attributes );
	return (array) ( $attributes['customizations'] ?? array() ) + ( $theme['values'] ?? array() );
}

/**
 * File of an address of this site, only inside the uploads or the photos of the plugin
 *
 * @param string $address Address of a photo.
 * @return string|null Path.
 */
function dobra_blocks_find_photo( $address ) {
	$address = strtok( $address, '?#' );
	$uploads = wp_get_upload_dir();
	$folders = array(
		$uploads['baseurl']                => $uploads['basedir'],
		DOBRA_BLOCKS_PLUGIN_URL . 'images' => DOBRA_BLOCKS_PLUGIN_DIR . 'images',
	);
	foreach ( $folders as $url => $folder ) {
		// The site may have changed from http to https after the photo was chosen.
		$start = preg_replace( '/^https?:/', '', untrailingslashit( $url ) ) . '/';
		$plain = preg_replace( '/^https?:/', '', $address );
		if ( strpos( $plain, $start ) !== 0 ) {
			continue;
		}
		$path   = realpath( untrailingslashit( $folder ) . '/' . rawurldecode( substr( $plain, strlen( $start ) ) ) );
		$folder = realpath( $folder );
		if ( $path && $folder && strpos( $path, $folder . DIRECTORY_SEPARATOR ) === 0 && is_file( $path ) ) {
			return $path;
		}
	}
	return null;
}

/**
 * Address of the blurred copy of a photo, made the first time it is needed
 *
 * @param string $address Address of the photo.
 * @param int    $blur    Blur in pixels.
 * @return string|null Null when it cannot be made: the browser then blurs the photo.
 */
function dobra_blocks_get_blurred_photo( $address, $blur ) {
	$path = dobra_blocks_find_photo( $address );
	if ( ! $path ) {
		return null;
	}
	$uploads = wp_get_upload_dir();
	$name    = 'dobra-blocks/' . md5( $path . filemtime( $path ) ) . "-{$blur}.jpg";
	$target  = "{$uploads['basedir']}/{$name}";
	if ( ! file_exists( $target ) ) {
		// One try a day for a photo the server cannot read.
		$failed = 'dobra_blocks_blur_' . md5( $name );
		if ( get_transient( $failed ) ) {
			return null;
		}
		if ( ! dobra_blocks_blur_photo( $path, $target, $blur ) ) {
			set_transient( $failed, 1, DAY_IN_SECONDS );
			return null;
		}
	}
	return set_url_scheme( "{$uploads['baseurl']}/{$name}" );
}

/**
 * Write a small blurred copy of a photo
 *
 * @param string $path   Photo.
 * @param string $target File to write.
 * @param int    $blur   Blur in pixels, for a block about 800 pixels wide.
 * @return bool Whether it was written.
 */
function dobra_blocks_blur_photo( $path, $target, $blur ) {
	$size = wp_getimagesize( $path );
	// Opening a photo takes about 5 bytes per pixel.
	if ( ! $size || ! function_exists( 'imagefilter' ) || $size[0] * $size[1] > 40000000 || ! wp_mkdir_p( dirname( $target ) ) ) {
		return false;
	}
	wp_raise_memory_limit( 'image' );
	$photo = @imagecreatefromstring( file_get_contents( $path ) ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged, WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- local file; an unknown format is not an error here.
	if ( ! $photo ) {
		return false;
	}
	// So small that a few passes of the only blur PHP has are enough, about 3 pixels of the copy.
	$width  = max( 24, min( 400, (int) round( 3 * 800 / $blur ) ) );
	$height = max( 1, min( 4 * $width, (int) round( $width * $size[1] / $size[0] ) ) );
	$small  = imagecreatetruecolor( $width, $height );
	imagefill( $small, 0, 0, imagecolorallocate( $small, 255, 255, 255 ) );
	imagecopyresampled( $small, $photo, 0, 0, 0, 0, $width, $height, imagesx( $photo ), imagesy( $photo ) );
	for ( $pass = 0; $pass < 12; $pass++ ) {
		imagefilter( $small, IMG_FILTER_GAUSSIAN_BLUR );
	}
	// Under another name first: two visitors can arrive at once.
	$draft = $target . '.' . wp_generate_password( 8, false ) . '.tmp';
	$saved = imagejpeg( $small, $draft, 82 ) && rename( $draft, $target ); // phpcs:ignore WordPress.WP.AlternativeFunctions.rename_rename -- same folder.
	if ( ! $saved ) {
		wp_delete_file( $draft );
	}
	return $saved;
}

/**
 * Give a group the background its accordions share
 *
 * Each accordion would show the same strip of the photo. The styles then take it out of them.
 * Nothing changes when one of the accordions has another background.
 *
 * @param string $content HTML of the group, with its accordions.
 * @return string
 */
function dobra_blocks_share_backdrop( $content ) {
	if ( strpos( $content, 'data-backdrop=' ) === false ) {
		return $content;
	}
	$html  = new WP_HTML_Tag_Processor( $content );
	$look  = null;
	$first = null;
	$depth = 0;
	if ( ! $html->next_tag( array( 'class_name' => 'dobra-accordion-group' ) ) ) {
		return $content;
	}
	$html->set_bookmark( 'group' );
	// Only its own accordions: one inside a panel is deeper.
	while ( $html->next_tag( array( 'tag_closers' => 'visit' ) ) ) {
		if ( $html->get_tag() !== 'DIV' ) {
			continue;
		}
		if ( $html->is_tag_closer() ) {
			if ( --$depth < 0 ) {
				break;
			}
			continue;
		}
		if ( $depth++ > 0 || ! preg_match( '/(?:^|\s)dobra-accordion(?:\s|$)/', (string) $html->get_attribute( 'class' ) ) ) {
			continue;
		}
		$own = dobra_blocks_read_backdrop( $html );
		if ( ! in_array( $own['data-backdrop'], array( 'photo', 'patches' ), true ) || 'panels' === $own['data-backdrop-place'] || ( null !== $first && dobra_blocks_ignore_title_color( $own ) !== $first ) ) {
			return $content;
		}
		$look  = $look ?? $own;
		$first = dobra_blocks_ignore_title_color( $look );
	}
	if ( ! $look ) {
		return $content;
	}
	$html->seek( 'group' );
	$html->add_class( $look['class'] );
	$style = trim( (string) $html->get_attribute( 'style' ) );
	$style = $look['style'] . ( '' === $style ? '' : ";{$style}" );
	if ( '' !== $style ) {
		$html->set_attribute( 'style', $style );
	}
	foreach ( array( 'data-backdrop', 'data-backdrop-ready', 'data-text-place' ) as $name ) {
		if ( null !== $look[ $name ] ) {
			$html->set_attribute( $name, $look[ $name ] );
		}
	}
	return $html->get_updated_html();
}

/**
 * One title in another colour does not take the background from the group
 *
 * The group uses the colour of the first title, for what it shows outside its accordions.
 *
 * @param array $look Result of dobra_blocks_read_backdrop().
 * @return array
 */
function dobra_blocks_ignore_title_color( $look ) {
	$look['style'] = preg_replace( '/--accordion-title-color\s*:(?:[^;(]|\([^()]*(?:\([^()]*\)[^()]*)*\))+;?/', '', $look['style'] );
	return $look;
}

/**
 * What decides the background of the accordion at the current tag
 *
 * @param WP_HTML_Tag_Processor $html At the root of an accordion.
 * @return array Attributes; "class" is the one of its theme and "style" only its variables.
 */
function dobra_blocks_read_backdrop( $html ) {
	$look = array();
	foreach ( array( 'data-backdrop', 'data-backdrop-ready', 'data-backdrop-place', 'data-text-place' ) as $name ) {
		$look[ $name ] = $html->get_attribute( $name );
	}
	// Saved without the values that are the usual ones.
	$look['data-text-place'] = $look['data-text-place'] ?? 'front';
	$look['class']           = preg_match( '/(?:^|\s)(dobra-accordion-theme-[\w-]+)/', (string) $html->get_attribute( 'class' ), $found ) ? $found[1] : '';
	preg_match_all( '/--accordion-(?:box-(?:image|patch|blur|filter)|title-color|item-border-(?:top|bottom)-(?:left|right)-radius)[\w-]*\s*:(?:[^;(]|\([^()]*(?:\([^()]*\)[^()]*)*\))+/', (string) $html->get_attribute( 'style' ), $vars );
	$look['style'] = implode( ';', array_map( 'trim', $vars[0] ) );
	return $look;
}
