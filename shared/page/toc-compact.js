/**
 * Table of contents on phones: a small bar that opens the list
 *
 * It stays at the top of the screen from the moment the table of contents scrolls out of
 * sight until the article ends. The block itself becomes the bar, and an empty box keeps its
 * place in the article so nothing jumps.
 *
 * @package
 * @since 1.0.0
 */

import { getMotion, isVisible, togglePanel } from './motion';

// Between the bar and the heading a link goes to
const GAP = 12;

const isTransparent = ( color ) => color === 'transparent' || /^rgba\(.*,\s*0\)$/.test( color );

// The block can be transparent, and would then show the text that passes under it
function getBackdrop( block ) {
	for ( let element = block.parentElement; element; element = element.parentElement ) {
		const { backgroundColor } = window.getComputedStyle( element );
		if ( ! isTransparent( backgroundColor ) ) {
			return backgroundColor;
		}
	}
	return '#fff';
}

const add = ( parent, tag, className ) => {
	const element = document.createElement( tag );
	element.className = className;
	parent.append( element );
	return element;
};

/**
 * @param {HTMLElement}   block    Root element of the table of contents
 * @param {HTMLElement}   area     Article
 * @param {HTMLElement[]} headings Headings the list points to
 * @param {Object}        config   Options of the block
 * @return {Object} update, setCurrent, getOffset and isActive
 */
export function createCompactBar( block, area, headings, config ) {
	const panel = block.querySelector( '.toc-content' );
	const spacer = document.createElement( 'div' );
	const bar = document.createElement( 'button' );
	bar.type = 'button';
	bar.className = 'toc-title toc-bar';
	bar.setAttribute( 'aria-controls', panel.id );
	const text = add( bar, 'span', 'toc-bar-text' );
	add( text, 'span', 'toc-bar-title' ).textContent =
		// Without the reading time
		block.querySelector( '.toc-title-text' )?.firstChild?.textContent.trim() || panel.getAttribute( 'aria-label' );
	// Separates the two lines for screen readers
	text.append( ' ' );
	const current = add( text, 'span', 'toc-bar-current' );
	add( bar, 'span', 'toc-bar-arrow' ).setAttribute( 'aria-hidden', 'true' );
	block.prepend( bar );

	let isActive = false;
	let isDocked = false;
	let isOpen = false;
	let wasOpen = false;

	const setOpen = ( shouldOpen, motion = null ) => {
		isOpen = shouldOpen;
		block.classList.toggle( 'is-compact-open', isOpen );
		bar.setAttribute( 'aria-expanded', String( isOpen ) );
		togglePanel( panel, isOpen, motion );
	};
	const getTop = () => parseFloat( window.getComputedStyle( bar ).top ) || 0;
	const getOffset = () => ( isActive ? getTop() + bar.offsetHeight + GAP : 0 );

	const setDocked = ( shouldDock ) => {
		if ( shouldDock === isDocked ) {
			return;
		}
		isDocked = shouldDock;
		if ( isDocked ) {
			const { marginTop, marginBottom } = window.getComputedStyle( block );
			spacer.style.cssText = `height:${ block.getBoundingClientRect().height }px;margin-top:${ marginTop };margin-bottom:${ marginBottom }`;
			block.style.setProperty( '--toc-backdrop', getBackdrop( block ) );
			block.before( spacer );
			wasOpen = isOpen;
		}
		block.classList.toggle( 'is-docked', isDocked );
		setOpen( ! isDocked && wasOpen );
		if ( ! isDocked ) {
			spacer.remove();
		}
	};

	const setActive = ( shouldActivate ) => {
		if ( shouldActivate === isActive ) {
			return;
		}
		setDocked( false );
		isActive = shouldActivate;
		block.classList.toggle( 'is-compact', isActive );
		setOpen( false );
		if ( ! isActive ) {
			// As the options of the block say
			togglePanel( panel, ! config.isCollapsible || block.classList.contains( 'is-open' ), null );
		}
		// For links that jump without the script
		headings.forEach( ( heading ) => {
			heading.style.scrollMarginTop = isActive ? `${ getOffset() }px` : '';
		} );
	};

	bar.addEventListener( 'click', () =>
		setOpen( ! isOpen, getMotion( block, 'toc', config.animationType ) )
	);
	panel.addEventListener( 'click', ( event ) => {
		// Before the page scrolls: closing the list moves everything below it
		if ( isActive && event.target.closest( '.toc-link' ) ) {
			setOpen( false );
		}
	}, true );
	document.addEventListener( 'click', ( event ) => {
		if ( isDocked && isOpen && ! block.contains( event.target ) ) {
			setOpen( false );
		}
	} );
	block.addEventListener( 'keydown', ( event ) => {
		if ( isActive && isOpen && event.key === 'Escape' ) {
			setOpen( false );
			bar.focus( { preventScroll: true } );
		}
	} );

	return {
		getOffset,
		isActive: () => isActive,
		setCurrent: ( name ) => {
			current.textContent = name;
		},
		update: () => {
			setActive( block.dataset.dobraDevice === 'mobile' );
			const place = isDocked ? spacer : block;
			if ( ! isActive || ! isVisible( place ) ) {
				return;
			}
			const top = getTop();
			setDocked(
				place.getBoundingClientRect().bottom <= top &&
					area.getBoundingClientRect().bottom > top + bar.offsetHeight
			);
		},
	};
}
