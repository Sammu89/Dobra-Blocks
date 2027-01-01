/**
 * TOC Block - Save Component
 *
 * Generates the static HTML output for the frontend.
 * Applies theme class names and only outputs inline CSS for explicit customizations.
 * Uses hybrid Tier 2 CSS approach for optimal performance.
 *
 * The actual heading detection happens via JavaScript on the frontend.
 *
 * Note: Headings are detected client-side to ensure TOC updates
 * if content changes after initial save.
 *
 * @package
 * @since 1.0.0
 */

import { useBlockProps } from '@wordpress/block-editor';
import { getThemeClass } from '@shared/utils/theme-class';
import { readIconAttributes } from '@shared/utils/icon-attributes';
import { renderIconWrapper } from '@shared/utils/icon-renderer';
import { getAlignmentClass } from '@shared/utils/getAlignmentClass';
import { getTitleAlignClass, renderTitleContent } from '@shared/utils/title-content';
import { getBehaviorAttributes, getBehaviorVars } from '@shared/utils/behaviors';
import { tocBehaviors } from '@shared/config/behaviors-generated';
import { readChanges } from '@shared/utils/toc-entries';
import { getWidthRatioVars } from '@shared/utils/width-ratio';
import cssVars from '@shared/config/toc-css-vars-generated.json';
import { buildSavedCssVars } from '@shared/utils/css-vars';
import tocSchema from '@shared/config/toc-schema-generated.json';
import { getDefaults } from '@shared/utils/schema';

/**
 * Save Component
 * @param root0
 * @param root0.attributes
 */
export default function save( { attributes } ) {
	return renderBlock( attributes, readIconAttributes( 'toc', attributes ) );
}

function renderBlock( attributes, icon ) {
	const {
		tocId,
		showTitle,
		titleText,
		isCollapsible,
		initiallyCollapsed,
		tocEdits,
		positionType,
		positionHorizontalSide,
		positionHorizontalOffset,
		unifiedLinkColors,
		includeH1,
		includeH2,
		includeH3,
		includeH4,
		includeH5,
		includeH6,
	} = attributes;

	const { showIcon, iconPosition, iconRotation } = icon;

	const allDefaults = getDefaults( tocSchema );

	const inactiveSource = icon.iconInactiveSource;
	const activeSource = icon.iconActiveSource;

	// Data attributes for frontend JS
	const dataAttributes = {
		'data-toc-id': tocId,
		...getBehaviorAttributes( tocBehaviors, attributes ),
		// Only when there are any
		...( Object.keys( tocEdits || {} ).length > 0 && {
			'data-toc-edits': encodeURIComponent( JSON.stringify( readChanges( tocEdits ) ) ),
		} ),
		'data-show-icon': showIcon,
		'data-icon-rotation': iconRotation,
	};
	const numberingVars = getBehaviorVars( tocBehaviors, attributes );
	const numberingDataAttributes = Object.fromEntries(
		Object.entries( dataAttributes ).filter( ( [ name ] ) => /^data-h\d-numbering$/.test( name ) )
	);

	const renderIcon = () =>
		renderIconWrapper(
			inactiveSource,
			activeSource,
			icon.useDifferentIcons,
			showIcon,
			'toc'
		);

	/**
	 * Render header: a button when collapsible, otherwise a plain title
	 */
	const renderHeader = () => {
		const alignClass = getTitleAlignClass( attributes.titleAlignment ?? allDefaults.titleAlignment );
		const text = <span className="toc-title-text">{ titleText }</span>;

		if ( isCollapsible ) {
			const position = iconPosition || 'right';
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

		return showTitle ? <div className={ `toc-title ${ alignClass }` }>{ text }</div> : null;
	};

	const inlineStyles = buildSavedCssVars( cssVars, attributes.customizations, attributes );
	Object.assign( inlineStyles, getWidthRatioVars( attributes.tocWidth ), numberingVars );

	// Add fixed positioning horizontal offset
	// This is applied directly as inline styles since it needs to set left OR right (not both)
	if ( positionType === 'fixed' ) {
		const side = positionHorizontalSide ?? allDefaults.positionHorizontalSide ?? 'right';
		const offset =
			positionHorizontalOffset ?? allDefaults.positionHorizontalOffset ?? '1.25rem';

		if ( side === 'left' ) {
			inlineStyles.left = offset;
			inlineStyles.right = 'auto';
		} else {
			inlineStyles.right = offset;
			inlineStyles.left = 'auto';
		}
	}


	// Build class names - add theme class if using a theme
	const classNames = [ 'dobra-toc', `toc-position-${ positionType }` ];

	// Track heading toggle state for validation and CSS targeting
	const headingToggleAny =
		includeH1 || includeH2 || includeH3 || includeH4 || includeH5 || includeH6;
	if ( ! headingToggleAny ) {
		classNames.push( 'toc-no-headings-selected' );
	}
	if ( includeH6 === false ) {
		classNames.push( 'toc-excludes-h6' );
	}

	// Link color mode (unified vs per-level)
	if ( unifiedLinkColors === false ) {
		classNames.push( 'toc-link-colors-per-level' );
	} else {
		classNames.push( 'toc-link-colors-unified' );
	}

	// Add open state class
	if ( ! initiallyCollapsed ) {
		classNames.push( 'is-open' );
	}

	if ( attributes.currentTheme ) {
		classNames.push( getThemeClass( 'toc', attributes.currentTheme ) );
	}

	// Add icon position class
	if ( iconPosition ) {
		classNames.push( `icon-${ iconPosition }` );
	}

	// Add alignment class using centralized utility
	const alignmentClass = getAlignmentClass( attributes.tocHorizontalAlign );
	classNames.push( alignmentClass );

	const blockProps = useBlockProps.save( {
		className: classNames.join( ' ' ),
		// Until the list is written (server/toc-list.php or frontend.js): without the plugin nobody
		// writes it, and a title alone would stay in the article
		hidden: true,
		'data-dobra-device': 'global',
		// Only add inline styles if there are customizations or fixed positioning
		...( Object.keys( inlineStyles ).length > 0 && { style: inlineStyles } ),
		...dataAttributes,
	} );

	// Collapse button ID
	const buttonId = `toc-toggle-${ tocId }`;
	const contentId = `toc-content-${ tocId }`;

	return (
		<div { ...blockProps }>
			{ /* Header Section (accordion-like) */ }
			<div className="toc-header-wrapper">{ renderHeader() }</div>

			{ /* Content Section */ }
			<nav
				id={ contentId }
				className="toc-content"
				aria-label={ titleText || 'Table of Contents' }
				{ ...( isCollapsible && initiallyCollapsed && { hidden: true } ) }
			>
				<ul
					className="toc-list toc-hierarchical-numbering"
					style={ {
						margin: 0,
					} }
					{ ...numberingDataAttributes }
				/>
			</nav>
		</div>
	);
}
