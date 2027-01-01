/**
 * Tabs Block - Edit Component
 *
 * Editor interface for tabs block with full theme integration.
 * Uses shared UI components and cascade resolution.
 * Supports horizontal/vertical orientation and responsive fallback.
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { decodeEntities } from '@wordpress/html-entities';
import { escapeHTML } from '@wordpress/escape-html';
import { useBlockProps, InnerBlocks, RichText } from '@wordpress/block-editor';
import { PanelBody, Button } from '@wordpress/components';
import { chevronDown, chevronUp, plus, trash } from '@wordpress/icons';
import { createBlock } from '@wordpress/blocks';
import { useSelect, useDispatch } from '@wordpress/data';
import { useEffect, useState, useMemo } from '@wordpress/element';

import { generateUniqueId } from '@shared/utils/id-generator';
import { useThemeManager } from '@shared/hooks/useThemeManager';
import { useMotionPreview } from '@shared/hooks/useMotionPreview';
import { readIconAttributes } from '@shared/utils/icon-attributes';
import { getAlignmentClass } from '@shared/utils/getAlignmentClass';
import { useResponsiveDevice } from '@shared/hooks/useResponsiveDevice';
import { renderIconWrapper } from '@shared/utils/icon-renderer';
import { BlockSidebar } from '@shared/editor/BlockSidebar';
import { TabSettings } from '@shared/editor/TabSettings';
import { HStack } from '@shared/editor/native';
import { getDisabledBorderVars } from '@shared/utils/tabs-borders';
import { renderTabButtons } from '@shared/utils/tab-buttons';
import { getBehaviorAttributes } from '@shared/utils/behaviors';
import { tabsBehaviors } from '@shared/config/behaviors-generated';
import { toStoredText } from '@shared/utils/plain-text';
import { getWidthRatioVars } from '@shared/utils/width-ratio';
import cssVars from '@shared/config/tabs-css-vars-generated.json';
import { buildEditorCssVars } from '@shared/utils/css-vars';
import tabsSchema from '@shared/config/tabs-schema-generated.json';

const TAB_PANEL = 'dobra-blocks/tab-panel';
const MAX_TABS = 20;

/**
 * Title of a new tab
 *
 * @param {number} number Place of the tab, from 1
 * @return {string} Title
 */
const getNewTitle = ( number ) =>
	/* translators: %d: Tab number */
	sprintf( __( 'Tab %d', 'dobra-blocks' ), number );

// The same array every time: WordPress compares it
const START_TEMPLATE = [ 1, 2, 3 ].map( ( number ) => [ TAB_PANEL, { title: getNewTitle( number ) } ] );

/**
 * Tabs Edit Component
 *
 * @param {Object}   props               Block props
 * @param {Object}   props.attributes    Block attributes
 * @param {Function} props.setAttributes Attribute setter
 * @param {string}   props.clientId      Block client ID
 * @param {boolean}  props.isSelected    Whether the block is selected
 * @return {JSX.Element} Edit component
 */
export default function Edit( { attributes, setAttributes, clientId, isSelected } ) {
	// Local state for active tab in editor
	const [ activeTab, setActiveTab ] = useState( attributes.currentTab || 0 );

	const { __unstableMarkNextChangeAsNotPersistent: skipUndo } = useDispatch( 'core/block-editor' );

	// Get tab-panel children
	const { tabPanels, isInUse } = useSelect(
		( select ) => {
			const { getBlocks, isBlockSelected, hasSelectedInnerBlock } = select( 'core/block-editor' );
			return {
				tabPanels: getBlocks( clientId ),
				isInUse: isBlockSelected( clientId ) || hasSelectedInnerBlock( clientId, true ),
			};
		},
		[ clientId ]
	);

	// WordPress turns "&" into "&amp;" in the posts of people who cannot save any HTML
	const readTab = ( { attributes: { title, subtitle, badge, ...tab } } ) => ( {
		...tab,
		title: decodeEntities( title || '' ),
		...( subtitle && { subtitle: decodeEntities( subtitle ) } ),
		...( badge && { badge: decodeEntities( badge ) } ),
	} );

	// Update currentTab attribute when activeTab state changes
	useEffect( () => {
		if ( ( attributes.currentTab || 0 ) !== activeTab ) {
			// Editor state for the tab panels: not an option, never saved
			skipUndo();
			setAttributes( { currentTab: activeTab } );
		}
	}, [ activeTab, attributes.currentTab, setAttributes, skipUndo ] );

	// Sync tabsData attribute with inner blocks for server-side button rendering
	useEffect( () => {
		const newTabsData = tabPanels.map( ( panel ) => {
			const { tabId, title, isDisabled, icon, subtitle, badge } = readTab( panel );
			return {
				tabId: tabId || `tab-${ panel.clientId }`,
				title: toStoredText( title ),
				isDisabled: isDisabled || false,
				...( icon && { icon } ),
				...( subtitle && { subtitle: toStoredText( subtitle ) } ),
				...( badge && { badge: toStoredText( badge ) } ),
			};
		} );

		// Only update if data actually changed (avoid infinite loops)
		const currentJSON = JSON.stringify( attributes.tabsData || [] );
		const newJSON = JSON.stringify( newTabsData );

		if ( currentJSON !== newJSON ) {
			setAttributes( { tabsData: newTabsData } );
		}
	}, [ tabPanels, attributes.tabsData, setAttributes ] );

	const responsiveDevice = useResponsiveDevice();

	const themeManager = useThemeManager( {
		blockType: 'tabs',
		schema: tabsSchema,
		attributes,
		setAttributes,
	} );

	// SOURCE OF TRUTH: attributes = merged state (what you see in sidebar)
	const effectiveValues = useMemo(
		() => ( { ...attributes, ...readIconAttributes( 'tabs', attributes ) } ),
		[ attributes ]
	);

	// Get dispatch for block manipulation
	const { insertBlock, removeBlock, updateBlockAttributes, moveBlockToPosition } =
		useDispatch( 'core/block-editor' );

	/**
	 * Add new tab next to active tab (or at end if no active tab)
	 * @param {number} afterIndex - Index after which to insert the new tab (optional)
	 */
	const addTab = ( afterIndex = null ) => {
		if ( tabPanels.length >= MAX_TABS ) {
			alert( __( 'Maximum of 20 tabs allowed', 'dobra-blocks' ) );
			return;
		}

		const insertIndex = afterIndex !== null ? afterIndex + 1 : tabPanels.length;
		const newBlock = createBlock( TAB_PANEL, {
			tabId: `tab-${ generateUniqueId() }`,
			title: getNewTitle( tabPanels.length + 1 ),
			isDisabled: false,
		} );
		insertBlock( newBlock, insertIndex, clientId );
		// Switch to newly created tab
		setActiveTab( insertIndex );
	};

	/**
	 * Remove tab by index with confirmation
	 * @param index
	 */
	const removeTab = ( index ) => {
		// Min 1 tab validation
		if ( tabPanels.length <= 1 ) {
			alert( __( 'You must keep at least 1 tab', 'dobra-blocks' ) );
			return;
		}

		// Show confirmation warning
		const tabTitle = tabPanels[ index ]?.attributes?.title || sprintf(
				/* translators: %d: Tab number */
				__( 'Tab %d', 'dobra-blocks' ),
				index + 1
			);
		const confirmed = window.confirm(
			sprintf(
				/* translators: %s: Tab title */
				__(
					'Are you sure you want to delete "%s"? This action cannot be undone.',
					'dobra-blocks'
				),
				tabTitle
			)
		);

		if ( ! confirmed ) {
			return;
		}

		const blockToRemove = tabPanels[ index ];
		removeBlock( blockToRemove.clientId );

		// Adjust active tab if needed
		if ( activeTab >= tabPanels.length - 1 ) {
			setActiveTab( Math.max( 0, tabPanels.length - 2 ) );
		}
	};

	/**
	 * Update attributes of a tab
	 * @param {number} index   Tab
	 * @param {Object} updates Attributes that change
	 */
	const updateTab = ( index, updates ) => {
		const block = tabPanels[ index ];
		if ( block ) {
			updateBlockAttributes( block.clientId, updates );
		}
	};

	/**
	 * Move tab up (to lower index)
	 * @param {number} index - Current index of the tab
	 */
	const moveTabUp = ( index ) => {
		if ( index <= 0 ) {
			return; // Already at the top
		}
		const block = tabPanels[ index ];
		moveBlockToPosition( block.clientId, clientId, clientId, index - 1 );
		// Update active tab to follow the moved block
		if ( activeTab === index ) {
			setActiveTab( index - 1 );
		} else if ( activeTab === index - 1 ) {
			setActiveTab( index );
		}
	};

	/**
	 * Move tab down (to higher index)
	 * @param {number} index - Current index of the tab
	 */
	const moveTabDown = ( index ) => {
		if ( index >= tabPanels.length - 1 ) {
			return; // Already at the bottom
		}
		const block = tabPanels[ index ];
		moveBlockToPosition( block.clientId, clientId, clientId, index + 1 );
		// Update active tab to follow the moved block
		if ( activeTab === index ) {
			setActiveTab( index + 1 );
		} else if ( activeTab === index + 1 ) {
			setActiveTab( index );
		}
	};

	/**
	 * Switch active tab
	 * @param index
	 */
	const switchTab = ( index ) => {
		if ( tabPanels[ index ] ) {
			setActiveTab( index );
		}
	};

	/**
	 * Render icon wrapper with both inactive and active states
	 * Uses shared utility function adapted for tabs editor
	 * In edit mode, always shows inactive icon
	 */
	const renderIcon = () => {
		// Use shared renderIconWrapper utility
		// Note: renderIconWrapper handles showIcon check internally
		return renderIconWrapper(
			effectiveValues.iconInactiveSource,
			effectiveValues.iconActiveSource,
			effectiveValues.useDifferentIcons,
			effectiveValues.showIcon,
			'tab'
		);
	};

	const editorCSSVars = {
		...buildEditorCssVars( cssVars, effectiveValues ),
		...getWidthRatioVars( attributes.tabsWidth ),
	};

	// The page stylesheet draws the block; the editor only hands it the current values
	const isStacked = effectiveValues.mobileLayout === 'accordion' && responsiveDevice === 'mobile';
	const rootStyles = {
		...editorCSSVars, // All CSS variables including decomposed
		// The open panel goes below its button (editor.scss)
		...( isStacked && { '--dobra-open-tab': activeTab } ),
		...getDisabledBorderVars( attributes ),
	};

	const ref = useMotionPreview( {
		blockType: 'tabs',
		attributes,
		isSelected,
		panel: '.tab-panel.is-active',
	} );
	const blockProps = useBlockProps( {
		ref,
		className: `dobra-tabs ${ getAlignmentClass( attributes.tabsHorizontalAlign ) }${
			isStacked ? ' is-stacked' : ''
		}`,
		style: rootStyles,
		...getBehaviorAttributes( tabsBehaviors, effectiveValues, true ),
		'data-button-text-align': effectiveValues.tabButtonTextAlign || 'center',
		'data-dobra-device': responsiveDevice,
	} );

	const blockContentJSX = (
		<div { ...blockProps }>
			<div
				className="tabs-list"
				role="tablist"
				aria-orientation={
					( attributes.orientation || 'horizontal' ) === 'horizontal' ? 'horizontal' : 'vertical'
				}
			>
				{ renderTabButtons( {
					tabs: tabPanels.map( ( panel ) => ( {
						...readTab( panel ),
						tabId: panel.attributes.tabId || `tab-${ panel.clientId }`,
					} ) ),
					currentTab: activeTab,
					headingLevel: effectiveValues.headingLevel,
					iconPosition: effectiveValues.iconPosition,
					renderIcon,
					renderText: ( tab, index ) => (
						<RichText
							tagName="span"
							className="tab-title tab-button-text"
							value={ escapeHTML( tab.title || '' ) }
							onChange={ ( title ) =>
								// Titles are stored as plain text, not HTML
								updateTab( index, { title: toStoredText( decodeEntities( title ) ) } )
							}
							placeholder={ sprintf(
				/* translators: %d: Tab number */
				__( 'Tab %d', 'dobra-blocks' ),
				index + 1
			) }
							allowedFormats={ [] }
							disableLineBreaks
						/>
					),
					getButtonProps: ( tab, index ) => ( {
						onClick: () => switchTab( index ),
						// Firefox gives no click when the text being edited is inside the button
						onFocus: () => switchTab( index ),
						style: tab.isDisabled ? { opacity: 0.5 } : undefined,
					} ),
					isStacked,
				} ) }
				{ ( isInUse || tabPanels.length === 0 ) && tabPanels.length < MAX_TABS && (
					<Button
						className="dobra-blocks-add-tab"
						icon={ plus }
						label={ __( 'Add a tab', 'dobra-blocks' ) }
						onClick={ () => addTab() }
					/>
				) }
			</div>

			<div className="tabs-panels">
				<InnerBlocks
					allowedBlocks={ [ TAB_PANEL ] }
					template={ START_TEMPLATE }
					templateLock={ false }
					// Tabs are added with the + button of the row
					renderAppender={ false }
				/>
			</div>
		</div>
	);

	return (
		<>
			<BlockSidebar
				schema={ tabsSchema }
				clientId={ clientId }
				attributes={ attributes }
				setAttributes={ setAttributes }
				themeManager={ themeManager }
				uses={ [ 'subtitle', 'badge', 'icon' ].filter( ( part ) =>
					tabPanels.some( ( panel ) => {
						const value = panel.attributes[ part ];
						return part === 'icon' ? value?.value : value;
					} )
				) }
			>
				<PanelBody
					title={ __( 'Tabs Management', 'dobra-blocks' ) }
					initialOpen={ false }
				>
					<div className="tabs-management">
						{ tabPanels.map( ( panel, index ) => {
							const title =
								readTab( panel ).title ||
								sprintf(
									/* translators: %d: Tab number */
									__( 'Tab %d', 'dobra-blocks' ),
									index + 1
								);
							const isOpen = index === activeTab;
							return (
								<div key={ panel.clientId } className="dobra-blocks-tab">
									<HStack spacing={ 0 }>
										<Button
											className="dobra-blocks-tab__title"
											aria-expanded={ isOpen }
											onClick={ () => switchTab( index ) }
										>
											{ title }
										</Button>
										<Button
											size="small"
											icon={ chevronUp }
											/* translators: %s: Tab title */
											label={ sprintf( __( 'Move “%s” up', 'dobra-blocks' ), title ) }
											disabled={ index === 0 }
											onClick={ () => moveTabUp( index ) }
										/>
										<Button
											size="small"
											icon={ chevronDown }
											/* translators: %s: Tab title */
											label={ sprintf( __( 'Move “%s” down', 'dobra-blocks' ), title ) }
											disabled={ index === tabPanels.length - 1 }
											onClick={ () => moveTabDown( index ) }
										/>
										<Button
											size="small"
											icon={ trash }
											/* translators: %s: Tab title */
											label={ sprintf( __( 'Remove “%s”', 'dobra-blocks' ), title ) }
											isDestructive
											disabled={ tabPanels.length === 1 }
											onClick={ () => removeTab( index ) }
										/>
									</HStack>
									{ isOpen && (
										<TabSettings
											attributes={ panel.attributes }
											onChange={ ( updates ) => updateTab( index, updates ) }
										/>
									) }
								</div>
							);
						} ) }
						<Button variant="primary" onClick={ () => addTab() }>
							{ __( '+ Add Tab', 'dobra-blocks' ) }
						</Button>
					</div>
				</PanelBody>
			</BlockSidebar>
			{ themeManager.themesLoaded ? (
				blockContentJSX
			) : (
				<div { ...blockProps }>
					<div className="tabs-loading">
						<p>{ __( 'Loading themes…', 'dobra-blocks' ) }</p>
					</div>
				</div>
			) }
		</>
	);
}
