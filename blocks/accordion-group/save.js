/**
 * Accordion Group Block - Save Component
 *
 * @package
 * @since 1.0.0
 */

import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';
import { accordionGroupBehaviors } from '@shared/config/behaviors-generated';
import { getBehaviorAttributes } from '@shared/utils/behaviors';

/**
 * @param {Object} props            Block props
 * @param {Object} props.attributes Block attributes
 * @return {JSX.Element} Saved HTML
 */
export default function Save( { attributes } ) {
	const blockProps = useBlockProps.save( {
		className: 'dobra-accordion-group',
		...getBehaviorAttributes( accordionGroupBehaviors, attributes ),
	} );
	return <div { ...useInnerBlocksProps.save( blockProps ) } />;
}
