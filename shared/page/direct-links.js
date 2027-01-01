/**
 * Links that open the accordion or tab they point to
 *
 * The address can end in the name given in the sidebar, in the automatic one, or in the id of
 * anything inside a closed accordion or tab. Each page script has a copy of this file; the
 * one that loads first listens for all.
 *
 * @package
 * @since 1.0.0
 */

// Sent to an accordion or tab panel, which opens at once, without animation
export const OPEN_EVENT = 'dobra-blocks-open';

const CONTAINERS = '.dobra-accordion, .tab-panel';

function findTarget( hash ) {
	let name = hash.slice( 1 );
	try {
		name = decodeURIComponent( name );
	} catch ( error ) {
		// Not encoded: use it as it is
	}
	if ( ! name ) {
		return null;
	}
	const value = CSS.escape( name );
	return (
		document.getElementById( name ) ||
		document.querySelector(
			`[data-tab-link="${ value }"], [data-accordion-id="${ value }"], [data-tab-id="${ value }"]`
		)
	);
}

function getContainers( target ) {
	const containers = [];
	const button = target.closest( '.tab-button' ) || target.closest( '.tab-heading' )?.querySelector( '.tab-button' );
	if ( button ) {
		containers.push( document.getElementById( button.getAttribute( 'aria-controls' ) ) );
	}
	for (
		let container = target.closest( CONTAINERS );
		container;
		container = container.parentElement.closest( CONTAINERS )
	) {
		containers.push( container );
	}
	return containers.filter( Boolean );
}

/**
 * Open everything a target is inside of
 *
 * @param {HTMLElement} target Accordion, tab, or something inside them
 * @return {HTMLElement|null} What to scroll to; null when the target is not in one of them
 */
export function reveal( target ) {
	const containers = getContainers( target );
	if ( containers.length === 0 ) {
		return null;
	}
	// From the outside in
	[ ...containers ]
		.reverse()
		.forEach( ( container ) => container.dispatchEvent( new CustomEvent( OPEN_EVENT ) ) );

	if ( target.matches( '.tab-panel, .tab-heading' ) || target.closest( '.tab-button' ) ) {
		// On phones the tabs can be one under another: the title of this one
		const title =
			target.closest( '.tab-button' ) ||
			target.querySelector( '.tab-button' ) ||
			document.querySelector( `.is-stacked [aria-controls="${ CSS.escape( target.id ) }"]` );
		return title?.closest( '.is-stacked' ) ? title.parentElement : target.closest( '.dobra-tabs' );
	}
	return target.closest( '.accordion-title-wrapper' )?.parentElement || target;
}

/**
 * Open what the address of the page points to
 */
function openFromAddress() {
	const target = findTarget( window.location.hash );
	const place = target && reveal( target );
	if ( ! place ) {
		return;
	}
	const isLoading = document.readyState !== 'complete';
	const [ visit ] = window.performance.getEntriesByType( 'navigation' );
	if ( isLoading && visit && visit.type !== 'navigate' ) {
		return; // Going back or reloading: the browser returns to where the person was
	}
	place.scrollIntoView();
	place
		.querySelector( '.accordion-title, .tab-button[aria-selected="true"], .tab-button[aria-expanded="true"]' )
		?.focus( { preventScroll: true } );

	if ( isLoading ) {
		// Images above may still push it down
		const position = window.scrollY;
		window.addEventListener(
			'load',
			() => Math.abs( window.scrollY - position ) < 2 && place.scrollIntoView(),
			{ once: true }
		);
	}
}

/**
 * Open what the address points to now, and after each click on a link of the page
 */
export function followLinks() {
	openFromAddress();
	if ( window.dobraBlocksFollowsLinks ) {
		return;
	}
	window.dobraBlocksFollowsLinks = true;
	window.addEventListener( 'hashchange', openFromAddress );
	// The address does not change when the same link is used again
	document.addEventListener( 'click', ( event ) => {
		const link = event.target.closest?.( 'a[href*="#"]' );
		if ( link && ! event.defaultPrevented && link.href === window.location.href ) {
			openFromAddress();
		}
	} );
}
