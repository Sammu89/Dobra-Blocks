/**
 * What the plugin adds to the sidebar of the blocks of an accordion or tabs
 *
 * The same sidebar as our own blocks have. Every part of the tabs shows all of it, so that
 * nobody has to find out which part of the block has a colour. In an accordion, one item shows
 * what it can have different from the others.
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { InspectorControls, store as blockEditorStore } from '@wordpress/block-editor';
import { Button } from '@wordpress/components';
import { useMemo } from '@wordpress/element';
import { useDispatch, useSelect } from '@wordpress/data';
import { Sidebar } from '@shared/editor/BlockSidebar';
import { IconEdge, linkIconSettings } from './accordion';
import { ITEM_SCHEMA, SCHEMAS } from './schemas';
import { useTabs } from './tabs';
import { TitleSettings } from './titles';
import { findRoot, getItemLook, useLook, useLookActions } from './useLook';
import './sidebar.scss';

const ITEM_PARTS = [ 'core/accordion-item', 'core/accordion-heading', 'core/accordion-panel' ];
const CUSTOM_CONTROLS = { 'title-icon-position': IconEdge };

function ItemIntro( { rootId } ) {
	const { selectBlock } = useDispatch( blockEditorStore );
	return (
		<p className="dobra-blocks-help">
			{ __( 'What you change here is only for this item.', 'dobra-blocks' ) }{ ' ' }
			<Button variant="link" onClick={ () => selectBlock( rootId ) }>
				{ __( 'Change all of them', 'dobra-blocks' ) }
			</Button>
		</p>
	);
}

// What the titles have, one by one: simple mode only has the options of these while there are any
function useParts( rootId ) {
	const found = useSelect(
		( select ) => {
			const { getBlockAttributes, getClientIdsOfDescendants } = select( blockEditorStore );
			const titles = getClientIdsOfDescendants( [ rootId ] ).map( ( id ) => getBlockAttributes( id ) );
			return [
				titles.some( ( title ) => title?.dobraSubtitle ) && 'subtitle',
				titles.some( ( title ) => title?.dobraBadge ) && 'badge',
				titles.some( ( title ) => title?.dobraIcon ) && 'icon',
			]
				.filter( Boolean )
				.join( ' ' );
		},
		[ rootId ]
	);
	return useMemo( () => found.split( ' ' ), [ found ] );
}

function Controls( { name, clientId, rootId, itemId, look, actions } ) {
	const { ids, activeIndex } = useTabs( look.blockType === 'tabs' ? rootId : undefined );
	const uses = useParts( rootId );
	const headingId = useSelect(
		( select ) => {
			const { getBlockName, getBlockOrder } = select( blockEditorStore );
			return itemId && getBlockOrder( itemId ).find( ( id ) => getBlockName( id ) === 'core/accordion-heading' );
		},
		[ itemId ]
	);
	const tab = { 'core/tab-list': ids[ activeIndex ], 'core/tab-panel': clientId }[ name ];
	return (
		<>
			{ headingId && (
				<TitleSettings
					panelId={ clientId }
					titleId={ headingId }
					title={ __( 'This title', 'dobra-blocks' ) }
				/>
			) }
			{ tab && (
				<TitleSettings
					key={ tab }
					panelId={ clientId }
					titleId={ tab }
					/* translators: %d: Position of a tab */
					title={ sprintf( __( 'Tab %d', 'dobra-blocks' ), ids.indexOf( tab ) + 1 ) }
					isTab
				/>
			) }
			<InspectorControls>
				<Sidebar
					schema={ itemId ? ITEM_SCHEMA : SCHEMAS[ look.blockType ] }
					clientId={ clientId }
					attributes={ look.values }
					expected={ look.expected }
					save={ actions.save }
					selector={ itemId ? undefined : actions.selector }
					intro={ itemId && <ItemIntro rootId={ rootId } /> }
					note={ itemId ? __( 'The same colors as the other items.', 'dobra-blocks' ) : undefined }
					uses={ uses }
					customControls={ CUSTOM_CONTROLS }
				/>
			</InspectorControls>
		</>
	);
}

function WithActions( { Edit, look: rootLook, rootId, ...props } ) {
	const isItem = ITEM_PARTS.includes( props.name );
	const { itemId, options, title } = useSelect(
		( select ) => {
			if ( ! isItem ) {
				return {};
			}
			const { getBlockAttributes, getBlockName, getBlockOrder, getBlockRootClientId } = select( blockEditorStore );
			const id = props.name === 'core/accordion-item' ? props.clientId : getBlockRootClientId( props.clientId );
			const heading = getBlockOrder( id ).find( ( child ) => getBlockName( child ) === 'core/accordion-heading' );
			return {
				itemId: id,
				options: getBlockAttributes( id )?.dobraOptions,
				title: getBlockAttributes( heading ) || undefined,
			};
		},
		[ isItem, props.name, props.clientId ]
	);
	const look = useMemo(
		() => ( isItem ? getItemLook( rootLook, options, title ) : rootLook ),
		[ isItem, rootLook, options, title ]
	);
	const actions = useLookActions( rootId, look, itemId || rootId );
	const linked = props.name === 'core/accordion' ? linkIconSettings( props, look, actions ) : {};
	return (
		<>
			{ props.isSelected && (
				<Controls { ...props } rootId={ rootId } itemId={ itemId } look={ look } actions={ actions } />
			) }
			<Edit { ...props } { ...linked } />
		</>
	);
}

/**
 * @param {Function} Edit Edit function of a block
 * @return {Function} The same, with our options in the sidebar
 */
export const withSidebar = ( Edit ) =>
	function EditWithSidebar( props ) {
		const rootId = useSelect(
			( select ) => findRoot( select( blockEditorStore ), props.clientId ),
			[ props.clientId ]
		);
		const look = useLook( rootId );
		return look ? (
			<WithActions { ...props } Edit={ Edit } look={ look } rootId={ rootId } />
		) : (
			<Edit { ...props } />
		);
	};
