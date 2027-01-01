/**
 * Accordion Group Block - Edit Component
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { decodeEntities } from '@wordpress/html-entities';
import { useMemo } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import { store as blockEditorStore, useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';
import { BlockSidebar } from '@shared/editor/BlockSidebar';
import accordionSchema from '@shared/config/accordion-schema-generated.json';
import schema from '@shared/config/accordion-group-schema-generated.json';
import { accordionGroupBehaviors } from '@shared/config/behaviors-generated';
import { getGroupBackdrop } from '@shared/editor/group-backdrop';
import { getBehaviorAttributes } from '@shared/utils/behaviors';

const ACCORDION = 'dobra-blocks/accordion';

// The + button adds an accordion that looks like the one before it
const NEXT_ACCORDION = {
	name: ACCORDION,
	attributesToCopy: [
		'currentTheme',
		'customizations',
		'headingLevel',
		'accordionWidth',
		'accordionHorizontalAlign',
		...Object.entries( accordionSchema.attributes )
			.filter( ( [ , option ] ) => option.themeable )
			.map( ( [ name ] ) => name ),
	],
};

/**
 * @param {Object}   props               Block props
 * @param {Object}   props.attributes    Block attributes
 * @param {Function} props.setAttributes Attribute setter
 * @param {string}   props.clientId      Block in the editor
 * @return {JSX.Element} Edit component
 */
export default function Edit( { attributes, setAttributes, clientId } ) {
	const { oneAtATime, showToggleAll, toggleAllStyle, toggleAllAlign, showSearch, searchPlaceholder } =
		attributes;
	const accordions = useSelect( ( select ) => select( blockEditorStore ).getBlocks( clientId ), [ clientId ] );
	const backdrop = useMemo(
		() => getGroupBackdrop( accordions.map( ( accordion ) => accordion.attributes ) ),
		[ accordions ]
	);
	const { children, ...blockProps } = useInnerBlocksProps(
		useBlockProps( {
			className: 'dobra-accordion-group',
			...getBehaviorAttributes( accordionGroupBehaviors, attributes, true ),
			...backdrop,
		} ),
		{
			allowedBlocks: [ ACCORDION ],
			template: [ [ ACCORDION ], [ ACCORDION ], [ ACCORDION ] ],
			defaultBlock: NEXT_ACCORDION,
			directInsert: true,
			// Their names in WordPress 6.3
			__experimentalDefaultBlock: NEXT_ACCORDION,
			__experimentalDirectInsert: true,
		}
	);

	return (
		<>
			<BlockSidebar
				schema={ schema }
				clientId={ clientId }
				attributes={ attributes }
				setAttributes={ setAttributes }
			/>
			<div { ...blockProps }>
				{ showSearch && (
					<div className="accordion-group-search">
						{ /* Not a real field: here it would do nothing */ }
						<span className="accordion-group-search-preview">
							{ decodeEntities( searchPlaceholder || '' ).trim() || __( 'Search', 'dobra-blocks' ) }
						</span>
					</div>
				) }
				{ showToggleAll && ! oneAtATime && (
					<div className={ `accordion-group-actions is-${ toggleAllAlign }` }>
						{ /* Not a real button: here it would do nothing */ }
						<span
							className={ `accordion-group-toggle is-${ toggleAllStyle }${
								toggleAllStyle === 'button' ? ' wp-element-button' : ''
							}` }
						>
							{ __( 'Open all', 'dobra-blocks' ) }
						</span>
					</div>
				) }
				{ children }
			</div>
		</>
	);
}
