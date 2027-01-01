/**
 * Optional borders of the tabs block, shared by the editor and the page
 *
 * @package
 * @since 1.0.0
 */

/**
 * CSS variables for optional borders that are switched off
 *
 * They point at the border they fall back to instead of copying its value, so the block
 * keeps following its theme.
 *
 * @param {Object} attributes Block attributes
 * @return {Object} CSS variable map
 */
export function getDisabledBorderVars( attributes ) {
	const vars = {};
	[ 'color', 'width', 'style' ].forEach( ( part ) => {
		if ( attributes.enableFocusBorder === false ) {
			vars[ `--tabs-button-active-content-border-${ part }` ] =
				part === 'color'
					? 'var(--tabs-button-active-border-color)'
					: `var(--tabs-button-border-${ part })`;
		}
		if ( attributes.enableTabsListContentBorder === false ) {
			vars[ `--tabs-list-divider-border-${ part }` ] = `var(--tabs-row-border-${ part })`;
		}
	} );
	return vars;
}
