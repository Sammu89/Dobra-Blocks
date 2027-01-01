/**
 * Search box of an accordion group
 *
 * Shows only the accordions that have every word typed, in the title, subtitle or content.
 * Accents and capital letters do not matter.
 *
 * @package
 * @since 1.0.0
 */

const HIGHLIGHT = 'dobra-blocks-search';
// Screen readers would read the count after every letter
const STATUS_DELAY = 400;

const simplify = ( text ) => text.normalize( 'NFD' ).replace( /[\u0300-\u036f]/g, '' ).toLowerCase();

const rangesByGroup = new Map();

/**
 * Places where the words are, to paint them
 *
 * @param {HTMLElement} item  Accordion
 * @param {string[]}    words Simplified words
 * @return {Range[]} Places
 */
function findRanges( item, words ) {
	const ranges = [];
	const walker = document.createTreeWalker( item, window.NodeFilter.SHOW_TEXT );
	while ( walker.nextNode() ) {
		const node = walker.currentNode;
		let text = '';
		// Where each simplified letter comes from: "ﬁ" can be two and "é" loses one
		const origins = [];
		[ ...node.data ].reduce( ( position, letter ) => {
			const simple = simplify( letter );
			text += simple;
			origins.push( ...Array( simple.length ).fill( [ position, position + letter.length ] ) );
			return position + letter.length;
		}, 0 );
		words.forEach( ( word ) => {
			for ( let at = text.indexOf( word ); at !== -1; at = text.indexOf( word, at + word.length ) ) {
				const range = new window.Range();
				range.setStart( node, origins[ at ][ 0 ] );
				range.setEnd( node, origins[ at + word.length - 1 ][ 1 ] );
				ranges.push( range );
			}
		} );
	}
	return ranges;
}

function paint( group, ranges ) {
	// Without support for it the search still works
	if ( ! window.CSS?.highlights ) {
		return;
	}
	rangesByGroup.set( group, ranges );
	window.CSS.highlights.set( HIGHLIGHT, new window.Highlight( ...[ ...rangesByGroup.values() ].flat() ) );
}

/**
 * Start the search box of a group
 *
 * @param {HTMLElement} group    Group
 * @param {Function}    getItems Gives its accordions
 */
export function initializeSearch( group, getItems ) {
	const box = group.querySelector( ':scope > .accordion-group-search' );
	if ( ! box ) {
		return;
	}
	const input = box.querySelector( 'input' );
	const status = box.querySelector( '[role="status"]' );
	let timer;

	const update = () => {
		const words = simplify( input.value ).split( /\s+/ ).filter( Boolean );
		const items = getItems( group );
		items.forEach( ( item, index ) => {
			const text = simplify( item.textContent );
			item.hidden = ! words.every( ( word ) => text.includes( word ) );
			// The ones left keep their numbers
			item.style.counterSet = words.length > 0 ? `gp-accordion ${ index + 1 }` : '';
		} );
		const found = items.filter( ( item ) => ! item.hidden );
		paint( group, words.length > 0 ? found.flatMap( ( item ) => findRanges( item, words ) ) : [] );

		const { none, one, many } = status.dataset;
		const message =
			words.length > 0
				? ( { 0: none, 1: one }[ found.length ] || many ).replace( '%s', found.length )
				: '';
		clearTimeout( timer );
		timer = setTimeout( () => {
			status.textContent = message;
		}, STATUS_DELAY );
	};
	input.addEventListener( 'input', update );
	// Kept by the browser after going back
	if ( input.value ) {
		update();
	}
}

/**
 * Show every accordion of a group again
 *
 * @param {HTMLElement} group Group
 */
export function clearSearch( group ) {
	const input = group.querySelector( ':scope > .accordion-group-search input' );
	if ( input?.value ) {
		input.value = '';
		input.dispatchEvent( new window.Event( 'input' ) );
	}
}
