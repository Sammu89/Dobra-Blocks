/**
 * Background, colour filter and blur: the one list the three blocks share
 *
 * A "backdrop-panel" in a schema becomes the options below. The styles are in
 * styles/shared/backdrop.scss. On the page server/backdrop.php swaps the photo for a small copy
 * already blurred, and gives an accordion group the photo of its accordions.
 */

const BACKDROPS = [
	{ value: 'none', label: 'Colors only' },
	{ value: 'photo', label: 'Photo' },
	{ value: 'patches', label: 'Patches of color' },
];
const WITH_BACKDROP = { backdrop: [ 'photo', 'patches' ] };

/**
 * @param {string} macroName Name in the schema
 * @param {Object} macro     Definition: "companions", values that come with a photo, because the
 *                           backgrounds of a theme would hide it; "readable", pairs of text and
 *                           background options whose contrast the editor checks; "panel", the
 *                           label of the choice to fill only the panels, for blocks with panels
 * @param {string} blockType Block type
 * @return {Object} Options by name
 */
function expandBackdropPanelMacro( macroName, macro, blockType ) {
	const shared = { themeable: true, appliesTo: macro.appliesTo, element: macro.appliesTo };
	const range = { type: 'number', control: 'RangeControl', min: 0 };
	const behavior = { outputsCSS: false };
	const name = ( part ) => `${ blockType }-box-${ part }`;
	// The index is one surface: its photo and its glass would be the same layer
	const glassWhen = macro.panel ? {} : { showWhen: { backdrop: [ 'none' ] } };

	const options = {
		backdrop: {
			type: 'string',
			default: 'none',
			label: 'Background',
			control: 'SelectControl',
			options: BACKDROPS,
			...behavior,
			dataAttr: 'backdrop',
			simple: true,
			bringsAlong: { when: WITH_BACKDROP.backdrop, values: macro.companions },
		},
		backdropImage: {
			type: 'string',
			default: 'none',
			label: 'Photo',
			control: 'ImageControl',
			cssVar: name( 'image' ),
			nativeProperty: 'background-image',
			simple: true,
			showWhen: { backdrop: [ 'photo' ] },
		},
		backdropPatch1: {
			type: 'string',
			default: '#b5482f',
			label: 'First Color',
			control: 'ColorControl',
			cssVar: name( 'patch-1' ),
			simple: true,
			showWhen: { backdrop: [ 'patches' ] },
		},
		backdropPatch2: {
			type: 'string',
			default: '#2f5d62',
			label: 'Second Color',
			control: 'ColorControl',
			cssVar: name( 'patch-2' ),
			simple: true,
			showWhen: { backdrop: [ 'patches' ] },
		},
		backdropBlur: {
			...range,
			default: 22,
			max: 60,
			unit: 'px',
			label: 'Blur the Photo',
			cssVar: name( 'blur' ),
			simple: true,
			showWhen: { backdrop: [ 'photo' ] },
		},
		...( macro.panel && {
			backdropPlace: {
				type: 'string',
				default: 'block',
				label: 'Where',
				control: 'ToggleGroupControl',
				options: [
					{ value: 'block', label: 'Whole block' },
					{ value: 'panels', label: macro.panel },
				],
				...behavior,
				dataAttr: 'backdrop-place',
				showWhen: WITH_BACKDROP,
			},
		} ),
		filterColor: {
			type: 'string',
			default: '#15100c',
			label: 'Color',
			control: 'ColorControl',
			gradient: true,
			cssVar: name( 'filter' ),
			simple: true,
			showWhen: WITH_BACKDROP,
		},
		filterStrength: {
			...range,
			default: 45,
			max: 100,
			unit: '%',
			label: 'Strength',
			control: 'FilterControl',
			readable: macro.readable,
			cssVar: name( 'filter-strength' ),
			simple: true,
			showWhen: WITH_BACKDROP,
		},
		glassStrength: {
			...range,
			default: 100,
			max: 100,
			unit: '%',
			label: 'Color Strength',
			control: 'GlassControl',
			controlId: 'glass',
			cssVar: name( 'glass-strength' ),
			dataAttr: 'glass',
			simple: true,
			...glassWhen,
		},
		glassBlur: {
			...range,
			default: 0,
			max: 40,
			unit: 'px',
			label: 'Blur Strength',
			control: 'GlassControl',
			controlId: 'glass',
			cssVar: name( 'glass-blur' ),
			simple: true,
			...glassWhen,
		},
		textPlace: {
			type: 'string',
			default: 'front',
			label: 'Text Position',
			control: 'SelectControl',
			options: [
				{ value: 'front', label: 'In front of everything' },
				{ value: 'filter', label: 'Behind the color filter' },
				{ value: 'blur', label: 'Behind the blur' },
			],
			...behavior,
			dataAttr: 'text-place',
			showWhen: WITH_BACKDROP,
		},
		textBlur: {
			...range,
			default: 5,
			min: 1,
			max: 16,
			unit: 'px',
			label: 'Blur the Text',
			cssVar: name( 'text-blur' ),
			showWhen: { ...WITH_BACKDROP, textPlace: [ 'blur' ] },
		},
		textReveal: {
			type: 'boolean',
			default: true,
			label: 'Readable on Mouse Over or Touch',
			description: 'Without it nobody can read the text: only for decoration',
			control: 'ToggleControl',
			...behavior,
			dataAttr: 'text-reveal',
			showWhen: { ...WITH_BACKDROP, textPlace: [ 'blur' ] },
		},
	};
	return Object.fromEntries(
		Object.entries( options ).map( ( [ key, option ] ) => [ key, { ...shared, ...option } ] )
	);
}

module.exports = { expandBackdropPanelMacro };
