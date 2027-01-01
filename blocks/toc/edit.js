/**
 * TOC Block - Edit Component
 *
 * Handles block rendering in the WordPress editor with:
 * - Automatic heading detection from post content
 * - Theme management integration
 * - Hiding, renaming and moving entries
 * - Live preview of TOC structure
 *
 * @package
 * @since 1.0.0
 */

import { useEffect, useMemo, useCallback, useState } from '@wordpress/element';
import { useBlockProps, store as blockEditorStore } from '@wordpress/block-editor';
import { decodeEntities } from '@wordpress/html-entities';
import { __, sprintf } from '@wordpress/i18n';
import { serialize } from '@wordpress/blocks';
import { useSelect } from '@wordpress/data';
import { getTextOfHtml } from '@shared/utils/heading-text';
import { generateUniqueId } from '@shared/utils/id-generator';
import { useThemeManager } from '@shared/hooks/useThemeManager';
import { useMotionPreview } from '@shared/hooks/useMotionPreview';
import { readIconAttributes } from '@shared/utils/icon-attributes';
import { getAlignmentClass } from '@shared/utils/getAlignmentClass';
import { useResponsiveDevice } from '@shared/hooks/useResponsiveDevice';
import { renderIconWrapper } from '@shared/utils/icon-renderer';
import { BlockSidebar } from '@shared/editor/BlockSidebar';
import { useIsPreview } from '@shared/editor/preview';
import { TocEntries } from '@shared/editor/TocEntries';
import { useHeadingKeys } from '@shared/hooks/useHeadingKeys';
import { getEntries, readChanges, storeChanges } from '@shared/utils/toc-entries';
import tocSchema from '@shared/config/toc-schema-generated.json';
import { getDefaults } from '@shared/utils/schema';
import { getIndentLevels, getParents } from '@shared/utils/toc-indent';
import { getReadingMinutes } from '@shared/utils/reading-time';
import { getBehaviorAttributes } from '@shared/utils/behaviors';
import { tocBehaviors } from '@shared/config/behaviors-generated';
import { getTitleAlignClass, renderTitleContent } from '@shared/utils/title-content';
import { getWidthRatioVars } from '@shared/utils/width-ratio';
import cssVars from '@shared/config/toc-css-vars-generated.json';
import { buildEditorCssVars } from '@shared/utils/css-vars';

/**
 * Edit Component
 * @param root0
 * @param root0.attributes
 * @param root0.setAttributes
 * @param root0.clientId
 */
export default function Edit( { attributes, setAttributes, clientId, isSelected } ) {
	const {
		tocId,
		showTitle,
		isCollapsible,
		initiallyCollapsed,
	} = attributes;
	const titleText = decodeEntities( attributes.titleText || '' );
	const tocEdits = readChanges( attributes.tocEdits );
	const safeTocId = tocId || clientId || 'toc';

	const responsiveDevice = useResponsiveDevice();

	// Get all blocks from the editor using Gutenberg's data API
	const allBlocks = useSelect( ( select ) => select( blockEditorStore ).getBlocks(), [] );

	// Generate unique ID on mount
	useEffect( () => {
		if ( ! tocId ) {
			setAttributes( {
				tocId: generateUniqueId(),
				// New block: start with a title in the user's language
				...( titleText === getDefaults( tocSchema ).titleText && {
					titleText: __( 'Table of Contents', 'dobra-blocks' ),
				} ),
			} );
		}
	}, [ tocId, setAttributes ] );

	/**
	 * Recursively extract headings from blocks
	 * Handles core/heading blocks, accordions, tabs, and nested blocks
	 * Respects includeH1-H6, includeAccordions and includeTabs filter settings
	 */
	const extractHeadingsFromBlocks = useCallback( ( blocks, currentClientId, options = {} ) => {
		const {
			includeAccordions = true,
			includeTabs = true,
			includeH1 = false,
			includeH2 = true,
			includeH3 = true,
			includeH4 = true,
			includeH5 = true,
			includeH6 = true,
		} = options;
		const detectedHeadings = [];

		// Helper to check if a heading level should be included
		const shouldIncludeLevel = ( level ) => {
			const levelMap = {
				1: includeH1,
				2: includeH2,
				3: includeH3,
				4: includeH4,
				5: includeH5,
				6: includeH6,
			};
			return levelMap[ level ] !== false;
		};

		// Inside an accordion of WordPress whose titles are not headings
		let isWithoutLevels = false;

		const processBlock = ( block ) => {
			// Skip this TOC block
			if ( block.clientId === currentClientId ) {
				return;
			}

			// Skip other TOC blocks
			if ( block.name === 'dobra-blocks/toc' ) {
				return;
			}

			// Handle the headings of WordPress: its heading block and the titles of its accordion
			const isTitle = block.name === 'core/accordion-heading';
			if ( block.name === 'core/heading' || ( isTitle && includeAccordions && ! isWithoutLevels ) ) {
				const level = block.attributes.level || ( isTitle ? 3 : 2 );
				const text = getTextOfHtml( isTitle ? block.attributes.title : block.attributes.content );
				const classes = ( block.attributes.className || '' ).split( ' ' );

				// Check if this heading level should be included
				if ( text && shouldIncludeLevel( level ) && ! classes.includes( 'screen-reader-text' ) ) {
					detectedHeadings.push( {
						level,
						text,
						id: block.attributes.anchor || '',
						classes,
						blockType: 'heading',
						sourceClientId: block.clientId,
						sourceId: block.clientId,
					} );
				}
			}

			// Handle accordion blocks with headingLevel set (if enabled)
			// Note: Icons are stored in iconInactiveSource/iconActiveSource attributes, not in title
			if ( includeAccordions && block.name === 'dobra-blocks/accordion' ) {
				const headingLevel = block.attributes.headingLevel;
				if ( headingLevel && headingLevel !== 'none' ) {
					const level = parseInt( headingLevel.charAt( 1 ), 10 );
					const title = block.attributes.title || '';
					const text = getTextOfHtml( title );

					// Check if this heading level should be included
					if ( text && shouldIncludeLevel( level ) ) {
						detectedHeadings.push( {
							level,
							text,
							id: block.attributes.accordionId || '',
							classes: [ 'accordion-heading' ],
							blockType: 'accordion',
							sourceClientId: block.clientId,
							sourceId: block.clientId,
						} );
					}
				}
			}

			// Handle tabs blocks with headingLevel set (if enabled)
			// Note: Icons are stored in iconInactiveSource/iconActiveSource attributes, not in tab.title
			if ( includeTabs && block.name === 'dobra-blocks/tabs' ) {
				const headingLevel = block.attributes.headingLevel;
				if ( headingLevel && headingLevel !== 'none' ) {
					const level = parseInt( headingLevel.charAt( 1 ), 10 );
					const tabsData = block.attributes.tabsData || [];

					tabsData.forEach( ( tab ) => {
						// Skip disabled tabs
						if ( tab.isDisabled ) {
							return;
						}

						const text = getTextOfHtml( tab.title );
						// Check if this heading level should be included
						if ( text && shouldIncludeLevel( level ) ) {
							detectedHeadings.push( {
								level,
								text,
								id: tab.tabId || '',
								classes: [ 'tab-heading' ],
								blockType: 'tabs',
								sourceClientId: block.clientId,
								sourceId: `${ block.clientId }-${ tab.tabId }`,
							} );
						}
					} );
				}
			}

			// The tabs of WordPress, whose titles can be headings with the plugin
			const nativeLevel =
				includeTabs && block.name === 'core/tabs' && Number( block.attributes.dobraOptions?.headingLevel?.charAt( 1 ) );
			if ( nativeLevel && shouldIncludeLevel( nativeLevel ) ) {
				const panels = block.innerBlocks.find( ( { name } ) => name === 'core/tab-panels' );
				panels?.innerBlocks.forEach( ( { clientId: tabClientId, attributes: tab } ) => {
					const text = getTextOfHtml( tab.label );
					if ( text && ! tab.dobraHidden ) {
						detectedHeadings.push( {
							level: nativeLevel,
							text,
							id: tab.anchor || '',
							classes: [ 'tab-heading' ],
							blockType: 'tabs',
							sourceClientId: block.clientId,
							sourceId: tabClientId,
						} );
					}
				} );
			}

			// Recursively process inner blocks
			if ( block.innerBlocks && block.innerBlocks.length > 0 ) {
				const outside = isWithoutLevels;
				if ( block.name === 'core/accordion' ) {
					isWithoutLevels = block.attributes.dobraOptions?.headingLevel === 'none';
				}
				block.innerBlocks.forEach( processBlock );
				isWithoutLevels = outside;
			}
		};

		blocks.forEach( processBlock );
		return detectedHeadings;
	}, [] );

	const allDefaults = getDefaults( tocSchema );

	const themeManager = useThemeManager( {
		blockType: 'toc',
		schema: tocSchema,
		attributes,
		setAttributes,
	} );

	// SOURCE OF TRUTH: attributes = merged state (what you see in sidebar)
	const effectiveValues = useMemo(
		() => ( { ...attributes, ...readIconAttributes( 'toc', attributes ) } ),
		[ attributes ]
	);


	// Headings the page will list, detected live
	const include = ( name ) => ( effectiveValues[ name ] ?? allDefaults[ name ] ) !== false;
	const filteredHeadings = filterHeadings(
		extractHeadingsFromBlocks( allBlocks, clientId, {
			includeAccordions: include( 'includeAccordions' ),
			includeTabs: include( 'includeTabs' ),
			includeH1: include( 'includeH1' ),
			includeH2: include( 'includeH2' ),
			includeH3: include( 'includeH3' ),
			includeH4: include( 'includeH4' ),
			includeH5: include( 'includeH5' ),
			includeH6: include( 'includeH6' ),
		} ),
		attributes
	);
	// The key every heading keeps on the page too (utils/toc-entries.js)
	const headings = filteredHeadings.map( ( heading ) => ( { ...heading, key: heading.id } ) );
	const giveKeys = useHeadingKeys( headings );

	const isPreview = useIsPreview();
	const displayHeadings =
		isPreview && headings.length === 0
			? getSampleHeadings()
			: getEntries( headings, tocEdits ).filter( ( entry ) => ! entry.isHidden );

	// Build inline styles - apply width from attributes
	// IMPORTANT: Force static positioning in editor to prevent overflow issues
	// Position type (sticky/fixed) should only apply on frontend
	const editorCSSVars = {
		...buildEditorCssVars( cssVars, effectiveValues ),
		...getWidthRatioVars( attributes.tocWidth ),
	};


	// What the page script draws: the bar on phones and the progress line
	const isCompact = effectiveValues.compactOnMobile === true && responsiveDevice === 'mobile';
	const hasProgress =
		effectiveValues.showProgress === true &&
		( isCompact || [ 'sticky', 'fixed' ].includes( effectiveValues.positionType ) );

	const hasReadingTime = effectiveValues.showReadingTime === true;
	const minutes = useMemo(
		() => ( hasReadingTime ? getReadingMinutes( serialize( allBlocks ) ) : 0 ),
		[ hasReadingTime, allBlocks ]
	);
	const readingTime = hasReadingTime && (
		<span className="toc-reading-time">
			{ /* translators: %s: Number of minutes. "min" is short for minutes. */ }
			{ sprintf( __( '%s min read', 'dobra-blocks' ), minutes ) }
		</span>
	);
	const minHeadings = effectiveValues.minHeadings || 0;

	// Entries opened here, to see how folded subheadings look
	const [ openEntries, setOpenEntries ] = useState( [] );
	const folds = effectiveValues.foldSublevels === true && {
		open: openEntries,
		onToggle: ( id ) =>
			setOpenEntries(
				openEntries.includes( id )
					? openEntries.filter( ( other ) => other !== id )
					: [ ...openEntries, id ]
			),
	};

	const rootStyles = {
		...editorCSSVars, // All CSS variables including decomposed
		// In its place while editing. Not "static": the photo behind it is placed from here
		position: 'relative',
		top: 'auto',
		left: 'auto',
		right: 'auto',
		zIndex: 'auto',
	};

	// Block props
	const ref = useMotionPreview( {
		blockType: 'toc',
		attributes,
		isSelected,
		panel: '.toc-content',
	} );
	const blockProps = useBlockProps( {
		ref,
		className: [
			'dobra-toc',
			getAlignmentClass( attributes.tocHorizontalAlign ),
			effectiveValues.unifiedLinkColors === false
				? 'toc-link-colors-per-level'
				: 'toc-link-colors-unified',
			! effectiveValues.initiallyCollapsed && 'is-open',
			isCompact && 'is-compact',
		]
			.filter( Boolean )
			.join( ' ' ),
		style: rootStyles,
		'data-dobra-device': responsiveDevice,
		...getBehaviorAttributes( tocBehaviors, effectiveValues, true ),
	} );
	const buttonId = `toc-toggle-${ safeTocId }`;
	const contentId = `toc-content-${ safeTocId }`;


	const renderIcon = () =>
		renderIconWrapper(
			effectiveValues.iconInactiveSource,
			effectiveValues.iconActiveSource,
			effectiveValues.useDifferentIcons,
			effectiveValues.showIcon,
			'toc'
		);

	/**
	 * Render header: a button when collapsible, otherwise a plain title
	 */
	const renderHeader = () => {
		const alignClass = getTitleAlignClass( effectiveValues.titleAlignment );
		const text = (
			<span className="toc-title-text">
				{ titleText }
				{ readingTime }
			</span>
		);

		if ( isCollapsible ) {
			const position = effectiveValues.iconPosition || 'right';
			return (
				<button
					id={ buttonId }
					className={ `toc-title toc-toggle-button icon-${ position } ${ alignClass }` }
					aria-expanded={ ! initiallyCollapsed }
					aria-controls={ contentId }
					type="button"
				>
					{ renderTitleContent( {
						prefix: 'toc',
						iconPosition: position,
						icon: renderIcon(),
						text,
					} ) }
				</button>
			);
		}

		return showTitle ? <div className={ `toc-title ${ alignClass }` }>{ text }</div> : readingTime;
	};

	return (
		<>
			<BlockSidebar
				schema={ tocSchema }
				clientId={ clientId }
				attributes={ attributes }
				setAttributes={ setAttributes }
				themeManager={ themeManager }
				startValues={ { titleText: __( 'Table of Contents', 'dobra-blocks' ) } }
			>
				<TocEntries
					headings={ headings }
					changes={ tocEdits }
					onChange={ ( changes ) => setAttributes( { tocEdits: storeChanges( changes ) } ) }
					giveKeys={ giveKeys }
				/>
			</BlockSidebar>

			<div { ...blockProps }>
				{ isCompact && (
					<div className="toc-title toc-bar">
						<span className="toc-bar-text">
							<span className="toc-bar-title">
								{ titleText || __( 'Table of Contents', 'dobra-blocks' ) }
							</span>
							{ displayHeadings.length > 0 && (
								<span className="toc-bar-current">{ displayHeadings[ 0 ].text }</span>
							) }
						</span>
						<span className="toc-bar-arrow" />
					</div>
				) }
				<div className="toc-header-wrapper">{ renderHeader() }</div>
				{ hasProgress && (
					<div className="toc-progress-track">
						<div className="toc-progress" style={ { transform: 'scaleX(0.4)' } } />
					</div>
				) }

				<nav className="toc-content">
					{ renderHeadingsList( displayHeadings, effectiveValues, allDefaults, folds ) }
				</nav>
				{ ! isPreview && displayHeadings.length < minHeadings && (
					<p className="toc-editor-note">
						{ sprintf(
							/* translators: 1: Number of headings. 2: Minimum number of headings. */
							__(
								'Visitors do not see this table of contents: it has %1$d headings and the minimum is %2$d.',
								'dobra-blocks'
							),
							displayHeadings.length,
							minHeadings
						) }
					</p>
				) }
			</div>
		</>
	);
}

/**
 * Headings for a preview without an article, as in the inserter
 *
 * @return {Object[]} Headings
 */
function getSampleHeadings() {
	return [
		[ 2, __( 'Before the visit', 'dobra-blocks' ) ],
		[ 3, __( 'Documents', 'dobra-blocks' ) ],
		[ 3, __( 'How to get here', 'dobra-blocks' ) ],
		[ 2, __( 'On the day', 'dobra-blocks' ) ],
	].map( ( [ level, text ] ) => ( { level, text, id: text, key: text, classes: [], sourceId: text } ) );
}

/**
 * Filter headings based on filter settings
 * Note: Heading level filtering is handled by includeH1-H6 during detection,
 * so this function only needs to check class-based filters.
 * @param headings
 * @param attributes
 */
function filterHeadings( headings, attributes ) {
	const { filterMode, includeClasses, excludeClasses } = attributes;

	let filtered = headings;

	// Apply class-based filter mode
	if ( filterMode === 'Include by class' ) {
		filtered = filtered.filter( ( heading ) => {
			// Include if any class matches
			if ( includeClasses ) {
				const classes = includeClasses.split( ',' ).map( ( c ) => c.trim() );
				return classes.some( ( cls ) => heading.classes.includes( cls ) );
			}

			return false;
		} );
	} else if ( filterMode === 'Exclude by class' ) {
		filtered = filtered.filter( ( heading ) => {
			// Exclude if any class matches
			if ( excludeClasses ) {
				const classes = excludeClasses.split( ',' ).map( ( c ) => c.trim() );
				if ( classes.some( ( cls ) => heading.classes.includes( cls ) ) ) {
					return false;
				}
			}

			return true;
		} );
	}

	return filtered;
}

/**
 * Render headings as nested list
 * @param headings
 * @param effectiveValues
 * @param attributes
 */
function renderHeadingsList( headings, attributes, defaults, folds ) {
	if ( headings.length === 0 ) {
		return (
			<ul className="toc-list">
				<li className="toc-empty">{ __( 'No headings found.', 'dobra-blocks' ) }</li>
			</ul>
		);
	}

	const indentLevels = getIndentLevels(
		headings.map( ( heading ) => heading.level ),
		attributes.enableHierarchicalIndent ?? defaults?.enableHierarchicalIndent
	);
	const parents = getParents( headings.map( ( heading ) => heading.level ) );
	const getId = ( index ) => headings[ index ].sourceId || headings[ index ].id;
	const isShown = ( index ) =>
		! folds ||
		parents[ index ] < 0 ||
		( folds.open.includes( getId( parents[ index ] ) ) && isShown( parents[ index ] ) );
	const indentSize = attributes.levelIndent ?? defaults?.levelIndent ?? '1.25rem';

	const numberingStyles = {};
	const numberingDataAttributes = {};
	[ 'h1', 'h2', 'h3', 'h4', 'h5', 'h6' ].forEach( ( level ) => {
		const style =
			attributes[ `${ level }NumberingStyle` ] ??
			defaults?.[ `${ level }NumberingStyle` ];
		if ( style !== undefined ) {
			numberingStyles[ `--toc-${ level }-numbering` ] = style;
			numberingDataAttributes[ `data-${ level }-numbering` ] = style;
		}
	} );

	return (
		<ul
			className="toc-list toc-hierarchical-numbering"
			style={ numberingStyles }
			{ ...numberingDataAttributes }
			data-base-level={ ( () => {
				const levels = headings.filter( ( h ) => h && h.level ).map( ( h ) => h.level );
				let minLevel = levels.length ? Math.min( ...levels ) : 1;
				const baseStyle =
					attributes.h1NumberingStyle ?? defaults?.h1NumberingStyle ?? 'decimal';
				if ( baseStyle === 'none' && minLevel <= 1 ) {
					minLevel = 2;
				}
				return minLevel;
			} )() }
		>
			{ headings.map( ( heading, index ) => {
				const levelClass = heading.level ? `toc-h${ heading.level }` : '';

				return (
					<li
						key={ index }
						className={ `toc-item ${ levelClass }` }
						hidden={ ! isShown( index ) }
						style={
							indentLevels[ index ] > 0
								? { paddingLeft: `calc(${ indentLevels[ index ] } * ${ indentSize })` }
								: undefined
						}
					>
						<a
							onClick={ ( event ) => event.preventDefault() }
							href={ `#${ heading.id || heading.anchor || `heading-${ index }` }` }
							className="toc-link"
						>
							{ heading.text }
						</a>
						{ folds && parents[ index + 1 ] === index && (
							<button
								type="button"
								className="toc-fold"
								aria-expanded={ folds.open.includes( getId( index ) ) }
								aria-label={ sprintf(
									/* translators: %s: Heading. Name of the button that opens the headings below it. */
									__( 'Subheadings of “%s”', 'dobra-blocks' ),
									heading.text
								) }
								onClick={ () => folds.onToggle( getId( index ) ) }
							/>
						) }
					</li>
				);
			} ) }
		</ul>
	);
}
