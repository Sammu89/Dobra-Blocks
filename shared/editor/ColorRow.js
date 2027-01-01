/**
 * One colour of the sidebar
 *
 * The row and the picker look like WordPress's. Its own row would show an empty circle until
 * the person chooses a colour, although the theme has one there; this one always shows the
 * colour in use. It also accepts a gradient where the option is a whole background.
 *
 * @package
 * @since 1.0.0
 */

import { Button, ColorIndicator, Dropdown } from '@wordpress/components';
import { ColorGradientControl, DropdownContentWrapper, GROUPED_COLORS, HStack } from './native';
import { isGradient, usePalette } from './colors';
import { getShared, withMixed } from './controls';

const POPOVER = { placement: 'left-start', offset: 36, shift: true };

const getValues = ( value ) =>
	typeof value === 'object' && value !== null ? Object.values( value ) : [ value ];

// Colour of the text around the block, for one that takes it from there
function getTextColor( clientId ) {
	const canvas = document.querySelector( 'iframe[name="editor-canvas"]' )?.contentDocument || document;
	const element = canvas.querySelector( `[data-block="${ clientId }"]` );
	return element ? canvas.defaultView.getComputedStyle( element ).color : undefined;
}

/**
 * The colour a person sees on the page
 *
 * @param {*}        value    Stored value
 * @param {Object}   option   Option it belongs to
 * @param {Object}   values   All values
 * @param {Function} resolve  Turns a link to the palette into its colour
 * @param {string}   clientId Block
 * @return {string|undefined} Colour or gradient; undefined for none
 */
function getColorInUse( value, option, values, resolve, clientId ) {
	const color = resolve( value );
	if ( ! color || color === 'transparent' || color === 'none' ) {
		return undefined;
	}
	if ( ! [ 'inherit', 'currentcolor' ].includes( String( color ).toLowerCase() ) ) {
		return color;
	}
	const { inherits } = option;
	return inherits && values[ inherits ]
		? getColorInUse( values[ inherits ], {}, values, resolve, clientId )
		: getTextColor( clientId );
}

/**
 * @param {Object}   props
 * @param {Object[]} props.options  Options that get the colour, usually one
 * @param {Object}   props.values   Block attributes
 * @param {Function} props.save     Stores a value per option name
 * @param {string}   props.label    Name of the colour
 * @param {string}   props.fullName Name with the part of the block it belongs to
 * @param {string}   props.clientId Block in the editor
 */
export function ColorRow( { options, values, save, label, fullName, clientId } ) {
	const { settings, resolve, link } = usePalette();
	const { value, isMixed } = getShared(
		options.flatMap( ( { name } ) => getValues( values[ name ] ) )
	);
	const color = getColorInUse( value, options[ 0 ], values, resolve, clientId );
	const acceptsGradient = options[ 0 ].cssProperty === 'background' || options[ 0 ].gradient;

	// Choosing one kind clears the other, which arrives here as an empty value
	const onChange = ( next ) => {
		if ( ! next ) {
			return;
		}
		const linked = link( next );
		save(
			Object.fromEntries(
				options.map( ( { name } ) => [
					name,
					typeof values[ name ] === 'object' && values[ name ] !== null
						? Object.fromEntries( Object.keys( values[ name ] ).map( ( side ) => [ side, linked ] ) )
						: linked,
				] )
			)
		);
	};

	return (
		<Dropdown
			className="dobra-blocks-color"
			popoverProps={ POPOVER }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Button
					className="dobra-blocks-color__button"
					aria-expanded={ isOpen }
					aria-label={ fullName }
					onClick={ onToggle }
				>
					<HStack justify="flex-start">
						<ColorIndicator colorValue={ color } />
						<span className="dobra-blocks-color__name">{ withMixed( label, isMixed ) }</span>
					</HStack>
				</Button>
			) }
			renderContent={ () => (
				<DropdownContentWrapper paddingSize="none">
					<div className="block-editor-panel-color-gradient-settings__dropdown-content dobra-blocks-color__picker">
						<ColorGradientControl
							{ ...GROUPED_COLORS }
							__experimentalIsRenderedInSidebar
							label={ fullName }
							showTitle={ false }
							clearable={ false }
							enableAlpha
							colorValue={ isGradient( color ) ? undefined : color }
							onColorChange={ onChange }
							{ ...settings }
							gradients={ acceptsGradient ? settings.gradients : undefined }
							disableCustomGradients={ ! acceptsGradient || settings.disableCustomGradients }
							{ ...( acceptsGradient && {
								gradientValue: isGradient( color ) ? color : undefined,
								onGradientChange: onChange,
							} ) }
						/>
					</div>
				</DropdownContentWrapper>
			) }
		/>
	);
}
