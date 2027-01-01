/**
 * WordPress's own Tabs in the editor, with what the plugin adds
 *
 * @package
 * @since 1.0.0
 */

import { Children, cloneElement, Fragment, isValidElement } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { decodeEntities } from '@wordpress/html-entities';
import { useResponsiveDevice } from '@shared/hooks/useResponsiveDevice';
import { readIconAttributes } from '@shared/utils/icon-attributes';
import { renderIconWrapper } from '@shared/utils/icon-renderer';
import { renderTabButtons } from '@shared/utils/tab-buttons';
import { useParentLook } from './parent-look';

const NO_TABS = [];

/**
 * Tabs of a block, and the one that is open in the editor
 *
 * @param {string|undefined} rootId Client id of core/tabs
 * @return {Object} ids and activeIndex
 */
export function useTabs( rootId ) {
	return useSelect(
		( select ) => {
			const { getBlockAttributes, getBlockName, getBlockOrder } = select( blockEditorStore );
			const panelsId = getBlockOrder( rootId ).find( ( id ) => getBlockName( id ) === 'core/tab-panels' );
			const { editorActiveTabIndex, activeTabIndex = 0 } = getBlockAttributes( rootId ) || {};
			return {
				ids: panelsId ? getBlockOrder( panelsId ) : NO_TABS,
				activeIndex: editorActiveTabIndex ?? activeTabIndex,
			};
		},
		[ rootId ]
	);
}
const isTabButton = ( element ) => isValidElement( element ) && element.props.role === 'tab';

/**
 * Change the row of buttons inside what WordPress draws
 *
 * @param {*}        element Element or list of elements
 * @param {Function} change  Receives the buttons, returns what to draw instead
 * @return {*} The same, with the new buttons
 */
function replaceButtons( element, change ) {
	if ( ! isValidElement( element ) || ! element.props.children ) {
		return element;
	}
	const children = Children.toArray( element.props.children );
	if ( children.length > 0 && children.every( isTabButton ) ) {
		return cloneElement(
			element,
			{ className: `${ element.props.className || '' } tabs-list` },
			change( children )
		);
	}
	return element.type === Fragment
		? cloneElement( element, undefined, ...children.map( ( child ) => replaceButtons( child, change ) ) )
		: element;
}

/**
 * Titles of the tabs, made of the buttons of WordPress: writing, adding, removing and moving
 * a tab stay as they are there
 *
 * @param {Object}   props      Block props
 * @param {Function} props.edit Edit function of core/tab-list
 * @param {Object}   props.look Result of useLook()
 */
function Titles( { edit, look, ...props } ) {
	const { values } = look;
	const isStacked = useResponsiveDevice() === 'mobile' && values.mobileLayout === 'accordion';
	const tabs = useSelect(
		( select ) => {
			const { getBlockRootClientId, getBlocks } = select( blockEditorStore );
			return getBlocks( getBlockRootClientId( props.clientId ) ).find(
				( { name } ) => name === 'core/tab-panels'
			)?.innerBlocks;
		},
		[ props.clientId ]
	);
	const icon = readIconAttributes( 'tabs', values );

	// Called as a function, always the same one, to reach the buttons it returns
	return replaceButtons( edit( props ), ( buttons ) =>
		renderTabButtons( {
			tabs: buttons.map( ( button, index ) => {
				const { dobraIcon, dobraSubtitle, dobraBadge, dobraHidden } = tabs?.[ index ]?.attributes || {};
				return {
					tabId: tabs?.[ index ]?.clientId,
					icon: dobraIcon,
					subtitle: decodeEntities( dobraSubtitle || '' ),
					badge: decodeEntities( dobraBadge || '' ),
					isDisabled: dobraHidden,
				};
			} ),
			currentTab: buttons.findIndex( ( { props: button } ) => button[ 'aria-selected' ] ),
			headingLevel: values.headingLevel,
			iconPosition: values[ 'tab-icon-position' ],
			renderIcon: () =>
				renderIconWrapper(
					icon.iconInactiveSource,
					icon.iconActiveSource,
					icon.useDifferentIcons,
					icon.showIcon,
					'tab'
				),
			renderText: ( tab, index ) =>
				cloneElement( buttons[ index ].props.children, { className: 'tab-title tab-button-text' } ),
			getButtonProps: ( tab, index ) => {
				// Colours, borders and spaces come from the theme
				const { children, className, style, ...button } = buttons[ index ].props;
				return {
					...button,
					style: tab.isDisabled ? { opacity: 0.5 } : undefined,
				};
			},
			isStacked,
		} )
	);
}

/**
 * @param {Function} Edit Edit function of core/tab-list
 * @return {Function} The same, with our titles when the tabs have a look of ours
 */
export const withTitles = ( Edit ) =>
	function TabTitles( props ) {
		const look = useParentLook( props.clientId );
		return look?.isEnhanced ? <Titles { ...props } edit={ Edit } look={ look } /> : <Edit { ...props } />;
	};
