/**
 * Entries of a table of contents: the headings of the article, plus what the person changed
 *
 * Only the changes are saved, never the list, so a heading written later shows up by itself.
 * Shared by the editor and the page.
 *
 * Changes: { order: key[], texts: { key: text }, hidden: key[] }. The key of a heading is its
 * id, or the automatic id of the accordion or tab it belongs to.
 *
 * @package
 * @since 1.0.0
 */

import { toStoredText } from './plain-text';

/**
 * Put the headings in the chosen order
 *
 * @param {Object[]} headings Headings in the order of the article
 * @param {string[]} order    Keys in the order chosen
 * @return {Object[]} Headings; one that is not in the list stays after the heading it follows
 *                    in the article
 */
function sortHeadings( headings, order ) {
	const ranks = new Map( order.map( ( key, index ) => [ key, index ] ) );
	const ranked = new Map();
	headings.forEach( ( heading ) => {
		// Two headings can have the same id: only the first counts
		if ( ranks.has( heading.key ) && ! ranked.has( heading.key ) ) {
			ranked.set( heading.key, heading );
		}
	} );
	const list = [ ...ranked.values() ].sort( ( a, b ) => ranks.get( a.key ) - ranks.get( b.key ) );
	headings.forEach( ( heading, index ) => {
		if ( ranked.get( heading.key ) !== heading ) {
			list.splice( index === 0 ? 0 : list.indexOf( headings[ index - 1 ] ) + 1, 0, heading );
		}
	} );
	return list;
}

const ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#039;': "'", '&amp;': '&' };

/**
 * Changes with their texts as the person wrote them
 *
 * WordPress turns "&" into "&amp;" in the posts of people who cannot save any HTML.
 *
 * @param {Object} changes What the person changed
 * @return {Object} Changes
 */
export function readChanges( changes = {} ) {
	return changes.texts
		? {
				...changes,
				texts: Object.fromEntries(
					Object.entries( changes.texts ).map( ( [ key, text ] ) => [
						key,
						text.replace( /&(?:lt|gt|quot|#039|amp);/g, ( entity ) => ENTITIES[ entity ] ),
					] )
				),
		  }
		: changes;
}

/**
 * Changes as they are stored: the opposite of readChanges()
 *
 * @param {Object|undefined} changes What the person changed
 * @return {Object|undefined} Changes
 */
export const storeChanges = ( changes ) =>
	changes?.texts
		? {
				...changes,
				texts: Object.fromEntries(
					Object.entries( changes.texts ).map( ( [ key, text ] ) => [ key, toStoredText( text ) ] )
				),
		  }
		: changes;

/**
 * Entries of the table of contents, hidden ones included
 *
 * Hiding an entry hides the ones below it: they would seem to belong to the section before.
 *
 * @param {Object[]} headings Headings in the order of the article: { key, level, text }
 * @param {Object}   changes  What the person changed
 * @return {Object[]} Headings with their text, isHidden and isParentHidden
 */
export function getEntries( headings, { order = [], texts = {}, hidden = [] } = {} ) {
	let hiddenLevel = Infinity;
	return sortHeadings( headings, order ).map( ( heading ) => {
		const isParentHidden = heading.level > hiddenLevel;
		const isHidden = isParentHidden || hidden.includes( heading.key );
		if ( ! isParentHidden ) {
			hiddenLevel = isHidden ? heading.level : Infinity;
		}
		return { ...heading, text: texts[ heading.key ] || heading.text, isHidden, isParentHidden };
	} );
}

const getEnd = ( entries, index ) => {
	const next = entries.findIndex(
		( { level }, other ) => other > index && level <= entries[ index ].level
	);
	return next === -1 ? entries.length : next;
};

/**
 * Move an entry, with the ones below it, past the one before or after in the same section
 *
 * @param {Object[]} entries Entries
 * @param {number}   index   Entry to move
 * @param {number}   step    -1 for up, 1 for down
 * @return {Object[]|null} Entries in the new order; null when there is nowhere to go
 */
export function moveEntry( entries, index, step ) {
	const { level } = entries[ index ];
	let first = index;
	if ( step < 0 ) {
		do {
			first--;
		} while ( first >= 0 && entries[ first ].level > level );
	}
	const second = getEnd( entries, first < 0 ? index : first );
	if ( first < 0 || entries[ first ].level !== level || entries[ second ]?.level !== level ) {
		return null;
	}
	const end = getEnd( entries, second );
	return [
		...entries.slice( 0, first ),
		...entries.slice( second, end ),
		...entries.slice( first, second ),
		...entries.slice( end ),
	];
}
