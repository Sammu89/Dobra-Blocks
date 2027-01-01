/**
 * The background the accordions of a group share, on the group in the editor
 *
 * On the page: dobra_blocks_share_backdrop() in server/backdrop.php.
 *
 * @package
 * @since 1.0.0
 */

import { accordionBehaviors } from '../config/behaviors-generated';
import cssVars from '../config/accordion-css-vars-generated.json';
import { getBehaviorAttributes } from '../utils/behaviors';
import { buildEditorCssVars } from '../utils/css-vars';

const SHARED_VARS = /^--accordion-(box-(image|patch|blur|filter)|title-color$|item-border-\w+-\w+-radius)/;
const SHARED_DATA = [ 'data-backdrop', 'data-text-place' ];

/**
 * @param {Object[]} looks Values of every option, one object per accordion
 * @return {Object} Props for the element of the group; empty when they differ or have none
 */
export function getGroupBackdrop( looks ) {
	const [ first, ...others ] = looks.map( ( values ) => {
		if ( ! values || ! [ 'photo', 'patches' ].includes( values.backdrop ) || values.backdropPlace === 'panels' ) {
			return null;
		}
		const behaviors = getBehaviorAttributes( accordionBehaviors, values, true );
		return {
			...Object.fromEntries( SHARED_DATA.map( ( name ) => [ name, behaviors[ name ] ] ) ),
			style: Object.fromEntries(
				Object.entries( buildEditorCssVars( cssVars, values ) ).filter( ( [ name ] ) => SHARED_VARS.test( name ) )
			),
		};
	} );
	// One title in another colour does not take the background from the group
	const toText = ( look ) =>
		JSON.stringify( look, ( name, value ) => ( name === '--accordion-title-color' ? undefined : value ) );
	const isShared = first && others.every( ( other ) => toText( other ) === toText( first ) );
	return isShared ? first : {};
}
