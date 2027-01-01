/**
 * Conversion of the accordion, details and tabs blocks of WordPress into the ones of the plugin
 *
 * The look is not brought: the new blocks start with the default theme.
 *
 * @package
 * @since 1.0.0
 */

import { createBlock } from '@wordpress/blocks';
import { decodeEntities } from '@wordpress/html-entities';
import { toStoredText } from './plain-text';

const ACCORDION = 'dobra-blocks/accordion';

const findChild = ( block, name ) => block.innerBlocks.find( ( child ) => child.name === name );

// WordPress gives some texts as objects
const toHtml = ( value ) => String( value ?? '' );
const toText = ( value ) => decodeEntities( toHtml( value ).replace( /<[^>]*>/g, '' ) ).trim();

const createAccordion = ( { summary, showContent, anchor }, innerBlocks ) =>
	createBlock(
		ACCORDION,
		{ title: toHtml( summary ), initiallyOpen: !! showContent, ...( anchor && { anchor } ) },
		innerBlocks
	);

// One "details" block becomes an accordion
export const accordionTransforms = {
	from: [ { type: 'block', blocks: [ 'core/details' ], transform: createAccordion } ],
};

export const groupTransforms = [
	{
		type: 'block',
		blocks: [ 'core/accordion' ],
		transform: ( { autoclose, headingLevel, anchor }, innerBlocks ) =>
			createBlock(
				'dobra-blocks/accordion-group',
				{ oneAtATime: !! autoclose, ...( anchor && { anchor } ) },
				innerBlocks.map( ( item ) => {
					const heading = findChild( item, 'core/accordion-heading' )?.attributes || {};
					return createBlock(
						ACCORDION,
						{
							title: toHtml( heading.title ),
							headingLevel: `h${ heading.level || headingLevel || 3 }`,
							initiallyOpen: !! item.attributes.openByDefault,
							...( item.attributes.anchor && { anchor: item.attributes.anchor } ),
						},
						findChild( item, 'core/accordion-panel' )?.innerBlocks || []
					);
				} )
			),
	},
	{
		type: 'block',
		blocks: [ 'core/details' ],
		isMultiBlock: true,
		transform: ( attributes, innerBlocks ) =>
			createBlock(
				'dobra-blocks/accordion-group',
				// The ones with the same name already close each other
				{
					oneAtATime:
						!! attributes[ 0 ].name &&
						attributes.every( ( { name } ) => name === attributes[ 0 ].name ),
				},
				attributes.map( ( values, index ) => createAccordion( values, innerBlocks[ index ] ) )
			),
	},
];

export const tabsTransforms = {
	from: [
		{
			type: 'block',
			blocks: [ 'core/tabs' ],
			transform: ( { anchor }, innerBlocks ) => {
				const panels = findChild( { innerBlocks }, 'core/tab-panels' )?.innerBlocks || [];
				return createBlock(
					'dobra-blocks/tabs',
					{ ...( anchor && { anchor } ) },
					panels.map( ( panel ) =>
						createBlock(
							'dobra-blocks/tab-panel',
							{
								title: toStoredText( toText( panel.attributes.label ) ),
								...( panel.attributes.anchor && { linkName: panel.attributes.anchor } ),
							},
							panel.innerBlocks
						)
					)
				);
			},
		},
	],
};
