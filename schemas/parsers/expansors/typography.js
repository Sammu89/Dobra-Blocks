const { buildKebabName } = require( '../naming-utils' );

const DEFAULT_FIELDS = [ 'fontFamily', 'fontSize', 'lineHeight' ];

// Every value of "text-decoration-line" that draws something
const LINES = [ 'underline', 'overline', 'line-through' ];
const DECORATIONS = [
	...LINES,
	...LINES.slice( 1 ).map( ( line ) => `underline ${ line }` ),
	'overline line-through',
	LINES.join( ' ' ),
];

const FIELD_DEFS = {
	fontFamily: {
		suffix: 'FontFamily',
		type: 'string',
		control: 'FontFamilyControl',
		cssVarSuffix: 'font-family',
		cssProperty: 'font-family',
		default: 'inherit',
		label: 'Font Family',
	},
	fontSize: {
		suffix: 'FontSize',
		type: 'string',
		control: 'FontSizeControl',
		cssVarSuffix: 'font-size',
		cssProperty: 'font-size',
		default: '1rem',
		label: 'Font Size',
		responsive: true,
	},
	lineHeight: {
		suffix: 'LineHeight',
		type: 'number',
		control: 'LineHeightControl',
		cssVarSuffix: 'line-height',
		cssProperty: 'line-height',
		default: 1.4,
		label: 'Line Height',
	},
	fontStyle: {
		suffix: 'FontStyle',
		type: 'string',
		control: 'FontAppearanceControl',
		cssVarSuffix: 'font-style',
		cssProperty: 'font-style',
		default: 'normal',
		label: 'Font Style',
		supportsState: false,
	},
	noLineBreak: {
		suffix: 'NoLineBreak',
		type: 'string',
		control: 'ToggleControl',
		on: 'nowrap',
		off: 'normal',
		cssVarSuffix: 'white-space',
		cssProperty: 'white-space',
		default: 'normal',
		label: 'Text in single line',
		supportsState: false,
	},
	fontWeight: {
		suffix: 'FontWeight',
		type: 'number',
		control: 'FontAppearanceControl',
		cssVarSuffix: 'font-weight',
		cssProperty: 'font-weight',
		default: 400,
		label: 'Font Weight',
		min: 100,
		max: 900,
		step: 100,
	},
	decorationColor: {
		suffix: 'DecorationColor',
		type: 'string',
		control: 'ColorControl',
		cssVarSuffix: 'decoration-color',
		cssProperty: 'text-decoration-color',
		default: 'currentColor',
		label: 'Decoration Color',
		description: 'Color for text decorations',
		supportsState: false,
	},
	decorationStyle: {
		suffix: 'DecorationStyle',
		type: 'string',
		control: 'SelectControl',
		cssVarSuffix: 'decoration-style',
		cssProperty: 'text-decoration-style',
		default: 'solid',
		label: 'Decoration Style',
		description: 'Style for text decorations',
		options: [
			{ value: 'solid', label: 'Solid' },
			{ value: 'dashed', label: 'Dashed' },
			{ value: 'dotted', label: 'Dotted' },
			{ value: 'wavy', label: 'Wavy' },
			{ value: 'double', label: 'Double' },
		],
		supportsState: false,
	},
	decorationWidth: {
		suffix: 'DecorationWidth',
		type: 'string',
		control: 'SizeControl',
		cssVarSuffix: 'decoration-width',
		cssProperty: 'text-decoration-thickness',
		default: 'auto',
		label: 'Decoration Width',
		description: 'Thickness of text decorations',
		supportsState: false,
	},
	letterSpacing: {
		suffix: 'LetterSpacing',
		type: 'string',
		control: 'LetterSpacingControl',
		cssVarSuffix: 'letter-spacing',
		cssProperty: 'letter-spacing',
		default: '0em',
		label: 'Letter Spacing',
		description: 'Space between letters',
	},
	textTransform: {
		suffix: 'TextTransform',
		type: 'string',
		control: 'TextTransformControl',
		cssVarSuffix: 'text-transform',
		cssProperty: 'text-transform',
		default: 'none',
		label: 'Letter Case',
		description: 'Text transformation',
	},
	alignment: {
		suffix: 'Alignment',
		type: 'string',
		control: 'ToggleGroupControl',
		options: [ 'left', 'center', 'right' ],
		cssVarSuffix: 'alignment',
		cssProperty: 'text-align',
		default: 'left',
		label: 'Text Alignment',
		description: 'Text alignment',
	},
	offsetX: {
		suffix: 'OffsetX',
		type: 'string',
		control: 'SizeControl',
		min: -100,
		max: 100,
		cssVarSuffix: 'offset-x',
		cssProperty: 'left',
		default: '0px',
		label: 'Horizontal Offset (X)',
		description: 'Move text left/right (negative = left, positive = right)',
		responsive: true,
	},
	offsetY: {
		suffix: 'OffsetY',
		type: 'string',
		control: 'SizeControl',
		min: -100,
		max: 100,
		cssVarSuffix: 'offset-y',
		cssProperty: 'top',
		default: '0px',
		label: 'Vertical Offset (Y)',
		description: 'Move text up/down (negative = up, positive = down)',
		responsive: true,
	},
	textShadow: {
		suffix: 'TextShadow',
		type: 'array',
		control: 'ShadowControl',
		cssVarSuffix: 'text-shadow',
		cssProperty: 'text-shadow',
		default: [],
		label: 'Text Shadow',
	},
	textDecoration: {
		suffix: 'TextDecoration',
		type: 'string',
		control: 'TextDecorationControl',
		cssVarSuffix: 'text-decoration-line',
		cssProperty: 'text-decoration-line',
		default: 'none',
		label: 'Text Decoration',
		supportsState: false,
	},
};

function expandTypographyPanelMacro( macroName, macro, blockType ) {
	const expanded = {};
	const baseName = macroName || 'typography';
	const cssVarBase =
		macro.cssVar ||
		`${ blockType }-${ baseName.replace( /Typography$/, '' ) }`.replace( /_/g, '-' );
	const appliesToElement = macro.element || macro.appliesToElement || macro.appliesTo;
	const themeable = macro.themeable !== undefined ? macro.themeable : true;
	const defaults = macro.default || {};
	const fields = macro.fields && macro.fields.length ? macro.fields : DEFAULT_FIELDS;
	const states = macro.states && macro.states.length ? macro.states : [ 'base' ];

	states.forEach( ( state ) => {
		const stateSuffix =
			state === 'base' ? '' : state.charAt( 0 ).toUpperCase() + state.slice( 1 );
		const stateDefaults =
			defaults[ state ] && typeof defaults[ state ] === 'object'
				? defaults[ state ]
				: defaults;

		fields.forEach( ( fieldKey ) => {
			const def = FIELD_DEFS[ fieldKey ];
			if ( ! def ) {
				throw new Error( `Unknown typography field: ${ fieldKey }` );
			}

			// Build kebab-case attribute name
			const attrName = buildKebabName( baseName, def.suffix, stateSuffix );
			const fieldDefaults = stateDefaults[ fieldKey ];

			const entry = {
				type: def.type,
				default: fieldDefaults !== undefined ? fieldDefaults : def.default,
				label: def.label,
				description: def.description,
				control: def.control,
				element: appliesToElement,
				themeable,
			};

			// One control edits weight and style together
			if ( def.control === 'FontAppearanceControl' ) {
				entry.controlId = `${ baseName }Appearance`;
			}

			if ( def.on ) {
				entry.on = def.on;
				entry.off = def.off;
			}

			if ( fieldKey.startsWith( 'decoration' ) && fields.includes( 'textDecoration' ) ) {
				entry.showWhen = { [ buildKebabName( baseName, 'TextDecoration' ) ]: DECORATIONS };
			}

			if ( macro.simple?.includes( fieldKey ) ) {
				entry.simple = true;
			}

			if ( def.controlState ) {
				entry.controlState = true;
			}

			if ( def.cssVarSuffix ) {
				const stateToken = state === 'base' ? '' : `-${ state }`;
				entry.cssVar = `${ cssVarBase }-${ def.cssVarSuffix }${ stateToken }`;
			}

			if ( def.cssProperty ) {
				entry.cssProperty = def.cssProperty;
			}

			if ( def.options ) {
				entry.options = def.options;
			}

			if ( def.min !== undefined ) {
				entry.min = def.min;
			}

			if ( def.max !== undefined ) {
				entry.max = def.max;
			}

			if ( def.step !== undefined ) {
				entry.step = def.step;
			}

			if ( def.outputsCSS === false ) {
				entry.outputsCSS = false;
			}

			if ( def.responsive && ! macro.disableResponsive ) {
				entry.responsive = true;
			}

			if ( state !== 'base' ) {
				if ( def.supportsState === false ) {
					return;
				}
				entry.state = state;
			}

			expanded[ attrName ] = entry;
		} );
	} );

	return expanded;
}

module.exports = {
	expandTypographyPanelMacro,
};
