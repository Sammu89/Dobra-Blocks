/**
 * Classes, variables and data attributes of the page on the blocks of WordPress in the editor
 *
 * @package
 * @since 1.0.0
 */

import { useSelect } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import {
	accordionBehaviors,
	accordionGroupBehaviors,
	tabsBehaviors,
} from '@shared/config/behaviors-generated';
import accordionVars from '@shared/config/accordion-css-vars-generated.json';
import tabsVars from '@shared/config/tabs-css-vars-generated.json';
import { getGroupBackdrop } from '@shared/editor/group-backdrop';
import { useResponsiveDevice } from '@shared/hooks/useResponsiveDevice';
import { getBehaviorAttributes } from '@shared/utils/behaviors';
import { buildEditorCssVars } from '@shared/utils/css-vars';
import { getAlignmentClass } from '@shared/utils/getAlignmentClass';
import { readIconAttributes } from '@shared/utils/icon-attributes';
import { getDisabledBorderVars } from '@shared/utils/tabs-borders';
import { getThemeClass } from '@shared/utils/theme-class';
import { getWidthRatioVars } from '@shared/utils/width-ratio';
import { readNativeOptions } from './look';
import { useParentLook } from './parent-look';
import { useTabs } from './tabs';

// Always the same list: another one would draw the block again
const NONE = [];

const getTheme = ( { blockType, theme } ) => getThemeClass( blockType, theme );

const PROPS = {
	'core/accordion': ( { values }, { items } ) => ( {
		className: 'dobra-accordion-group',
		...getBehaviorAttributes( accordionGroupBehaviors, values, true ),
		...getGroupBackdrop( items.map( ( options ) => ( { ...values, ...options } ) ) ),
	} ),

	'core/accordion-item': ( look, { device, title } ) => {
		const own = readNativeOptions( 'accordion', 'core/accordion-heading', title || {}, look.values );
		[ 'text', 'background' ].forEach( ( part ) => {
			// A colour chosen for one title is also its colour under the mouse
			if ( own[ `title-color-${ part }` ] ) {
				own[ `title-color-${ part }-hover` ] = own[ `title-color-${ part }` ];
			}
		} );
		const values = { ...look.values, ...own };
		return {
			className: [
				'dobra-accordion',
				getTheme( look ),
				`dobra-align-${ values.accordionHorizontalAlign || 'center' }`,
				values[ 'title-typography-no-line-break' ] === 'nowrap' && 'title-no-wrap',
			]
				.filter( Boolean )
				.join( ' ' ),
			style: {
				...buildEditorCssVars( accordionVars, { ...values, ...readIconAttributes( 'accordion', values ) } ),
				...getWidthRatioVars( values.accordionWidth ),
			},
			...getBehaviorAttributes( accordionBehaviors, values, true ),
			'data-dobra-device': device,
		};
	},

	'core/accordion-panel': () => ( { className: 'accordion-content accordion-content-inner' } ),

	'core/tabs': ( look, { device, activeIndex } ) => {
		const { values } = look;
		const isStacked = values.mobileLayout === 'accordion' && device === 'mobile';
		return {
			className: `dobra-tabs ${ getTheme( look ) } ${ getAlignmentClass( values.tabsHorizontalAlign ) }${
				isStacked ? ' is-stacked' : ''
			}`,
			style: {
				...buildEditorCssVars( tabsVars, { ...values, ...readIconAttributes( 'tabs', values ) } ),
				...getWidthRatioVars( values.tabsWidth ),
				...( isStacked && { '--dobra-open-tab': activeIndex } ),
				...getDisabledBorderVars( values ),
			},
			...getBehaviorAttributes( tabsBehaviors, values, true ),
			'data-button-text-align': values.tabButtonTextAlign || 'center',
			'data-dobra-device': device,
		};
	},

	'core/tab-panels': () => ( { className: 'tabs-panels' } ),
	'core/tab-panel': () => ( { className: 'tab-panel is-active active' } ),
};

function EnhancedBlock( { BlockListBlock, ...props } ) {
	const { clientId, name } = props;
	const look = useParentLook( clientId );
	const device = useResponsiveDevice();
	const title = useSelect(
		( select ) => {
			const { getBlockAttributes, getBlockOrder } = select( blockEditorStore );
			return name === 'core/accordion-item' ? getBlockAttributes( getBlockOrder( clientId )[ 0 ] ) : null;
		},
		[ clientId, name ]
	);
	const items = useSelect(
		( select ) => {
			const { getBlocks } = select( blockEditorStore );
			return name === 'core/accordion' ? getBlocks( clientId ) : NONE;
		},
		[ clientId, name ]
	).map( ( { attributes } ) => attributes.dobraOptions );
	const { activeIndex } = useTabs( name === 'core/tabs' ? clientId : undefined );
	if ( ! look?.isEnhanced ) {
		return <BlockListBlock { ...props } />;
	}
	const { className, style, ...added } = PROPS[ name ]( look, { device, title, items, activeIndex } );
	const before = props.wrapperProps || {};
	return (
		<BlockListBlock
			{ ...props }
			wrapperProps={ {
				...before,
				...added,
				className: `${ before.className || '' } ${ className }`.trim(),
				style: { ...before.style, ...style },
			} }
		/>
	);
}

/**
 * @param {Function} BlockListBlock Block in the canvas
 * @return {Function} The same, with our props on the blocks we add to
 */
export const withLook = ( BlockListBlock ) => ( props ) =>
	PROPS[ props.name ] ? (
		<EnhancedBlock { ...props } BlockListBlock={ BlockListBlock } />
	) : (
		<BlockListBlock { ...props } />
	);
