/**
 * Marks the blocks of a page with the current screen: global, tablet or mobile
 *
 * @package
 * @since 1.0.0
 */

const DEFAULT_BREAKPOINTS = { tablet: 782, mobile: 480 };

function getDevice() {
	const { tablet, mobile } = window.dobraBlocksSettings?.breakpoints || DEFAULT_BREAKPOINTS;
	if ( window.innerWidth <= mobile ) {
		return 'mobile';
	}
	return window.innerWidth <= tablet ? 'tablet' : 'global';
}

/**
 * Keep "data-dobra-device" up to date
 *
 * @param {string} selector Blocks to mark
 */
export function watchDevice( selector ) {
	const update = () => {
		const device = getDevice();
		document.querySelectorAll( selector ).forEach( ( block ) => {
			if ( block.dataset.dobraDevice !== device ) {
				block.dataset.dobraDevice = device;
			}
		} );
	};
	let timer;
	window.addEventListener( 'resize', () => {
		clearTimeout( timer );
		timer = setTimeout( update, 100 );
	} );
	update();
}

/**
 * Run when the HTML of the page is complete
 *
 * @param {Function} start What to run
 */
export function onReady( start ) {
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
}
