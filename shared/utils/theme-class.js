/**
 * CSS class of a theme on the page
 *
 * Must match dobra_blocks_theme_slug() in server/api/css.php. Accented and
 * other non-ASCII letters are encoded so that similar names stay distinct.
 *
 * @param {string} blockType - Block type (accordion, tabs, toc)
 * @param {string} themeName - Theme name
 * @return {string} Class name
 */
export function getThemeClass( blockType, themeName ) {
	const slug = themeName
		.replace( /[^\x00-\x7F]/gu, ( char ) => `u${ char.codePointAt( 0 ).toString( 16 ) }` )
		.replace( /[^a-zA-Z0-9-]/g, '' );
	return `dobra-${ blockType }-theme-${ slug }`;
}
