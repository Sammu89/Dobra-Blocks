/**
 * Options of one tab: subtitle, badge, icon, link and whether it shows
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { decodeEntities } from '@wordpress/html-entities';
import { BaseControl, Button, TextControl, ToggleControl } from '@wordpress/components';
import { DirectLink } from './DirectLink';
import { IconControl } from './IconControl';
import { HStack, VStack } from './native';
import { renderSingleIcon } from '../utils/icon-renderer';
import { toStoredText } from '../utils/plain-text';

const NO_ICON = { kind: 'char', value: '' };
const CHARACTERS = [ '★', '♥', '✓', '☎', '✉', '⚑', '⚙', '€' ];

/**
 * @param {Object}   props
 * @param {Object}   props.attributes Attributes of the tab
 * @param {Function} props.onChange   Receives the attributes that change
 */
export function TabSettings( { attributes, onChange } ) {
	const { tabId, icon, subtitle, badge, linkName, isDisabled } = attributes;
	const [ isChoosing, setIsChoosing ] = useState( false );
	return (
		<VStack className="dobra-blocks-tab__settings" spacing={ 4 }>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Subtitle', 'dobra-blocks' ) }
				help={ __( 'A smaller line under the title', 'dobra-blocks' ) }
				value={ decodeEntities( subtitle || '' ) }
				onChange={ ( text ) => onChange( { subtitle: toStoredText( text ) || undefined } ) }
			/>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Badge', 'dobra-blocks' ) }
				help={ __( 'Short text next to the title, such as “New” or “3”.', 'dobra-blocks' ) }
				value={ decodeEntities( badge || '' ) }
				onChange={ ( text ) => onChange( { badge: toStoredText( text ) || undefined } ) }
			/>
			<div>
				<HStack justify="flex-start">
					<BaseControl.VisualLabel style={ { margin: 0 } }>
						{ __( 'Tab icon', 'dobra-blocks' ) }
					</BaseControl.VisualLabel>
					{ icon && (
						<span className="dobra-blocks-tab__icon">
							{ renderSingleIcon( icon, 'inactive', 'tab-own' ) }
						</span>
					) }
					<Button
						variant="secondary"
						size="small"
						aria-expanded={ isChoosing }
						onClick={ () => setIsChoosing( ! isChoosing ) }
					>
						{ isChoosing && __( 'Close', 'dobra-blocks' ) }
						{ ! isChoosing &&
							( icon ? __( 'Change', 'dobra-blocks' ) : __( 'Choose', 'dobra-blocks' ) ) }
					</Button>
					{ icon && (
						<Button
							variant="tertiary"
							size="small"
							isDestructive
							onClick={ () => onChange( { icon: undefined } ) }
						>
							{ __( 'Remove icon', 'dobra-blocks' ) }
						</Button>
					) }
				</HStack>
			</div>
			{ isChoosing && (
				<IconControl
					label={ __( 'Tab icon', 'dobra-blocks' ) }
					options={ [ { name: 'icon' } ] }
					values={ { icon } }
					fallback={ NO_ICON }
					characters={ CHARACTERS }
					save={ ( { icon: next } ) => onChange( { icon: next.value ? next : undefined } ) }
				/>
			) }
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Disabled', 'dobra-blocks' ) }
				help={ __( 'Visitors do not see this tab.', 'dobra-blocks' ) }
				checked={ isDisabled || false }
				onChange={ ( value ) => onChange( { isDisabled: value } ) }
			/>
			<DirectLink
				name={ linkName }
				id={ tabId }
				onChange={ ( name ) => onChange( { linkName: name } ) }
			/>
		</VStack>
	);
}
