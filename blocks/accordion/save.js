/**
 * Accordion Block - Save Component
 *
 * Renders the frontend HTML structure with proper ARIA attributes.
 * Applies theme class names and only outputs inline CSS for explicit customizations.
 * Uses hybrid Tier 2 CSS approach for optimal performance.
 *
 * @package
 * @since 1.0.0
 */

import { useBlockProps, RichText, InnerBlocks } from '@wordpress/block-editor';
import { getAccordionButtonAria, getAccordionPanelAria } from '@shared/utils/aria-helpers';
import { getAlignmentClass } from '@shared/utils/getAlignmentClass';
import { renderIconWrapper } from '@shared/utils/icon-renderer';
import { readIconAttributes } from '@shared/utils/icon-attributes';
import { getThemeClass } from '@shared/utils/theme-class';
import { getTitleAlignClass, renderTitleBody, renderTitleContent } from '@shared/utils/title-content';
import { getBehaviorAttributes } from '@shared/utils/behaviors';
import { accordionBehaviors } from '@shared/config/behaviors-generated';
import { getWidthRatioVars } from '@shared/utils/width-ratio';
import cssVars from '@shared/config/accordion-css-vars-generated.json';
import { buildSavedCssVars } from '@shared/utils/css-vars';
import accordionSchema from '@shared/config/accordion-schema-generated.json';
import { getDefaults, getUnthemedNames, isSame } from '@shared/utils/schema';

/**
 * Accordion Save Component
 *
 * @param {Object} props            Block props
 * @param {Object} props.attributes Block attributes
 * @return {JSX.Element} Save component
 */
export default function Save( { attributes } ) {
	return renderBlock( attributes, readIconAttributes( 'accordion', attributes ) );
}

function renderBlock( attributes, icon ) {
	const allDefaults = getDefaults( accordionSchema );

	const accordionId = attributes.accordionId || '';

	const rawCustomizations =
		attributes.customizations && typeof attributes.customizations === 'object'
			? attributes.customizations
			: {};

	// Without a theme, customizations can be derived from the attributes when missing.
	// Never look at loaded themes here: save() must depend on attributes only, or
	// WordPress reports the block as invalid while themes are still loading.
	const customizations = (() => {
		if ( attributes.currentTheme || Object.keys( rawCustomizations ).length > 0 ) {
			return rawCustomizations;
		}

		const unthemed = getUnthemedNames( accordionSchema );
		return Object.fromEntries(
			Object.entries( attributes ).filter(
				( [ name, value ] ) =>
					value !== undefined &&
					value !== null &&
					allDefaults[ name ] !== undefined &&
					! isSame( value, allDefaults[ name ] ) &&
					! unthemed.includes( name )
			)
		);
	})();

	const inlineStyles = buildSavedCssVars( cssVars, customizations, attributes );
	Object.assign( inlineStyles, getWidthRatioVars( attributes.accordionWidth ) );

	/**
	 * Render icon wrapper with both inactive and active states
	 * Uses shared utility function
	 */
	const renderIcon = () => {
		return renderIconWrapper(
			icon.iconInactiveSource,
			icon.iconActiveSource,
			icon.useDifferentIcons,
			icon.showIcon
		);
	};

	/**
	 * Render title with optional heading wrapper
	 */
	const renderTitle = () => {
		const HeadingTag = ( attributes.headingLevel ?? allDefaults.headingLevel ) || 'none';
		const iconPosition = icon.iconPosition || 'right';
		const button = (
			<button
				type="button"
				className={ `accordion-title icon-${ iconPosition } ${ getTitleAlignClass(
					attributes.titleAlignment ?? allDefaults.titleAlignment
				) }` }
				{ ...getAccordionButtonAria( accordionId, true ) }
			>
				{ renderTitleContent( {
					prefix: 'accordion',
					iconPosition,
					icon: renderIcon(),
					text: renderTitleBody( {
						badge: attributes.badge,
						subtitle: attributes.subtitle,
						text: (
							<RichText.Content
								tagName="span"
								value={ attributes.title || '' }
								className="accordion-title-text"
							/>
						),
					} ),
				} ) }
			</button>
		);

		return HeadingTag === 'none' ? (
			button
		) : (
			<HeadingTag className="accordion-heading">{ button }</HeadingTag>
		);
	};


	// ARIA attributes for panel
	const panelAria = getAccordionPanelAria( accordionId );

	// Build class names - accordion-item is now the root element
	const classNames = [ 'dobra-accordion' ];

	// Add open state class
	if ( attributes.initiallyOpen ) {
		classNames.push( 'is-open' );
	}

	// Add theme class if using a theme
	if ( attributes.currentTheme ) {
		classNames.push( getThemeClass( 'accordion', attributes.currentTheme ) );
	}

	// Add alignment class
	const alignmentClass = getAlignmentClass( attributes.accordionHorizontalAlign );
	classNames.push( alignmentClass );

	const hasInlineStyles = Object.keys( inlineStyles ).length > 0;

	const blockProps = useBlockProps.save( {
		className: classNames.join( ' ' ),
		'data-accordion-id': accordionId,
		...getBehaviorAttributes( accordionBehaviors, attributes ),
		'data-dobra-device': 'global',
		// No id of its own: WordPress 6.1 to 6.9 removes it and later versions keep it, so the
		// same accordion would be saved in two ways and break when the site updates
		// Apply inline styles (CSS variables + manual overrides)
		...( hasInlineStyles && { style: inlineStyles } ),
	} );

	return (
		<>
			<div { ...blockProps }>
				<div className="accordion-title-wrapper">{ renderTitle() }</div>

				{ /* Saved open, so its text can be read without the plugin: server/init.php closes it */ }
				<div className="accordion-content" { ...panelAria }>
					<div className="accordion-content-inner">
						<InnerBlocks.Content />
					</div>
				</div>
			</div>
		</>
	);
}
