/**
 * Table of contents that lists the main headings and opens the ones below on demand
 *
 * Without this script the whole list shows.
 *
 * @package
 * @since 1.0.0
 */

import { getParents } from '../utils/toc-indent';
import { getMotion, isVisible, togglePanel } from './motion';

const getLevel = ( item ) => Number( item.className.match( /\btoc-h(\d)/ )?.[ 1 ] || 1 );

/**
 * Show or hide an entry
 *
 * The list leaves a space between entries. A closing entry takes its space with it, or the
 * list would jump at the end.
 *
 * @param {HTMLElement} item    Entry
 * @param {boolean}     isShown Whether it shows
 * @param {Object|null} motion  Result of getMotion()
 */
function toggleItem( item, isShown, motion ) {
	const space = parseFloat( window.getComputedStyle( item.parentElement ).rowGap ) || 0;
	item.classList.add( 'is-moving' );
	togglePanel( item, isShown, motion, () => item.classList.remove( 'is-moving' ), {
		marginBottom: `${ -space }px`,
	} );
}

/**
 * @param {HTMLElement} block         Root element of the table of contents
 * @param {string}      animationType Animation of the block
 * @return {Object} follow: opens the section of an entry and closes the one it opened before
 */
export function foldSublevels( block, animationType ) {
	const items = [ ...block.querySelectorAll( '.toc-item' ) ];
	const levels = items.map( getLevel );
	const parents = getParents( levels );
	const buttons = new Map();
	const byHand = new Map();
	// What each entry is changing to: a closing one is only hidden at the end
	const shown = items.map( ( item ) => ! item.hidden );
	let current = -1;

	const isCurrent = ( index ) => {
		for ( let section = current; section >= 0; section = parents[ section ] ) {
			if ( section === index ) {
				return true;
			}
		}
		return false;
	};
	const isOpen = ( index ) => byHand.get( index ) ?? isCurrent( index );
	const update = ( motion = null ) => {
		items.forEach( ( item, index ) => {
			const parent = parents[ index ];
			const isShown = parent < 0 || ( shown[ parent ] && isOpen( parent ) );
			if ( isShown !== shown[ index ] ) {
				shown[ index ] = isShown;
				toggleItem( item, isShown, motion );
			}
		} );
		buttons.forEach( ( button, index ) =>
			button.setAttribute( 'aria-expanded', String( isOpen( index ) ) )
		);
	};

	// Nothing to see while the whole list is closed
	const getListMotion = () =>
		isVisible( items[ 0 ].parentElement ) ? getMotion( block, 'toc', animationType ) : null;

	items.forEach( ( item, index ) => {
		if ( ! ( levels[ index + 1 ] > levels[ index ] ) ) {
			return;
		}
		const button = document.createElement( 'button' );
		button.type = 'button';
		button.className = 'toc-fold';
		button.setAttribute(
			'aria-label',
			// The server adds the translated text
			( block.dataset.foldText || 'Subheadings of “%s”' ).replace( '%s', () =>
				item.querySelector( '.toc-link' ).textContent
			)
		);
		button.addEventListener( 'click', () => {
			byHand.set( index, ! isOpen( index ) );
			update( getListMotion() );
		} );
		item.append( button );
		buttons.set( index, button );
	} );
	block.classList.add( 'has-folds' );
	update();

	return {
		follow: ( link ) => {
			const next = link ? items.indexOf( link.closest( '.toc-item' ) ) : -1;
			if ( next !== current ) {
				current = next;
				// A section closed by hand opens again when the reading comes back to it
				byHand.forEach( ( isShown, index ) => ! isShown && ! isCurrent( index ) && byHand.delete( index ) );
				update( getListMotion() );
			}
		},
	};
}
