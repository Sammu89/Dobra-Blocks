/**
 * Hide the controls of WordPress that repeat ours
 *
 * WordPress cannot show the colour or the size of a theme in its own controls: they would be
 * empty, as if nothing was chosen. Our sidebar has the same options with the value in use, and
 * also shows and changes what was chosen in the ones of WordPress before.
 *
 * @package
 * @since 1.0.0
 */

import { select } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { NATIVE_OPTIONS } from '@shared/config/native-generated';
import { findRoot } from './useLook';
import { BLOCK_TYPES, isEnhanced } from './look';

// Always the same list: the editor draws again when it gets another
const NONE = [];

const presets = ( path ) =>
	Object.fromEntries( [ 'custom', 'default', 'theme' ].map( ( origin ) => [ `${ path }.${ origin }`, NONE ] ) );

// Settings of the site that decide if WordPress shows the control of each CSS property
const BACKGROUND = {
	'color.background': false,
	'background.gradient': false,
	'color.customGradient': false,
	'color.defaultGradients': false,
	...presets( 'color.gradients' ),
};
const SETTINGS = {
	color: { 'color.text': false },
	background: BACKGROUND,
	'background-image': { 'background.backgroundImage': false, 'background.backgroundSize': false },
	'font-family': presets( 'typography.fontFamilies' ),
	'font-size': {
		...presets( 'typography.fontSizes' ),
		'typography.customFontSize': false,
		'typography.defaultFontSizes': false,
	},
	'font-weight': { 'typography.fontWeight': false, 'typography.fontStyle': false },
	'font-style': {},
	'line-height': { 'typography.lineHeight': false },
	'letter-spacing': { 'typography.letterSpacing': false },
	'text-transform': { 'typography.textTransform': false },
	'text-decoration': { 'typography.textDecoration': false },
	'border-color': { 'border.color': false },
	'border-width': { 'border.width': false },
	'border-style': { 'border.style': false },
	'border-radius': { 'border.radius': false },
	'box-shadow': { shadow: false },
	padding: { 'spacing.padding': false },
	gap: { 'spacing.blockGap': false },
	'justify-content': {},
};

const hidden = {};
Object.values( NATIVE_OPTIONS ).forEach( ( options ) =>
	Object.values( options ).forEach( ( { block, property } ) => {
		if ( property ) {
			hidden[ block ] = { ...hidden[ block ], ...SETTINGS[ property ] };
		}
	} )
);

// Boxes around what our options colour. Their own colours are hidden once the block has a look
// of ours, unless the person had chosen one
const AROUND = [ 'core/tabs', 'core/accordion', 'core/accordion-item', 'core/accordion-panel', 'core/tab-panel' ];
const COLORS = { ...SETTINGS.color, ...BACKGROUND };

const hasOwnColors = ( { textColor, backgroundColor, gradient, style } ) =>
	Boolean(
		textColor ||
			backgroundColor ||
			gradient ||
			style?.color?.text ||
			style?.color?.background ||
			style?.color?.gradient ||
			style?.background?.gradient
	);

function hasLook( clientId ) {
	const editor = select( blockEditorStore );
	const rootId = findRoot( editor, clientId );
	const root = rootId && editor.getBlockAttributes( rootId );
	if ( ! root ) {
		return false;
	}
	const parts = editor
		.getClientIdsOfDescendants( [ rootId ] )
		.map( ( id ) => editor.getBlockAttributes( id ) );
	return isEnhanced( root, BLOCK_TYPES[ editor.getBlockName( rootId ) ] ? parts : [] );
}

/**
 * Filter "blockEditor.useSetting.before"
 *
 * @param {*}      result    Undefined, or what another plugin decided
 * @param {string} path      Setting
 * @param {string} clientId  Block that asks
 * @param {string} blockName Its name
 * @return {*} Undefined to let WordPress answer
 */
export function hideControls( result, path, clientId, blockName ) {
	if ( result !== undefined || ! clientId ) {
		return result;
	}
	if ( hidden[ blockName ] && path in hidden[ blockName ] ) {
		return hidden[ blockName ][ path ];
	}
	if (
		AROUND.includes( blockName ) &&
		path in COLORS &&
		! hasOwnColors( select( blockEditorStore ).getBlockAttributes( clientId ) || {} ) &&
		hasLook( clientId )
	) {
		return COLORS[ path ];
	}
	return result;
}
