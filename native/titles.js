/**
 * What the plugin adds to one title: subtitle and badge, and for a tab also an icon and
 * whether visitors see it
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { InspectorControls, store as blockEditorStore } from '@wordpress/block-editor';
import { TextControl, ToggleControl } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { decodeEntities } from '@wordpress/html-entities';
import { ToolsPanel, ToolsPanelItem } from '@shared/editor/native';
import { toStoredText } from '@shared/utils/plain-text';
import { CopyLink } from './CopyLink';
import { IconRow } from '@shared/editor/IconRow';

const NO_ICON = { kind: 'char', value: '' };
const CHARACTERS = [ '★', '♥', '✓', '☎', '✉', '⚑', '⚙', '€' ];

const getTexts = () => [
	{
		name: 'dobraSubtitle',
		label: __( 'Subtitle', 'dobra-blocks' ),
		help: __( 'A smaller line under the title', 'dobra-blocks' ),
	},
	{
		name: 'dobraBadge',
		label: __( 'Badge', 'dobra-blocks' ),
		help: __( 'Short text next to the title, such as “New” or “3”.', 'dobra-blocks' ),
	},
];

/**
 * @param {Object}  props
 * @param {string}  props.panelId  Selected block
 * @param {string}  props.titleId  Block that keeps the texts: core/accordion-heading or core/tab-panel
 * @param {string}  props.title    Name of the panel
 * @param {boolean} props.isTab    Whether it is a tab
 */
export function TitleSettings( { panelId, titleId, title, isTab } ) {
	const attributes = useSelect(
		( select ) => select( blockEditorStore ).getBlockAttributes( titleId ),
		[ titleId ]
	);
	const { updateBlockAttributes } = useDispatch( blockEditorStore );
	if ( ! attributes ) {
		return null;
	}
	const save = ( updates ) => updateBlockAttributes( titleId, updates );
	const names = [ 'dobraSubtitle', 'dobraBadge', ...( isTab ? [ 'dobraIcon', 'dobraHidden' ] : [] ) ];
	const getItem = ( name, label ) => ( {
		label,
		panelId,
		className: 'dobra-blocks-item',
		isShownByDefault: true,
		hasValue: () => Boolean( attributes[ name ] ),
		onDeselect: () => save( { [ name ]: undefined } ),
	} );
	return (
		<InspectorControls>
			<ToolsPanel
				label={ title }
				panelId={ panelId }
				resetAll={ () => save( Object.fromEntries( names.map( ( name ) => [ name, undefined ] ) ) ) }
			>
				{ getTexts().map( ( { name, label, help } ) => (
					<ToolsPanelItem key={ name } { ...getItem( name, label ) }>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ label }
							help={ help }
							value={ decodeEntities( attributes[ name ] || '' ) }
							onChange={ ( text ) => save( { [ name ]: toStoredText( text ) || undefined } ) }
						/>
					</ToolsPanelItem>
				) ) }
				{ isTab && (
					<ToolsPanelItem { ...getItem( 'dobraIcon', __( 'Tab icon', 'dobra-blocks' ) ) }>
						<IconRow
							label={ __( 'Tab icon', 'dobra-blocks' ) }
							options={ [ { name: 'icon' } ] }
							values={ { icon: attributes.dobraIcon } }
							fallback={ NO_ICON }
							characters={ CHARACTERS }
							save={ ( { icon } ) => save( { dobraIcon: icon.value ? icon : undefined } ) }
						/>
					</ToolsPanelItem>
				) }
				{ isTab && (
					<ToolsPanelItem { ...getItem( 'dobraHidden', __( 'Hide this tab', 'dobra-blocks' ) ) }>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Hide this tab', 'dobra-blocks' ) }
							help={ __( 'Visitors do not see this tab.', 'dobra-blocks' ) }
							checked={ Boolean( attributes.dobraHidden ) }
							onChange={ ( value ) => save( { dobraHidden: value || undefined } ) }
						/>
					</ToolsPanelItem>
				) }
				<CopyLink
					anchor={ attributes.anchor }
					title={ isTab ? attributes.label : attributes.title }
					onChange={ ( anchor ) => save( { anchor } ) }
				/>
			</ToolsPanel>
		</InspectorControls>
	);
}
