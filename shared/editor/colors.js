/**
 * Colors linked to the site's palette
 *
 * A color chosen from the palette is saved as a link to it, with the color itself as a
 * fallback: var(--wp--preset--color--primary, #0073aa). The block follows the palette when it
 * changes, and keeps its color when the palette no longer has it.
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { useMemo } from '@wordpress/element';
import { useSettings } from './native';

const LINK = /^var\(\s*--wp--preset--(color|gradient)--([\w-]+)\s*(?:,\s*(.+))?\)$/;

// As WordPress turns a palette name into a CSS variable
const toSlug = ( slug ) =>
	String( slug )
		.replace( /([a-z])([A-Z])/g, '$1-$2' )
		.replace( /([a-zA-Z])(\d)/g, '$1-$2' )
		.replace( /(\d)([a-zA-Z])/g, '$1-$2' )
		.replace( /[^\w]+|_+/g, '-' )
		.toLowerCase();

export const isGradient = ( value ) => /gradient\(/.test( value || '' );

// The lists WordPress shows in its colour picker
const getGroups = ( key, ...lists ) =>
	[
		[ __( 'Theme', 'dobra-blocks' ), 'theme' ],
		[ __( 'Default', 'dobra-blocks' ), 'default' ],
		[ __( 'Custom', 'dobra-blocks' ), 'custom' ],
	]
		.map( ( [ name, slug ], index ) => ( { name, slug, [ key ]: lists[ index ] } ) )
		.filter( ( { [ key ]: list } ) => list?.length > 0 );

/**
 * Palette of the site, and how to read and save its colors
 *
 * @return {Object} colors, gradients, limits, resolve and link
 */
export function usePalette() {
	const [
		themeColors,
		customColors,
		defaultColors,
		showsDefaultColors,
		acceptsAnyColor,
		themeGradients,
		customGradients,
		defaultGradients,
		showsDefaultGradients,
		acceptsAnyGradient,
	] = useSettings(
		'color.palette.theme',
		'color.palette.custom',
		'color.palette.default',
		'color.defaultPalette',
		'color.custom',
		'color.gradients.theme',
		'color.gradients.custom',
		'color.gradients.default',
		'color.defaultGradients',
		'color.customGradient'
	);

	return useMemo( () => {
		const presets = {
			// The site's own colors win over the ones WordPress brings
			color: [ themeColors, customColors, defaultColors ].flatMap( ( list ) => list || [] ),
			gradient: [ themeGradients, customGradients, defaultGradients ].flatMap(
				( list ) => list || []
			),
		};

		return {
			settings: {
				colors: getGroups( 'colors', themeColors, showsDefaultColors && defaultColors, customColors ),
				gradients: getGroups(
					'gradients',
					themeGradients,
					showsDefaultGradients && defaultGradients,
					customGradients
				),
				disableCustomColors: ! acceptsAnyColor,
				disableCustomGradients: ! acceptsAnyGradient,
			},
			resolve: ( value ) => {
				const [ , kind, slug, fallback ] = String( value ?? '' ).match( LINK ) || [];
				return kind
					? presets[ kind ].find( ( preset ) => toSlug( preset.slug ) === slug )?.[ kind ] ??
							fallback
					: value;
			},
			link: ( value ) => {
				const kind = isGradient( value ) ? 'gradient' : 'color';
				const preset = presets[ kind ].find(
					( { [ kind ]: color } ) => color?.toLowerCase() === value?.toLowerCase()
				);
				return preset
					? `var(--wp--preset--${ kind }--${ toSlug( preset.slug ) }, ${ value })`
					: value;
			},
		};
	}, [
		themeColors,
		customColors,
		defaultColors,
		showsDefaultColors,
		acceptsAnyColor,
		themeGradients,
		customGradients,
		defaultGradients,
		showsDefaultGradients,
		acceptsAnyGradient,
	] );
}
