/**
 * Tabs Block - Page script
 *
 * Switches tabs with the mouse and the keyboard, and scrolls the row of tabs when it does not
 * fit. On phones the tabs can become an accordion ("mobileLayout").
 *
 * @package
 * @since 1.0.0
 */

import { readBehaviors } from '@shared/utils/behaviors';
import { tabsBehaviors } from '@shared/config/behaviors-generated';
import { onReady, watchDevice } from '@shared/page/device';
import { followLinks, OPEN_EVENT, reveal } from '@shared/page/direct-links';
import { slideBackground } from '@shared/page/sliding';
import {
	getMotion,
	hidePanel,
	keepInSight,
	makeFindable,
	prefersReducedMotion,
	showPanel,
	togglePanel,
} from '@shared/page/motion';
import { readOnTap } from '@shared/page/read-text';

const initialized = new WeakSet();

// The mouse may only be passing over the tabs
const HOVER_SCROLL_DELAY = 400;

/**
 * Parts of a tabs block, without the ones of other tabs inside its panels
 *
 * @param {HTMLElement} block Root element
 * @return {Object|null} list, buttons and panels
 */
function getParts( block ) {
	const list = block.querySelector( '.tabs-list' );
	const buttons = [ ...( list?.querySelectorAll( '.tab-button' ) || [] ) ];
	const panels = [ ...block.querySelectorAll( '.tab-panel' ) ].filter(
		( panel ) => panel.closest( '.dobra-tabs' ) === block
	);
	return buttons.length > 0 && panels.length > 0 ? { list, buttons, panels } : null;
}

function selectTab( { buttons, panels }, selected ) {
	buttons.forEach( ( button, index ) => {
		const isSelected = index === selected;
		button.setAttribute( 'aria-selected', String( isSelected ) );
		button.setAttribute( 'tabindex', isSelected ? '0' : '-1' );
		button.classList.toggle( 'active', isSelected );
	} );
	panels.forEach( ( panel, index ) => {
		const isSelected = index === selected;
		if ( isSelected ) {
			panel.hidden = false;
		} else {
			hidePanel( panel );
		}
		panel.setAttribute( 'tabindex', isSelected ? '0' : '-1' );
		panel.classList.toggle( 'active', isSelected );
	} );
}

const scrollList = ( list, options ) =>
	list.scrollBy( { ...options, behavior: prefersReducedMotion() ? 'auto' : 'smooth' } );

// Only the row of tabs moves, never the page
function centerButton( list, button ) {
	const row = list.getBoundingClientRect();
	const { left, width } = button.getBoundingClientRect();
	scrollList( list, { left: left + width / 2 - ( row.left + row.width / 2 ) } );
}

/**
 * Buttons that scroll a row of tabs that does not fit
 *
 * @param {HTMLElement} block Root element
 * @param {Object}      parts Result of getParts()
 */
function initializeScroll( block, { list, buttons } ) {
	const wrapper = list.closest( '.tabs-list-wrapper' );
	const [ back, forward ] = wrapper?.querySelectorAll( '.tabs-scroll-button' ) || [];
	if ( ! back || ! forward ) {
		return;
	}
	const update = () => {
		wrapper.classList.toggle( 'has-overflow', list.scrollWidth > list.clientWidth );
		const row = list.getBoundingClientRect();
		back.disabled = buttons[ 0 ].getBoundingClientRect().left >= row.left - 1;
		forward.disabled =
			buttons[ buttons.length - 1 ].getBoundingClientRect().right <= row.right + 1;
	};
	const getDistance = () => Math.max( 200, list.clientWidth / 3 );
	back.addEventListener( 'click', () => scrollList( list, { left: -getDistance() } ) );
	forward.addEventListener( 'click', () => scrollList( list, { left: getDistance() } ) );
	list.addEventListener( 'scroll', update );
	// The titles too: a font that arrives late changes them, not the row
	const observer = new ResizeObserver( update );
	[ list, ...buttons ].forEach( ( element ) => observer.observe( element ) );
	update();
}

/**
 * Turn the tabs into an accordion and back: each button goes above its panel
 *
 * @param {HTMLElement} block Root element
 * @param {Object}      parts Result of getParts()
 * @return {Object} isActive, open and setActive
 */
function createStack( block, { list, buttons, panels } ) {
	// A button is inside a heading or a plain element
	const titles = buttons.map( ( button ) => button.parentElement );
	const isOpen = ( index ) => buttons[ index ].getAttribute( 'aria-expanded' ) === 'true';
	let isActive = false;

	const setOpen = ( index, shouldOpen, motion, onDone ) => {
		if ( isOpen( index ) !== shouldOpen ) {
			buttons[ index ].setAttribute( 'aria-expanded', String( shouldOpen ) );
			buttons[ index ].classList.toggle( 'active', shouldOpen );
			panels[ index ].classList.toggle( 'active', shouldOpen );
			togglePanel( panels[ index ], shouldOpen, motion, onDone );
		}
	};

	return {
		isActive: () => isActive,
		isOpen,
		close: ( index, motion ) => setOpen( index, false, motion ),
		open: ( index, motion ) => {
			buttons.forEach( ( button, other ) => other !== index && setOpen( other, false, motion ) );
			setOpen( index, true, motion, () => motion && keepInSight( buttons[ index ] ) );
		},
		getOpen: () => buttons.findIndex( ( button, index ) => isOpen( index ) ),
		setActive: ( shouldStack, current ) => {
			isActive = shouldStack;
			block.classList.toggle( 'is-stacked', shouldStack );
			titles.forEach( ( title, index ) => {
				const button = buttons[ index ];
				const panel = panels[ index ];
				if ( shouldStack ) {
					panel.before( title );
					[ 'role', 'tabindex', 'aria-selected' ].forEach( ( name ) => button.removeAttribute( name ) );
					button.setAttribute( 'aria-expanded', String( index === current ) );
					panel.setAttribute( 'role', 'region' );
					panel.removeAttribute( 'tabindex' );
				} else {
					list.append( title );
					button.setAttribute( 'role', 'tab' );
					button.removeAttribute( 'aria-expanded' );
					panel.setAttribute( 'role', 'tabpanel' );
				}
			} );
		},
	};
}

function initializeTabsBlock( block ) {
	const parts = getParts( block );
	if ( ! parts ) {
		return;
	}
	const { list, buttons, panels } = parts;
	const { orientation, activationMode, animationType, mobileLayout, tabStyle } = readBehaviors(
		tabsBehaviors,
		block
	);
	const isHorizontal = orientation === 'horizontal';
	const opensOnHover = activationMode === 'hover';
	const stack = createStack( block, parts );
	const isSelected = ( index ) => buttons[ index ].getAttribute( 'aria-selected' ) === 'true';
	const getBlockMotion = () => getMotion( block, 'tabs', animationType );
	let scrollTimer;

	const activate = ( index, { animate = true, delay = 0 } = {} ) => {
		if ( ! panels[ index ] ) {
			return;
		}
		if ( stack.isActive() ) {
			stack.open( index, animate ? getBlockMotion() : null );
			return;
		}
		if ( isSelected( index ) ) {
			return;
		}
		selectTab( parts, index );
		showPanel( panels[ index ], animate ? getBlockMotion() : null, orientation );
		if ( isHorizontal ) {
			clearTimeout( scrollTimer );
			scrollTimer = setTimeout( () => centerButton( list, buttons[ index ] ), delay );
		}
	};

	const onKeyDown = ( event, index ) => {
		if ( stack.isActive() ) {
			return;
		}
		const target = {
			[ isHorizontal ? 'ArrowRight' : 'ArrowDown' ]: ( index + 1 ) % buttons.length,
			[ isHorizontal ? 'ArrowLeft' : 'ArrowUp' ]: ( index - 1 + buttons.length ) % buttons.length,
			Home: 0,
			End: buttons.length - 1,
		}[ event.key ];
		if ( target !== undefined ) {
			event.preventDefault();
			// With "hover", focus opens the tab too
			buttons[ target ].focus();
		}
	};

	selectTab( parts, Number( list.dataset.currentTab ) || 0 );
	buttons.forEach( ( button, index ) => {
		button.addEventListener( 'click', () => {
			if ( stack.isActive() && stack.isOpen( index ) ) {
				stack.close( index, getBlockMotion() );
			} else {
				activate( index );
			}
		} );
		button.addEventListener( 'keydown', ( event ) => onKeyDown( event, index ) );
		if ( opensOnHover ) {
			button.addEventListener( 'focus', () => ! stack.isActive() && activate( index ) );
			button.addEventListener(
				'mouseenter',
				() => ! stack.isActive() && activate( index, { delay: HOVER_SCROLL_DELAY } )
			);
		}
	} );
	panels.forEach( ( panel, index ) => {
		panel.addEventListener( OPEN_EVENT, () => activate( index, { animate: false } ) );
		makeFindable( panel, () => reveal( panel ) );
	} );
	if ( mobileLayout === 'accordion' ) {
		const update = () => {
			const shouldStack = block.dataset.dobraDevice === 'mobile';
			if ( shouldStack && ! stack.isActive() ) {
				stack.setActive( true, buttons.findIndex( ( button, index ) => isSelected( index ) ) );
			} else if ( ! shouldStack && stack.isActive() ) {
				const open = stack.getOpen();
				stack.setActive( false );
				selectTab( parts, Math.max( 0, open ) );
			}
		};
		update();
		// "device.js" changes it when the window changes size
		new window.MutationObserver( update ).observe( block, {
			attributeFilter: [ 'data-dobra-device' ],
		} );
	}
	if ( isHorizontal ) {
		initializeScroll( block, parts );
	}
	if ( tabStyle === 'sliding' ) {
		slideBackground( list, buttons );
	}
}

function initializeTabs() {
	document.querySelectorAll( '.dobra-tabs' ).forEach( ( block ) => {
		if ( ! initialized.has( block ) ) {
			initialized.add( block );
			initializeTabsBlock( block );
		}
	} );
}

onReady( () => {
	watchDevice( '.dobra-tabs' );
	readOnTap();
	initializeTabs();
	followLinks();
} );

// For pages that add content later
window.reinitializeTabs = initializeTabs;
