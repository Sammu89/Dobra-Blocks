/**
 * WordPress's own Accordion in the editor, with what the plugin adds
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { Children, cloneElement, Fragment, useEffect } from '@wordpress/element';
import { useDispatch } from '@wordpress/data';
import {
	__experimentalGetSpacingClassesAndStyles as getSpacing,
	RichText,
	store as blockEditorStore,
	useBlockProps,
} from '@wordpress/block-editor';
import { ToggleControl } from '@wordpress/components';
import { decodeEntities } from '@wordpress/html-entities';
import { readIconAttributes } from '@shared/utils/icon-attributes';
import { renderIconWrapper } from '@shared/utils/icon-renderer';
import { getTitleAlignClass, renderTitleBody, renderTitleContent } from '@shared/utils/title-content';
import { withoutNativeStyle } from './native-style';
import { useParentLook } from './parent-look';

/**
 * The two settings WordPress has for the icon, showing and changing the ones of the theme
 *
 * @param {Object} props   Props of the block
 * @param {Object} look    Result of useLook()
 * @param {Object} actions Result of useLookActions()
 * @return {Object} attributes and setAttributes for the edit function of WordPress
 */
export function linkIconSettings( { attributes, setAttributes }, look, actions ) {
	const position = look.values[ 'title-icon-position' ];
	const isAtEdge = position?.startsWith( 'box-' );
	return {
		attributes: {
			...attributes,
			showIcon: look.values[ 'title-icon-show' ],
			iconPosition: position?.endsWith( 'left' ) ? 'left' : 'right',
		},
		setAttributes: ( updates ) => {
			setAttributes( updates );
			if ( actions.isPlain ) {
				return;
			}
			const { showIcon, iconPosition } = updates;
			const options = {
				...( showIcon !== undefined && { 'title-icon-show': showIcon } ),
				...( iconPosition !== undefined && {
					'title-icon-position': `${ isAtEdge ? 'box-' : '' }${ iconPosition }`,
				} ),
			};
			if ( Object.keys( options ).length > 0 ) {
				actions.save( options );
			}
		},
	};
}

/**
 * Icon next to the text or at the edge of the box: WordPress only chooses the side
 *
 * @param {Object} props Props of the controls in shared/editor/controls.js
 */
export function IconEdge( { options: [ { name } ], values, save } ) {
	const position = values[ name ] || 'right';
	const side = position.replace( 'box-', '' );
	return (
		<ToggleControl
			__nextHasNoMarginBottom
			label={ __( 'Icon at the edge of the box', 'dobra-blocks' ) }
			checked={ position.startsWith( 'box-' ) }
			onChange={ ( isAtEdge ) => save( { [ name ]: isAtEdge ? `box-${ side }` : side } ) }
		/>
	);
}

/**
 * Title of one item, drawn as on the page
 *
 * @param {Object}   props               Block props
 * @param {Object}   props.attributes    Block attributes
 * @param {Function} props.setAttributes Attribute setter
 * @param {Object}   props.context       What the accordion says
 * @param {Object}   props.look          Result of useLook()
 */
function Title( { attributes, setAttributes, context, look } ) {
	const { values } = look;
	const showIcon = context[ 'core/accordion-show-icon' ];
	const side = context[ 'core/accordion-icon-position' ];
	const { __unstableMarkNextChangeAsNotPersistent: skipUndo } = useDispatch( blockEditorStore );

	// As WordPress does: the saved title has its icon, for a site without the plugin
	useEffect( () => {
		if ( side !== undefined && showIcon !== undefined ) {
			skipUndo();
			setAttributes( { iconPosition: side, showIcon } );
		}
	}, [ side, showIcon, setAttributes, skipUndo ] );

	const blockProps = withoutNativeStyle( useBlockProps(), [
		'color',
		'background',
		'font',
		'lineHeight',
		'letterSpacing',
		'text',
	] );
	const icon = readIconAttributes( 'accordion', values );
	const position = values[ 'title-icon-position' ] || 'right';
	const TagName = values.headingLevel === 'none' ? 'div' : `h${ context[ 'core/accordion-heading-level' ] || 3 }`;
	return (
		<TagName
			{ ...blockProps }
			className={ `${ blockProps.className } accordion-title-wrapper accordion-heading` }
		>
			<button
				type="button"
				className={ `wp-block-accordion-heading__toggle accordion-title icon-${ position } ${ getTitleAlignClass(
					values.titleAlignment
				) }` }
				style={ getSpacing( attributes ).style }
				tabIndex="-1"
			>
				{ renderTitleContent( {
					prefix: 'accordion',
					iconPosition: position,
					icon: renderIconWrapper(
						icon.iconInactiveSource,
						icon.iconActiveSource,
						icon.useDifferentIcons,
						icon.showIcon
					),
					text: renderTitleBody( {
						badge: decodeEntities( attributes.dobraBadge || '' ),
						subtitle: decodeEntities( attributes.dobraSubtitle || '' ),
						text: (
							<RichText
								identifier="title"
								withoutInteractiveFormatting
								disableLineBreaks
								tagName="span"
								value={ attributes.title }
								onChange={ ( title ) => setAttributes( { title } ) }
								placeholder={ __( 'Accordion title…', 'dobra-blocks' ) }
								className="wp-block-accordion-heading__toggle-title accordion-title-text"
							/>
						),
					} ),
				} ) }
			</button>
		</TagName>
	);
}

/**
 * Search box and "Open all" button, as pictures: here they would do nothing
 *
 * @param {Object} props
 * @param {Object} props.values Values by option
 */
function Tools( { values } ) {
	const { showSearch, searchPlaceholder, showToggleAll, oneAtATime, toggleAllAlign, toggleAllStyle } = values;
	return (
		<>
			{ showSearch && (
				<div className="accordion-group-search">
					<span className="accordion-group-search-preview">
						{ decodeEntities( searchPlaceholder || '' ).trim() || __( 'Search', 'dobra-blocks' ) }
					</span>
				</div>
			) }
			{ showToggleAll && ! oneAtATime && (
				<div className={ `accordion-group-actions is-${ toggleAllAlign }` }>
					<span
						className={ `accordion-group-toggle is-${ toggleAllStyle }${
							toggleAllStyle === 'button' ? ' wp-element-button' : ''
						}` }
					>
						{ __( 'Open all', 'dobra-blocks' ) }
					</span>
				</div>
			) }
		</>
	);
}

// The accordion itself is the last thing WordPress draws
function addTools( element, tools ) {
	const children = Children.toArray( element.props.children );
	return element.type === Fragment
		? cloneElement( element, undefined, ...children.slice( 0, -1 ), addTools( children.at( -1 ), tools ) )
		: cloneElement( element, undefined, tools, ...children );
}

function AccordionWithTools( { edit, look, ...props } ) {
	// Called as a function, always the same one, to reach the element it returns
	return addTools( edit( props ), <Tools key="dobra-tools" values={ look.values } /> );
}

/**
 * @param {Function} Edit Edit function of core/accordion
 * @return {Function} The same, with the search box and the button above the items
 */
export const withTools = ( Edit ) =>
	function AccordionTools( props ) {
		const look = useParentLook( props.clientId );
		return look?.isEnhanced ? (
			<AccordionWithTools { ...props } edit={ Edit } look={ look } />
		) : (
			<Edit { ...props } />
		);
	};

/**
 * @param {Function} Edit Edit function of core/accordion-heading
 * @return {Function} The same, drawn by us when the accordion has a look of ours
 */
export const withTitle = ( Edit ) =>
	function AccordionTitle( props ) {
		const look = useParentLook( props.clientId );
		return look?.isEnhanced ? <Title { ...props } look={ look } /> : <Edit { ...props } />;
	};
