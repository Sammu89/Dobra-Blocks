/**
 * Accordion Block - Page script
 *
 * Opens and closes accordions, alone or in a group (blocks/accordion-group).
 *
 * @package
 * @since 1.0.0
 */

import { readBehaviors } from '@shared/utils/behaviors';
import { accordionBehaviors, accordionGroupBehaviors } from '@shared/config/behaviors-generated';
import { onReady, watchDevice } from '@shared/page/device';
import { followLinks, OPEN_EVENT, reveal } from '@shared/page/direct-links';
import { clearSearch, initializeSearch } from '@shared/page/group-search';
import { getMotion, keepInSight, makeFindable, togglePanel } from '@shared/page/motion';
import { readOnTap } from '@shared/page/read-text';

const GROUP = 'dobra-accordion-group';
const initialized = new WeakSet();

const getButton = ( item ) => item.querySelector( '.accordion-title' );
const isOpen = ( item ) => item.classList.contains( 'is-open' );

// Accordions of a group, without the ones nested inside them
const getItems = ( group ) =>
	[ ...group.children ].filter( ( child ) => child.classList.contains( 'dobra-accordion' ) );

const getGroup = ( item ) =>
	item.parentElement?.classList.contains( GROUP ) ? item.parentElement : null;

function setOpen( item, shouldOpen, { animate = true, onDone } = {} ) {
	if ( isOpen( item ) === shouldOpen ) {
		return;
	}
	const { animationType } = readBehaviors( accordionBehaviors, item );
	item.classList.toggle( 'is-open', shouldOpen );
	getButton( item ).setAttribute( 'aria-expanded', String( shouldOpen ) );
	togglePanel(
		item.querySelector( '.accordion-content' ),
		shouldOpen,
		animate ? getMotion( item, 'accordion', animationType ) : null,
		onDone
	);
}

/* ---------- Groups ---------- */

function updateToggle( group ) {
	const toggle = group.querySelector( ':scope > .accordion-group-actions > button' );
	if ( toggle ) {
		const isEveryOpen = getItems( group ).every( isOpen );
		toggle.textContent = isEveryOpen ? toggle.dataset.closeText : toggle.dataset.openText;
	}
}

function closeOthers( item, options ) {
	const group = getGroup( item );
	if ( group && readBehaviors( accordionGroupBehaviors, group ).oneAtATime ) {
		getItems( group )
			.filter( ( other ) => other !== item )
			.forEach( ( other ) => setOpen( other, false, options ) );
	}
}

function open( item, options ) {
	closeOthers( item, options );
	setOpen( item, true, options );
	if ( getGroup( item ) ) {
		updateToggle( getGroup( item ) );
	}
}

function toggle( item ) {
	if ( ! isOpen( item ) ) {
		open( item, { onDone: () => getGroup( item ) && keepInSight( item ) } );
		return;
	}
	setOpen( item, false );
	if ( getGroup( item ) ) {
		updateToggle( getGroup( item ) );
	}
}

/**
 * Arrow keys, Home and End move between the titles of a group
 *
 * @param {KeyboardEvent} event Key press on a title
 * @param {HTMLElement}   item  Its accordion
 */
function moveFocus( event, item ) {
	const group = getGroup( item );
	if ( ! group || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ) {
		return;
	}
	const items = getItems( group ).filter( ( { hidden } ) => ! hidden );
	const current = items.indexOf( item );
	const target = {
		ArrowDown: ( current + 1 ) % items.length,
		ArrowUp: ( current - 1 + items.length ) % items.length,
		Home: 0,
		End: items.length - 1,
	}[ event.key ];
	if ( target !== undefined ) {
		event.preventDefault();
		getButton( items[ target ] )?.focus();
	}
}

function initializeGroup( group ) {
	const items = getItems( group );
	if ( readBehaviors( accordionGroupBehaviors, group ).oneAtATime ) {
		items
			.filter( isOpen )
			.slice( 1 )
			.forEach( ( item ) => setOpen( item, false, { animate: false } ) );
	}
	group
		.querySelector( ':scope > .accordion-group-actions > button' )
		?.addEventListener( 'click', () => {
			const shouldOpen = ! getItems( group ).every( isOpen );
			getItems( group ).forEach( ( item ) => setOpen( item, shouldOpen ) );
			updateToggle( group );
		} );
	updateToggle( group );
	initializeSearch( group, getItems );
}

/* ---------- Start ---------- */

function initializeAccordion( item ) {
	const button = getButton( item );
	const panel = item.querySelector( '.accordion-content' );
	if ( ! button || ! panel ) {
		return;
	}
	button.addEventListener( 'click', () => toggle( item ) );
	button.addEventListener( 'keydown', ( event ) => moveFocus( event, item ) );
	item.addEventListener( OPEN_EVENT, () => {
		if ( item.hidden ) {
			clearSearch( getGroup( item ) );
		}
		open( item, { animate: false } );
	} );
	makeFindable( panel, () => reveal( item ) );
}

function initializeAccordions() {
	const onlyNew = ( element ) => ! initialized.has( element ) && initialized.add( element );
	[ ...document.querySelectorAll( '.dobra-accordion' ) ]
		.filter( onlyNew )
		.forEach( initializeAccordion );
	[ ...document.querySelectorAll( `.${ GROUP }` ) ].filter( onlyNew ).forEach( initializeGroup );
}

onReady( () => {
	watchDevice( '.dobra-accordion' );
	readOnTap();
	initializeAccordions();
	followLinks();
} );

// For pages that add content later
window.reinitializeAccordions = initializeAccordions;
