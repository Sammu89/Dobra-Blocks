<?php
/**
 * Translations
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Translation file that comes with the plugin for a locale
 *
 * A variant (es_MX, fr_CA, de_AT, nl_BE, pt_AO) uses the main file of its language.
 *
 * @param string $locale    Locale.
 * @param string $extension mo or json.
 * @return string Path, empty when the plugin has no translation for the language.
 */
function dobra_blocks_get_bundled_translation( $locale, $extension ) {
	$main = array(
		'de' => 'de_DE',
		'es' => 'es_ES',
		'fr' => 'fr_FR',
		'nl' => 'nl_NL',
		'pt' => 'pt_PT',
	);
	if ( $locale !== 'pt_BR' ) {
		$locale = $main[ strtok( $locale, '_' ) ] ?? $locale;
	}
	$file = DOBRA_BLOCKS_PLUGIN_DIR . "languages/dobra-blocks-{$locale}.{$extension}";
	return is_readable( $file ) ? $file : '';
}

/**
 * Use the PHP translations that come with the plugin in every variant of a language
 *
 * A translation installed by WordPress wins.
 *
 * @param string $file   Translation file WordPress looks for.
 * @param string $domain Text domain.
 * @return string
 */
function dobra_blocks_translation_file( $file, $domain ) {
	if ( $domain !== 'dobra-blocks' || is_readable( $file ) ) {
		return $file;
	}
	$locale  = substr( basename( $file, '.mo' ), strlen( 'dobra-blocks-' ) );
	$bundled = dobra_blocks_get_bundled_translation( $locale, 'mo' );
	return $bundled ? $bundled : $file;
}
add_filter( 'load_textdomain_mofile', 'dobra_blocks_translation_file', 10, 2 );

/**
 * Load the PHP translations
 *
 * Asks for the file that WordPress installs. While there is none, dobra_blocks_translation_file()
 * gives the one that comes with the plugin.
 */
function dobra_blocks_load_textdomain() {
	$locale = determine_locale();
	load_textdomain( 'dobra-blocks', WP_LANG_DIR . "/plugins/dobra-blocks-{$locale}.mo", $locale );
}
add_action( 'init', 'dobra_blocks_load_textdomain', 1 );
add_action( 'change_locale', 'dobra_blocks_load_textdomain' );

/**
 * Use the editor translations that come with the plugin
 *
 * One file holds the texts of all blocks. A translation installed by WordPress wins.
 *
 * @param string|false $file   Translation file WordPress found.
 * @param string       $handle Script handle.
 * @param string       $domain Text domain.
 * @return string|false
 */
function dobra_blocks_script_translation_file( $file, $handle, $domain ) {
	if ( $domain !== 'dobra-blocks' || ( $file && is_readable( $file ) ) ) {
		return $file;
	}
	$bundled = dobra_blocks_get_bundled_translation( determine_locale(), 'json' );
	return $bundled ? $bundled : $file;
}
add_filter( 'load_script_translation_file', 'dobra_blocks_script_translation_file', 10, 3 );

/**
 * Translate the fixed texts of a saved block
 *
 * They are saved in English: a text in the language of whoever saved the post would make
 * the block invalid for an editor who uses another one.
 *
 * @param string $block_type Block type (accordion, tabs, toc).
 * @param string $content    Block HTML.
 * @return string
 */
function dobra_blocks_translate_markup( $block_type, $content ) {
	if ( $block_type === 'tabs' ) {
		return str_replace(
			array( 'aria-label="Scroll left"', 'aria-label="Scroll right"' ),
			array(
				'aria-label="' . esc_attr__( 'Scroll left', 'dobra-blocks' ) . '"',
				'aria-label="' . esc_attr__( 'Scroll right', 'dobra-blocks' ) . '"',
			),
			$content
		);
	}
	if ( $block_type !== 'toc' ) {
		return $content;
	}
	$html = new WP_HTML_Tag_Processor( $content );
	if ( $html->next_tag( array( 'class_name' => 'dobra-toc' ) ) ) {
		$html->set_attribute( 'data-empty-text', __( 'No headings found.', 'dobra-blocks' ) );
		if ( $html->get_attribute( 'data-reading-time' ) === 'true' ) {
			$html->set_attribute( 'data-reading-text', dobra_blocks_get_reading_text( '%s' ) );
		}
		if ( $html->get_attribute( 'data-fold-sublevels' ) === 'true' ) {
			/* translators: %s: Heading. Name of the button that opens the headings below it. */
			$html->set_attribute( 'data-fold-text', __( 'Subheadings of “%s”', 'dobra-blocks' ) );
		}
	}
	return $html->get_updated_html();
}
