/**
 * Options of the two blocks WordPress has, with the ones of a group in the accordion itself
 *
 * Settings that are not a look, such as "Show icon", stay in the panel of WordPress: a second
 * control would say something else. Its controls for colours, letters and borders are the ones
 * that go (hide-controls.js), since they cannot show what the theme has.
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import accordionSchema from '@shared/config/accordion-schema-generated.json';
import groupSchema from '@shared/config/accordion-group-schema-generated.json';
import tabsSchema from '@shared/config/tabs-schema-generated.json';
import { REPLACED_OPTIONS } from '@shared/config/native-generated';

const withoutControl = ( { control, ...option } ) => option;

function hideReplaced( blockType, attributes, more = [] ) {
	const replaced = [ ...REPLACED_OPTIONS[ blockType ], ...more ];
	return Object.fromEntries(
		Object.entries( attributes ).map( ( [ name, option ] ) => {
			return [ name, replaced.includes( name ) ? withoutControl( option ) : option ];
		} )
	);
}

const accordion = {
	...accordionSchema,
	groups: accordionSchema.groups.flatMap( ( group ) =>
		group.id === 'layout' ? [ ...groupSchema.groups.map( ( list ) => ( { ...list, title: 'List' } ) ), group ] : [ group ]
	),
	attributes: {
		...hideReplaced( 'accordion-group', groupSchema.attributes ),
		// The text of each title is in the title
		...hideReplaced( 'accordion', accordionSchema.attributes, [ 'badge', 'subtitle', 'title-icon-show' ] ),
	},
};
// WordPress sets the level of the titles; only "not a heading" is missing there
accordion.attributes.headingLevel = {
	...accordion.attributes.headingLevel,
	control: 'ToggleControl',
	on: 'none',
	off: accordionSchema.attributes.headingLevel.default,
	label: 'Titles are not headings',
	help: 'For titles that are not part of the structure of the page.',
	simple: false,
};

// What one item can have different from the others
const ITEM_PANELS = [ 'colors', 'typography', 'borders', 'shadows', 'icon', 'titleExtras' ];

export const ITEM_SCHEMA = {
	...accordion,
	groups: accordion.groups.filter( ( { id } ) => ITEM_PANELS.includes( id ) ),
	attributes: Object.fromEntries(
		Object.entries( accordion.attributes ).map( ( [ name, option ] ) => [
			name,
			ITEM_PANELS.includes( option.group ) ? option : withoutControl( option ),
		] )
	),
};

export const SCHEMAS = {
	accordion,
	tabs: { ...tabsSchema, attributes: hideReplaced( 'tabs', tabsSchema.attributes ) },
};

// Read by the translation tools: the labels above are translated when shown
export const getExtraLabels = () => [
	__( 'List', 'dobra-blocks' ),
	__( 'Titles are not headings', 'dobra-blocks' ),
	__( 'For titles that are not part of the structure of the page.', 'dobra-blocks' ),
];
