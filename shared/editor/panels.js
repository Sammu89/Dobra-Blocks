/**
 * Which controls the sidebar shows, worked out from the schema
 *
 * One control can edit several options: the four borders, or weight and style. In simple
 * mode a control only edits its simple options, and one without any is hidden.
 *
 * @package
 * @since 1.0.0
 */

import { isSame } from '../utils/schema';
import { translateLabel } from '../utils/translate-label';

// Controls that edit every option with the same "controlId" together
const SHARED = [ 'BorderControl', 'FontAppearanceControl', 'GlassControl', 'RadiusControl', 'SpacingControl' ];

const getOptions = ( schema ) =>
	Object.entries( schema.attributes )
		.filter( ( [ , option ] ) => option.control )
		.map( ( [ name, option ] ) => ( { name, ...option } ) )
		.sort( ( a, b ) => a.position - b.position );

const readPath = ( values, path ) =>
	path.split( '.' ).reduce( ( value, key ) => value?.[ key ], values );

const matches = ( [ path, accepted ], values ) => accepted.includes( readPath( values, path ) );

const isActive = ( { showWhen = {} }, values ) =>
	Object.entries( showWhen ).every( ( condition ) => matches( condition, values ) );

const isDisabled = ( { disabledWhen = {} }, values ) =>
	Object.entries( disabledWhen ).some( ( condition ) => matches( condition, values ) );

/**
 * Panels of the sidebar, with their controls
 *
 * @param {Object}  schema   Editor schema
 * @param {Object}  values   Block attributes
 * @param {Object}  expected Values the block has without changes of its own
 * @param {boolean} isSimple Whether only the simple options show
 * @param {string[]} uses    What the titles of the block have: "subtitle", "badge", "icon". Simple
 *                             mode has the options of these only while they are there
 * @return {Object[]} Panels; "controls" are the visible ones and "hidden" the changed options
 *                    that simple mode hides, one list per control
 */
export function getPanels( schema, values, expected, isSimple, uses = [] ) {
	const isChanged = ( { name } ) =>
		values[ name ] !== undefined && ! isSame( values[ name ], expected[ name ] );
	const isShown = ( { simple, simpleWhen } ) =>
		simple && ( ! simpleWhen || uses.includes( simpleWhen ) );
	const controls = new Map();

	getOptions( schema )
		.filter( ( option ) => isActive( option, values ) )
		.forEach( ( option ) => {
			const id =
				( SHARED.includes( option.control ) && option.controlId ) ||
				option.name;
			if ( ! controls.has( id ) ) {
				controls.set( id, {
					id,
					type: option.control,
					group: option.group,
					subgroup: option.subgroup || '',
					label: translateLabel( option.controlLabel || option.label ),
					isDisabled: isDisabled( option, values ),
					all: [],
				} );
			}
			controls.get( id ).all.push( option );
		} );

	return schema.groups
		.map( ( group ) => {
			const all = [ ...controls.values() ].filter( ( control ) => control.group === group.id );
			const visible = all
				.map( ( { all: options, ...control } ) => {
					const shown = isSimple ? options.filter( isShown ) : options;
					return { ...control, options: shown, isChanged: shown.some( isChanged ) };
				} )
				.filter( ( control ) => control.options.length > 0 );
			const order = [ '', ...group.subgroups ];
			const subgroups = [ ...new Set( visible.map( ( control ) => control.subgroup ) ) ].sort(
				( a, b ) => order.indexOf( a ) - order.indexOf( b )
			);
			return {
				id: group.id,
				title: translateLabel( group.title ),
				isTabbed: Boolean( group.oneSectionAtATime ),
				isOpen: group.openIn.includes( isSimple ? 'simple' : 'advanced' ),
				total: all.length,
				controls: visible,
				subgroups: subgroups.map( ( name ) => ( {
					name,
					title: translateLabel( name ),
					controls: visible.filter( ( control ) => control.subgroup === name ),
				} ) ),
				hidden: isSimple
					? all
							.map( ( control ) =>
								control.all.filter( ( option ) => ! option.simple && isChanged( option ) )
							)
							.filter( ( options ) => options.length > 0 )
					: [],
			};
		} )
		.filter( ( panel ) => panel.controls.length > 0 || panel.hidden.length > 0 );
}
