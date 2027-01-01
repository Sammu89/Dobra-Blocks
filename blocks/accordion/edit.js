/**
 * Accordion Block - Edit Component
 *
 * Editor interface for accordion block with full theme integration.
 * Uses shared UI components and cascade resolution.
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { decodeEntities } from '@wordpress/html-entities';
import { useBlockProps, RichText, InnerBlocks } from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import { useEffect, useState, useMemo } from '@wordpress/element';

import { generateUniqueId } from '@shared/utils/id-generator';
import { useThemeManager } from '@shared/hooks/useThemeManager';
import { useMotionPreview } from '@shared/hooks/useMotionPreview';
import { useUniqueId } from '@shared/hooks/useUniqueId';
import { readIconAttributes } from '@shared/utils/icon-attributes';
import { useResponsiveDevice } from '@shared/hooks/useResponsiveDevice';
import { renderIconWrapper } from '@shared/utils/icon-renderer';
import { BlockSidebar } from '@shared/editor/BlockSidebar';
import { DirectLink } from '@shared/editor/DirectLink';
import accordionSchema from '@shared/config/accordion-schema-generated.json';
import { getDefaults } from '@shared/utils/schema';
import { getBehaviorAttributes } from '@shared/utils/behaviors';
import { accordionBehaviors } from '@shared/config/behaviors-generated';
import { getTitleAlignClass, renderTitleBody, renderTitleContent } from '@shared/utils/title-content';
import { getWidthRatioVars } from '@shared/utils/width-ratio';
import cssVars from '@shared/config/accordion-css-vars-generated.json';
import { buildEditorCssVars } from '@shared/utils/css-vars';

/**
 * Accordion Edit Component
 *
 * @param {Object}   props               Block props
 * @param {Object}   props.attributes    Block attributes
 * @param {Function} props.setAttributes Attribute setter
 * @param {string}   props.clientId      Block client ID
 * @param {boolean}  props.isSelected    Whether the block is selected
 * @return {JSX.Element} Edit component
 */
export default function Edit( { attributes, setAttributes, clientId, isSelected } ) {
	const responsiveDevice = useResponsiveDevice();

	useUniqueId( {
		clientId,
		attribute: 'accordionId',
		id: attributes.accordionId,
		assign: () =>
			setAttributes( {
				accordionId: `acc-${ generateUniqueId() }`,
				// New block: start with a title in the user's language
				...( attributes.title === getDefaults( accordionSchema ).title && {
					title: __( 'Accordion Title', 'dobra-blocks' ),
				} ),
			} ),
	} );
	const ref = useMotionPreview( {
		blockType: 'accordion',
		attributes,
		isSelected,
		panel: '.accordion-content',
	} );

	const themeManager = useThemeManager( {
		blockType: 'accordion',
		schema: accordionSchema,
		attributes,
		setAttributes,
	} );

	// SOURCE OF TRUTH: attributes = merged state (what you see in sidebar)
	const effectiveValues = useMemo(
		() => ( { ...attributes, ...readIconAttributes( 'accordion', attributes ) } ),
		[ attributes ]
	);

	// Editor-only icon preview state (driven by icon tabs)
	const [ iconPreviewState, setIconPreviewState ] = useState( 'inactive' );

	// Reset icon preview to inactive whenever dual-icon mode is toggled
	useEffect( () => {
		setIconPreviewState( 'inactive' );
	}, [ effectiveValues.useDifferentIcons ] );

	/**
	 * Render icon wrapper with both inactive and active states
	 * Uses shared utility function
	 *
	 * @return {JSX.Element|null} Icon element with wrapper
	 */
	const renderIcon = () =>
		renderIconWrapper(
			effectiveValues.iconInactiveSource,
			effectiveValues.iconActiveSource,
			effectiveValues.useDifferentIcons,
			effectiveValues.showIcon
		);

	/**
	 * Render title with optional heading wrapper
	 */
	const renderTitle = () => {
		const HeadingTag = effectiveValues.headingLevel || 'none';
		const iconPosition = effectiveValues.iconPosition || 'right';
		const button = (
			<button
				type="button"
				className={ `accordion-title icon-${ iconPosition } ${ getTitleAlignClass(
					effectiveValues.titleAlignment
				) }` }
			>
				{ renderTitleContent( {
					prefix: 'accordion',
					iconPosition,
					icon: renderIcon(),
					text: renderTitleBody( {
						badge: decodeEntities( attributes.badge || '' ),
						subtitle: decodeEntities( attributes.subtitle || '' ),
						text: (
							<RichText
								tagName="span"
								value={ attributes.title || '' }
								onChange={ ( title ) => setAttributes( { title } ) }
								placeholder={ __( 'Accordion title…', 'dobra-blocks' ) }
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

	// The page stylesheet draws the block; the editor only hands it the current values
	const editorCSSVars = {
		...buildEditorCssVars( cssVars, effectiveValues ),
		...getWidthRatioVars( attributes.accordionWidth ),
	};

	// Build class names - match frontend structure
	const classNames = [ 'dobra-accordion' ];

	// Add open state class for editor preview when dual icons are active
	const hasDifferentIcons = !! (
		effectiveValues.useDifferentIcons &&
		effectiveValues.iconActiveSource &&
		effectiveValues.iconActiveSource.value
	);
	const isPreviewOpen = hasDifferentIcons && iconPreviewState === 'active';
	if ( isPreviewOpen || attributes.initiallyOpen ) {
		classNames.push( 'is-open' );
	}

	if ( effectiveValues[ 'title-typography-no-line-break' ] === 'nowrap' ) {
		classNames.push( 'title-no-wrap' );
	}

	// Add alignment class (same as frontend)
	const alignmentClass = attributes.accordionHorizontalAlign
		? `dobra-align-${ attributes.accordionHorizontalAlign }`
		: 'dobra-align-left';
	classNames.push( alignmentClass );

	const blockProps = useBlockProps( {
		ref,
		className: classNames.join( ' ' ),
		style: editorCSSVars,
		'data-dobra-device': responsiveDevice,
		...getBehaviorAttributes( accordionBehaviors, effectiveValues, true ),
	} );

	const blockContentJSX = (
		<div { ...blockProps }>
			<div className="accordion-title-wrapper">{ renderTitle() }</div>

			<div className="accordion-content">
				<div className="accordion-content-inner">
					<InnerBlocks templateLock={ false } />
				</div>
			</div>
		</div>
	);

	return (
		<>
			<BlockSidebar
				schema={ accordionSchema }
				clientId={ clientId }
				attributes={ attributes }
				setAttributes={ setAttributes }
				themeManager={ themeManager }
				uses={ [ attributes.subtitle && 'subtitle', attributes.badge && 'badge' ] }
				onFocusOption={ ( { state } ) =>
					setIconPreviewState( state === 'is-open' ? 'active' : 'inactive' )
				}
			>
				<PanelBody title={ __( 'Direct link', 'dobra-blocks' ) } initialOpen={ false }>
					<DirectLink
						name={ attributes.anchor }
						id={ attributes.accordionId }
						onChange={ ( anchor ) => setAttributes( { anchor } ) }
					/>
				</PanelBody>
			</BlockSidebar>

			{ blockContentJSX }
		</>
	);
}
