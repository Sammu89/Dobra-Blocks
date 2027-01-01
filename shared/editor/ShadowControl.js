/**
 * Shadow, made of one or more layers
 *
 * Saved as a list of layers. "none" and shadows written as CSS stay as
 * they are until they are changed here.
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { BaseControl, Button, ColorIndicator, ColorPalette, Dropdown, TextControl, ToggleControl } from '@wordpress/components';
import { plus, trash } from '@wordpress/icons';
import { GROUPED_COLORS, Grid, HStack, UnitControl, VStack } from './native';
import { usePalette } from './colors';
import { parseSize } from './sizes';
import { duplicateShadowLayer, formatShadowValue } from '../utils/shadow-utils';

const UNITS = [ 'px', 'em', 'rem' ].map( ( unit ) => ( { value: unit, label: unit } ) );

function Layer( { layer, title, onChange, onRemove } ) {
	const palette = usePalette();
	const sizes = {
		x: __( 'X Offset', 'dobra-blocks' ),
		y: __( 'Y Offset', 'dobra-blocks' ),
		blur: __( 'Blur', 'dobra-blocks' ),
		spread: __( 'Spread', 'dobra-blocks' ),
	};
	return (
		<VStack className="dobra-blocks-shadow" spacing={ 3 }>
			<HStack>
				<strong>{ title }</strong>
				<Button
					size="small"
					icon={ trash }
					label={ __( 'Delete layer', 'dobra-blocks' ) }
					onClick={ onRemove }
				/>
			</HStack>
			<Dropdown
				popoverProps={ { placement: 'left-start', offset: 36, shift: true } }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<Button
						__next40pxDefaultSize
						className="dobra-blocks-shadow__color"
						variant="tertiary"
						aria-expanded={ isOpen }
						onClick={ onToggle }
					>
						<ColorIndicator colorValue={ palette.resolve( layer.color ) } />
						{ __( 'Color', 'dobra-blocks' ) }
					</Button>
				) }
				renderContent={ () => (
					<div className="dobra-blocks-shadow__palette">
						<ColorPalette
							{ ...GROUPED_COLORS }
							__experimentalIsRenderedInSidebar
							enableAlpha
							clearable={ false }
							colors={ palette.settings.colors }
							disableCustomColors={ palette.settings.disableCustomColors }
							value={ palette.resolve( layer.color ) }
							onChange={ ( color ) =>
								color && onChange( { ...layer, color: palette.link( color ) } )
							}
						/>
					</div>
				) }
			/>
			<Grid columns={ 2 } gap={ 3 }>
				{ Object.entries( sizes ).map( ( [ part, label ] ) => (
					<UnitControl
						key={ part }
						__next40pxDefaultSize
						label={ label }
						units={ UNITS }
						min={ part === 'blur' ? 0 : undefined }
						value={ formatShadowValue( layer[ part ] ) }
						onChange={ ( size ) => {
							const [ value = 0, unit ] = parseSize( size );
							onChange( { ...layer, [ part ]: { value, unit: unit || 'px' } } );
						} }
					/>
				) ) }
			</Grid>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Inside the block', 'dobra-blocks' ) }
				checked={ layer.inset === true }
				onChange={ ( inset ) => onChange( { ...layer, inset } ) }
			/>
		</VStack>
	);
}

export function ShadowControl( { options: [ option ], values, save, label } ) {
	const value = values[ option.name ];
	const change = ( next ) => save( { [ option.name ]: next } );

	if ( typeof value === 'string' && value !== 'none' && value !== '' ) {
		return (
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ label }
				help={ __( 'Shadow written as CSS. Empty the field to build it with layers.', 'dobra-blocks' ) }
				value={ value }
				onChange={ ( text ) => change( text || 'none' ) }
			/>
		);
	}

	const layers = Array.isArray( value ) ? value : [];
	const changeLayers = ( next ) =>
		change( next.length === 0 && typeof option.default === 'string' ? 'none' : next );
	return (
		<VStack spacing={ 3 }>
			<BaseControl.VisualLabel>{ label }</BaseControl.VisualLabel>
			{ layers.map( ( layer, index ) => (
				<Layer
					key={ index }
					title={ sprintf(
						/* translators: %d: Number of the shadow layer */
						__( 'Layer %d', 'dobra-blocks' ),
						index + 1
					) }
					layer={ layer }
					onChange={ ( next ) =>
						changeLayers( layers.map( ( item, at ) => ( at === index ? next : item ) ) )
					}
					onRemove={ () => changeLayers( layers.filter( ( item, at ) => at !== index ) ) }
				/>
			) ) }
			<Button
				__next40pxDefaultSize
				variant="secondary"
				icon={ plus }
				onClick={ () =>
					changeLayers( [ ...layers, duplicateShadowLayer( layers[ layers.length - 1 ], layers.length ? 4 : 0 ) ] )
				}
			>
				{ __( 'Add shadow layer', 'dobra-blocks' ) }
			</Button>
		</VStack>
	);
}
