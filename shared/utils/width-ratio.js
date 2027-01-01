/**
 * Block width as a plain ratio, so CSS can apply it to the text column
 * (see styles/shared/layout.scss). Shared by the editor and the page.
 *
 * @package
 * @since 1.0.0
 */

/**
 * CSS variables for a percentage width
 *
 * @param {string|Object} width Width attribute: "60%" or { value, tablet, mobile }
 * @return {Object} CSS variable map; empty for 100% and for widths in other units
 */
export function getWidthRatioVars( width ) {
	const read = ( value ) => {
		const text =
			value && typeof value === 'object' ? `${ value.value }${ value.unit || '' }` : value;
		const match = /^([\d.]+)%$/.exec( String( text ?? '' ).trim() );
		return match ? Number( match[ 1 ] ) / 100 : null;
	};
	const base = read( width );
	const tablet = width?.tablet !== undefined ? read( width.tablet ) : base;
	const mobile = width?.mobile !== undefined ? read( width.mobile ) : tablet;
	const all = [ base, tablet, mobile ];

	if ( all.includes( null ) || all.every( ( ratio ) => ratio === 1 ) ) {
		return {};
	}
	return {
		'--dobra-width-ratio': String( base ),
		'--dobra-width-ratio-tablet': String( tablet ),
		'--dobra-width-ratio-mobile': String( mobile ),
	};
}
