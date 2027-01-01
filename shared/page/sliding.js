/**
 * Discreet tabs, "sliding": one background that follows the mouse and the keyboard, and goes
 * back to the open tab. Styles in styles/blocks/tabs/_discreet.scss.
 *
 * @package
 * @since 1.0.0
 */

// Space above and below the background, inside the title
const MARGIN = 3;

/**
 * @param {HTMLElement}   list    Row of titles
 * @param {HTMLElement[]} buttons Titles
 */
export function slideBackground( list, buttons ) {
	const place = ( button ) => {
		// The titles leave the row when the tabs are an accordion
		if ( ! button || ! list.contains( button ) ) {
			return;
		}
		Object.entries( {
			x: button.offsetLeft,
			y: button.offsetTop + MARGIN,
			width: button.offsetWidth,
			height: button.offsetHeight - 2 * MARGIN,
		} ).forEach( ( [ name, value ] ) => list.style.setProperty( `--sliding-${ name }`, `${ value }px` ) );
	};
	const placeOnOpen = () =>
		place( buttons.find( ( button ) => button.getAttribute( 'aria-selected' ) === 'true' ) );
	const show = ( button ) => {
		if ( list.dataset.sliding !== 'over' ) {
			placeOnOpen();
			// Drawn there first, so that it leaves from the open tab
			void list.offsetWidth;
		}
		list.dataset.sliding = 'over';
		place( button );
	};
	const rest = () => {
		const focused = buttons.find( ( button ) => button.matches( ':focus-visible' ) );
		if ( focused ) {
			show( focused );
		} else {
			list.dataset.sliding = '';
			placeOnOpen();
		}
	};

	buttons.forEach( ( button ) => {
		button.addEventListener( 'pointerenter', ( { pointerType } ) => pointerType === 'mouse' && show( button ) );
		button.addEventListener( 'focus', () => button.matches( ':focus-visible' ) && show( button ) );
		button.addEventListener( 'blur', () => setTimeout( rest ) );
	} );
	list.addEventListener( 'pointerleave', rest );
	new ResizeObserver( rest ).observe( list );
	// A font that arrives late changes the titles, not the row
	const titles = new ResizeObserver( () => list.dataset.sliding !== 'over' && placeOnOpen() );
	buttons.forEach( ( button ) => titles.observe( button ) );
}
