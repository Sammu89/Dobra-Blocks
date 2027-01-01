/**
 * Tabs Block - Save Component
 *
 * Renders the frontend HTML structure with proper ARIA attributes for tabs.
 * Applies theme class names and only outputs inline CSS for explicit customizations.
 * Uses hybrid Tier 2 CSS approach for optimal performance.
 * Supports horizontal/vertical orientation and responsive fallback.
 *
 * @package
 * @since 1.0.0
 */

import { useBlockProps, InnerBlocks } from '@wordpress/block-editor';
import { getAlignmentClass } from '@shared/utils/getAlignmentClass';
import { renderIconWrapper } from '@shared/utils/icon-renderer';
import { readIconAttributes } from '@shared/utils/icon-attributes';
import { getThemeClass } from '@shared/utils/theme-class';
import { getDisabledBorderVars } from '@shared/utils/tabs-borders';
import { renderTabButtons } from '@shared/utils/tab-buttons';
import { getBehaviorAttributes } from '@shared/utils/behaviors';
import { tabsBehaviors } from '@shared/config/behaviors-generated';
import { getWidthRatioVars } from '@shared/utils/width-ratio';
import cssVars from '@shared/config/tabs-css-vars-generated.json';
import { buildSavedCssVars } from '@shared/utils/css-vars';

/**
 * Map orientation to ARIA-compliant value
 * ARIA only supports 'horizontal' or 'vertical'
 *
 * @param {string} orientation - The orientation value from attributes
 * @return {string} ARIA-compliant orientation value
 */
function getAriaOrientation( orientation ) {
	if ( orientation === 'vertical-left' || orientation === 'vertical-right' ) {
		return 'vertical';
	}
	return orientation || 'horizontal';
}

/**
 * Tabs Save Component
 *
 * @param {Object} props             Block props
 * @param {Object} props.attributes  Block attributes
 * @param {Array}  props.innerBlocks Array of inner block objects
 * @return {JSX.Element} Save component
 */
export default function Save( { attributes } ) {
	return renderBlock( attributes, readIconAttributes( 'tabs', attributes ) );
}

function renderBlock( attributes, icon ) {
	const inlineStyles = buildSavedCssVars( cssVars, attributes.customizations, attributes );
	Object.assign( inlineStyles, getWidthRatioVars( attributes.tabsWidth ), getDisabledBorderVars( attributes ) );

	const hasInlineStyles = Object.keys( inlineStyles ).length > 0;

	/**
	 * Render icon wrapper with both inactive and active states
	 * Uses shared utility function adapted for tabs
	 */
	const renderIcon = () => {
		// Use shared renderIconWrapper utility
		// Note: renderIconWrapper handles showIcon check internally
		return renderIconWrapper(
			icon.iconInactiveSource,
			icon.iconActiveSource,
			icon.useDifferentIcons,
			icon.showIcon,
			'tab'
		);
	};

	const tabButtons = renderTabButtons( {
		// Disabled tabs only exist in the editor
		tabs: ( attributes.tabsData || [] ).filter( ( tab ) => ! tab.isDisabled ),
		currentTab: 0,
		headingLevel: attributes.headingLevel,
		iconPosition: icon.iconPosition,
		renderIcon,
	} );


	// Build class names - add theme class if using a theme
	const classNames = [ 'dobra-tabs' ];
	if ( attributes.currentTheme ) {
		classNames.push( getThemeClass( 'tabs', attributes.currentTheme ) );
	}

	// Add alignment class
	const alignmentClass = getAlignmentClass( attributes.tabsHorizontalAlign );
	classNames.push( alignmentClass );

	const blockProps = useBlockProps.save( {
		className: classNames.join( ' ' ),
		...getBehaviorAttributes( tabsBehaviors, attributes ),
		'data-icon-position': icon.iconPosition || 'right',
		'data-dobra-device': 'global',
		// Apply inline CSS variables
		...( hasInlineStyles && { style: inlineStyles } ),
	} );

	// Only add scroll wrapper for horizontal orientation
	const isHorizontal = ! attributes.orientation || attributes.orientation === 'horizontal';

	return (
		<div { ...blockProps }>
			{ /* Tab List - Tab Buttons (server-rendered for SEO) */ }
			{ isHorizontal ? (
				<div className="tabs-list-wrapper">
					<button
						className="tabs-scroll-button wp-exclude-emoji scroll-left"
						aria-label="Scroll left"
						type="button"
					>
						◀
					</button>
					<div
						className="tabs-list"
						role="tablist"
						aria-orientation={ getAriaOrientation( attributes.orientation ) }
						data-current-tab={ 0 }
					>
						{ tabButtons }
					</div>
					<button
						className="tabs-scroll-button wp-exclude-emoji scroll-right"
						aria-label="Scroll right"
						type="button"
					>
						▶
					</button>
				</div>
			) : (
				<div
					className="tabs-list"
					role="tablist"
					aria-orientation={ getAriaOrientation( attributes.orientation ) }
					data-current-tab={ 0 }
				>
					{ tabButtons }
				</div>
			) }

			{ /* Tab Panels */ }
			<div className="tabs-panels">
				<InnerBlocks.Content />
			</div>
		</div>
	);
}
