/**
 * WordPress controls used in the sidebar
 *
 * WordPress names many of its controls "__experimental…" until it promises not to change
 * them. This is the only file that knows those names: it takes the final name when WordPress
 * has it and the experimental one otherwise, so nothing breaks when a control is promoted.
 *
 * @package
 * @since 1.0.0
 */

import * as blockEditor from '@wordpress/block-editor';
import * as components from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { getEditorSettings } from './settings';

const find = ( library, name ) =>
	library[ name ] ?? library[ `__experimental${ name.charAt( 0 ).toUpperCase() }${ name.slice( 1 ) }` ];

export const BorderBoxControl = find( components, 'BorderBoxControl' );
export const BorderControl = find( components, 'BorderControl' );
export const BoxControl = find( components, 'BoxControl' );
export const DropdownContentWrapper = find( components, 'DropdownContentWrapper' ) ?? 'div';
export const Grid = find( components, 'Grid' );
export const HStack = find( components, 'HStack' );
export const ToggleGroupControl = find( components, 'ToggleGroupControl' );
export const ToggleGroupControlOption = find( components, 'ToggleGroupControlOption' );
export const ToggleGroupControlOptionIcon = find( components, 'ToggleGroupControlOptionIcon' );
export const ToolsPanel = find( components, 'ToolsPanel' );
export const ToolsPanelItem = find( components, 'ToolsPanelItem' );
export const UnitControl = find( components, 'UnitControl' );
export const VStack = find( components, 'VStack' );

export const BorderRadiusControl = find( blockEditor, 'BorderRadiusControl' );
export const ColorGradientControl = find( blockEditor, 'ColorGradientControl' );
export const FontAppearanceControl = find( blockEditor, 'FontAppearanceControl' );
export const FontFamilyControl = find( blockEditor, 'FontFamilyControl' );
export const LetterSpacingControl = find( blockEditor, 'LetterSpacingControl' );
export const TextDecorationControl = find( blockEditor, 'TextDecorationControl' );
export const TextTransformControl = find( blockEditor, 'TextTransformControl' );

// The older controls have to be told that colours come in groups: theme, default, custom
export const GROUPED_COLORS = blockEditor.useSettings ? {} : { __experimentalHasMultipleOrigins: true };

const useBlockSettings =
	blockEditor.useSettings ??
	// eslint-disable-next-line react-hooks/rules-of-hooks -- same number of calls every time
	( ( ...paths ) => paths.map( ( path ) => blockEditor.useSetting( path ) ) );

const readPath = ( values, path ) =>
	path.split( '.' ).reduce( ( value, key ) => value?.[ key ], values );

// On WordPress's own blocks we hide its repeated controls (native/hide-controls.js), and this is
// where their lists come from: ours have to read them from the site
function useSiteSettings( ...paths ) {
	const features = useSelect(
		( select ) => select( blockEditor.store ).getSettings().__experimentalFeatures,
		[]
	);
	return paths.map( ( path ) => readPath( features, path ) );
}

/**
 * Settings of the site for the current block
 *
 * WordPress 6.3 only reads one at a time.
 *
 * @param {...string} paths Setting names, always the same ones in the same order
 * @return {Array} Values
 */
export const useSettings = ( ...paths ) => {
	const isNative = getEditorSettings().edition === 'native';
	// eslint-disable-next-line react-hooks/rules-of-hooks -- the edition never changes
	return isNative ? useSiteSettings( ...paths ) : useBlockSettings( ...paths );
};
