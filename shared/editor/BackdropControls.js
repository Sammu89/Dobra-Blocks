/**
 * Strength of the colour filter, and the blur behind titles and panels
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useRef, useState } from '@wordpress/element';
import { Button, Notice, RangeControl as Range } from '@wordpress/components';
import { usePalette } from './colors';
import { checkLegibility, MINIMUM } from './legibility';
import { translateLabel } from '../utils/translate-label';

const NEW_SIZE = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };

function Slider( { option, label, value, onChange } ) {
	return (
		<Range
			{ ...NEW_SIZE }
			label={ label }
			value={ parseFloat( value ) || 0 }
			min={ option.min ?? 0 }
			max={ option.max }
			onChange={ ( next ) => next !== undefined && onChange( next ) }
		/>
	);
}

/**
 * Filter over the photo. A new photo gets the strength its texts need, and a warning says when
 * they cannot be read.
 *
 * @param {Object}   props
 * @param {Object[]} props.options The strength
 * @param {Object}   props.values  Value of every option
 * @param {Function} props.save    Stores a value per option name
 * @param {string}   props.label   Name of the option
 */
export function FilterControl( { options: [ option ], values, save, label } ) {
	const { name, readable } = option;
	const { resolve } = usePalette();
	const [ result, setResult ] = useState( null );
	const photo = useRef( values.backdropImage );
	const key = JSON.stringify(
		[
			'backdrop', 'backdropImage', 'backdropPatch1', 'backdropPatch2', 'backdropBlur', 'backdropPlace',
			'filterColor', name, 'glassStrength', 'glassBlur', 'textPlace', 'tabStyle', ...readable.flat(),
		].map( ( item ) => resolve( values[ item ] ) )
	);

	useEffect( () => {
		let isCurrent = true;
		const timer = setTimeout( async () => {
			const next = await checkLegibility( values, readable, resolve );
			if ( ! isCurrent ) {
				return;
			}
			const isNewPhoto = photo.current !== values.backdropImage;
			photo.current = values.backdropImage;
			if ( isNewPhoto && next && next.needed !== Number( values[ name ] ) ) {
				save( { [ name ]: next.needed } );
			}
			setResult( next );
		}, 150 );
		return () => {
			isCurrent = false;
			clearTimeout( timer );
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- "key" has all that is read
	}, [ key ] );

	const canImprove = result && result.best > result.contrast + 0.05 && result.needed !== Number( values[ name ] );
	const warning =
		result &&
		sprintf(
			/* translators: %s: Contrast, such as 3.2 */
			__( 'Part of the text is hard to read: contrast of %s to 1, and it should be 4.5 or more.', 'dobra-blocks' ),
			result.contrast.toFixed( 1 )
		);
	return (
		<>
			<Slider
				option={ option }
				label={ label }
				value={ values[ name ] }
				onChange={ ( next ) => save( { [ name ]: next } ) }
			/>
			{ result && result.contrast < MINIMUM && (
				// Without "spokenMessage" WordPress draws the button again to read it, and fails
				<Notice
					status="warning"
					isDismissible={ false }
					spokenMessage={ warning }
					className="dobra-blocks-legibility"
				>
					<p>{ warning }</p>
					{ canImprove ? (
						<Button size="small" variant="secondary" onClick={ () => save( { [ name ]: result.needed } ) }>
							{ sprintf(
								/* translators: %d: Strength of the color filter, in percent */
								__( 'Set the strength to %d', 'dobra-blocks' ),
								result.needed
							) }
						</Button>
					) : (
						<p>{ __( 'More strength does not help here: change the color of the filter or of the text.', 'dobra-blocks' ) }</p>
					) }
				</Notice>
			) }
		</>
	);
}

// The single slider goes from a solid colour to clear glass with this much blur
const FULL_BLUR = 25;

/**
 * See-through backgrounds that blur what is behind them. Simple mode has one slider for both
 *
 * @param {Object}   props
 * @param {Object[]} props.options  Strength of the colour and of the blur
 * @param {Object}   props.values   Value of every option
 * @param {boolean}  props.isSimple Whether one slider sets both
 * @param {Function} props.save     Stores a value per option name
 * @param {string}   props.label    Name of the single slider
 */
export function GlassControl( { options, values, isSimple, save, label } ) {
	const [ strength, blur ] = options;
	if ( [ 'photo', 'patches' ].includes( values.backdrop ) && values.backdropPlace === 'panels' ) {
		return (
			<p className="dobra-blocks-help">
				{ __( 'With the background only in the panels, the titles keep a solid color.', 'dobra-blocks' ) }
			</p>
		);
	}
	const amount = 100 - ( parseFloat( values[ strength.name ] ) || 0 );
	if ( isSimple ) {
		return (
			<Range
				{ ...NEW_SIZE }
				label={ label }
				help={ __( '0 is a solid color. Higher values let what is behind show, blurred.', 'dobra-blocks' ) }
				value={ amount }
				min={ 0 }
				max={ 100 }
				onChange={ ( next ) =>
					next !== undefined &&
					save( {
						[ strength.name ]: 100 - next,
						[ blur.name ]: Math.round( ( next * FULL_BLUR ) / 100 ),
					} )
				}
			/>
		);
	}
	return (
		<div className="dobra-blocks-field">
			{ options.map( ( option ) => (
				<Slider
					key={ option.name }
					option={ option }
					label={ translateLabel( option.label ) }
					value={ values[ option.name ] }
					onChange={ ( next ) => save( { [ option.name ]: next } ) }
				/>
			) ) }
		</div>
	);
}
