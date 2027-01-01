/**
 * Sidebar Arrangement
 *
 * Where each option sits in the sidebar, read from "sidebar" in schemas/blocks/{block}.json:
 * panels, their sections, and the controls of each section in order. A control is an option,
 * or the "controlId" of the options one control edits together. A section that gives its
 * controls a text shows it instead of the option's own label, which would repeat the title of
 * the section ("Text" under "Open Tab").
 *
 * Whether an option shows in Simple is not here: it is "simple" in the option.
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

// Controls that edit every option with the same "controlId" together
const SHARED_CONTROLS = [ 'BorderControl', 'FontAppearanceControl', 'GlassControl', 'RadiusControl', 'SpacingControl' ];

/**
 * @param {Object} schema Comprehensive schema
 * @return {Object} groups, for the editor; places, by option; problems, as texts
 */
function getSidebar( schema ) {
	const controls = {};
	Object.entries( schema.attributes ).forEach( ( [ name, option ] ) => {
		if ( option.type === 'composite' || ! option.control || option.visibleOnSidebar === false ) {
			return;
		}
		const id = ( SHARED_CONTROLS.includes( option.control ) && option.controlId ) || name;
		controls[ id ] = [ ...( controls[ id ] || [] ), name ];
	} );

	const places = {};
	const problems = [];
	let position = 0;
	( schema.sidebar || [] ).forEach( ( { id: group, sections } ) =>
		sections.forEach( ( { title: subgroup, controls: list } ) => {
			const texts = Array.isArray( list ) ? Object.fromEntries( list.map( ( id ) => [ id, '' ] ) ) : list;
			Object.entries( texts ).forEach( ( [ id, text ] ) => {
				if ( ! controls[ id ] ) {
					problems.push( `the sidebar has "${ id }", which is not a control` );
				}
				( controls[ id ] || [] ).forEach( ( name ) => {
					if ( places[ name ] ) {
						problems.push( `the sidebar has "${ id }" twice` );
					}
					places[ name ] = { group, position, ...( subgroup && { subgroup } ), ...( text && { controlLabel: text } ) };
					position++;
				} );
			} );
		} )
	);
	Object.entries( controls ).forEach( ( [ id, names ] ) => {
		if ( ! places[ names[ 0 ] ] ) {
			problems.push( `"${ id }" is in no panel of the sidebar` );
		}
	} );

	return {
		groups: ( schema.sidebar || [] ).map( ( { id, title, openIn, oneSectionAtATime, sections } ) => ( {
			id,
			title,
			openIn,
			...( oneSectionAtATime && { oneSectionAtATime } ),
			subgroups: sections.map( ( section ) => section.title ).filter( Boolean ),
		} ) ),
		places,
		problems,
	};
}

module.exports = { getSidebar };
