/**
 * Text of a heading, as the table of contents shows it
 *
 * Left out: what readers do not see or that is only decoration, such as icons, link symbols,
 * notes for screen readers and footnote numbers. dobra_blocks_get_heading_text() in
 * server/toc-list.php does the same work and must give the same text.
 *
 * @package
 * @since 1.0.0
 */

const IGNORED =
	'[aria-hidden="true"], [hidden], [data-fn], .screen-reader-text, svg, script, style, template, noscript, iframe, textarea';

/**
 * @param {Element} element Heading; of an accordion or tab, only its title counts
 * @return {string} Text, empty for a heading that is itself hidden
 */
export function getHeadingText( element ) {
	if ( element.matches( IGNORED ) ) {
		return '';
	}
	const title = element.querySelector( '.accordion-title-text, .tab-button-text' ) || element;
	const copy = title.cloneNode( true );
	copy.querySelectorAll( IGNORED ).forEach( ( part ) => part.remove() );
	// Two lines are two words
	copy.querySelectorAll( 'br' ).forEach( ( line ) => line.replaceWith( ' ' ) );
	return copy.textContent.replace( /\s+/g, ' ' ).trim();
}

/**
 * The same for HTML in the data of a block
 *
 * @param {string|Object|undefined} html Content of the heading
 * @return {string} Text
 */
export const getTextOfHtml = ( html ) =>
	getHeadingText( new window.DOMParser().parseFromString( String( html ?? '' ), 'text/html' ).body );
