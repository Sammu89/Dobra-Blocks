const { buildKebabName } = require( '../naming-utils' );

const POSITIONING_PROFILES = {
	accordion: [ 'left', 'right', 'box-left', 'box-right' ],
	toc: [ 'left', 'right', 'box-left', 'box-right' ],
	tabs: [ 'left', 'right' ],
};

const POSITION_LABELS = {
	left: 'Left',
	right: 'Right',
	'box-left': 'Far left',
	'box-right': 'Far right',
};

/**
 * Build kebab-case attribute name (delegates to naming-utils)
 * @param baseName
 * @param field
 * @param state
 */
function buildAttrName( baseName, field, state ) {
	return buildKebabName( baseName, field, state );
}

/**
 * Expand icon-panel macro into individual attributes.
 *
 * Naming: baseName + Field + State (state suffix only for non-base states).
 *
 * @param {string} macroName - The macro attribute name (e.g., 'titleIcon').
 * @param {Object} macro     - The macro definition from schema.
 * @param {string} blockType - The block type (accordion, tabs, toc).
 * @return {Object} Expanded attributes object.
 */
function expandIconPanelMacro( macroName, macro, blockType ) {
	const expanded = {};

	// Always 'icon' for icon-panel type.
	const baseName = macroName || 'icon';

	// Derive label from attribute name: "titleIcon" -> "Title Icon"
	const label =
		macro.label ||
		macroName
			.replace( /([A-Z])/g, ' $1' )
			.trim()
			.replace( /^./, ( str ) => str.toUpperCase() );

	// Auto-generate description
	const description = macro.description || `Icon settings for ${ blockType }`;

	// Infer positioning profile from blockType
	const positioningProfile = macro.positioningProfile || blockType;

	// Get appliesToElement (or use appliesTo for backwards compat)
	const appliesToElement = macro.appliesToElement || macro.appliesTo || 'icon';

	// structureElement is same as appliesToElement
	const structureElement = appliesToElement;

	// Responsive attributes are always the same for icons
	const responsiveAttrs = [ 'size', 'maxSize', 'offsetX', 'offsetY' ];

	// Get other required fields
	const { cssVar } = macro;
	const cssVarPrefix =
		cssVar && cssVar.startsWith( '--' ) ? cssVar : `--${ cssVar || `${ blockType }-icon` }`;
	const defaults = macro.default || {};
	const states = [ 'inactive', 'is-open' ];

	// Get positioning options from profile
	const allowedPositions = POSITIONING_PROFILES[ positioningProfile ] ||
		POSITIONING_PROFILES[ blockType ] || [ 'left', 'right' ];

	// Get state defaults (if open not provided, it means inherit from inactive)
	const inactiveDefaults = defaults.inactive || defaults.base || {};
	const openDefaults = defaults.active !== undefined ? defaults.active : null;

	// ============================================================================
	// 1. SHOW ICON TOGGLE
	// ============================================================================

	const showAttrName = buildAttrName( baseName, 'Show' );
	const useDifferentAttrName = buildAttrName( baseName, 'UseDifferentIcons' );
	const positionAttrName = buildAttrName( baseName, 'Position' );
	const rotationAttrName = buildAttrName( baseName, 'AnimationRotation' );

	const shown = { [ showAttrName ]: [ true ] };
	const simple = macro.simple ? { simple: true } : {};

	expanded[ showAttrName ] = {
		...simple,
		iconKey: 'showIcon',
		type: 'boolean',
		default: true,
		control: 'ToggleControl',
		cssProperty: 'display',
		cssVar: `${ cssVarPrefix }-display`,
		element: structureElement,
		themeable: true,
		responsive: false,
		outputsCSS: true,
		panelId: macroName, // Links to parent icon-panel
		label: 'Show Icon',
		description: 'Display icon in the block',
		// Map boolean to CSS values: true -> 'inline-grid', false -> 'none'
		cssValueMap: {
			true: 'inline-grid',
			false: 'none',
		},
	};

	// ============================================================================
	// 2. USE DIFFERENT ICONS TOGGLE
	// ============================================================================

	expanded[ useDifferentAttrName ] = {
		showWhen: shown,
		iconKey: 'useDifferentIcons',
		type: 'boolean',
		default: false,
		control: 'ToggleControl',
		themeable: true,
		responsive: false,
		outputsCSS: false,
		label: 'Different Icons for Open/Close',
		description: 'Use different icons for open and closed states',
	};

	// ============================================================================
	// 3. ICON POSITION
	// ============================================================================

	expanded[ positionAttrName ] = {
		iconKey: 'iconPosition',
		type: 'string',
		default: defaults.position || 'right',
		control: 'ToggleGroupControl',
		options: allowedPositions.map( ( value ) => ( { value, label: POSITION_LABELS[ value ] } ) ),
		showWhen: shown,
		...simple,
		themeable: true,
		responsive: false,
		outputsCSS: false,
		label: 'Icon Position',
		description: 'Position of the icon relative to title',
	};

	// ============================================================================
	// 4. ICON ROTATION
	// ============================================================================

	expanded[ rotationAttrName ] = {
		showWhen: shown,
		iconKey: 'iconRotation',
		type: 'string',
		default: defaults.animationRotation || defaults.rotation || '180deg',
		control: 'SizeControl',
		cssVar: `${ cssVarPrefix }-animation-rotation`,
		element: structureElement,
		themeable: true,
		responsive: false,
		outputsCSS: true,
		label: 'Animation Rotation',
		description: 'Rotation delta added when the accordion opens',
		min: -180,
		max: 180,
		step: 1,
		unit: 'deg',
	};

	// ============================================================================
	// HELPER: GENERATE STATE-SPECIFIC ATTRIBUTES (inactive/is-open)
	// ============================================================================

	const generateStateAttributes = ( state ) => {
		const isOpen = state === 'is-open';
		// Name the icon controls use for this state, whatever the block
		const iconKey = isOpen ? 'iconActive' : 'iconInactive';
		const stateVarSuffix = isOpen ? '-is-open' : '';
		const stateDefaults = isOpen ? openDefaults : inactiveDefaults;
		const stateLabel = isOpen ? ' (Open)' : '';

		const getDefault = ( key ) => {
			if ( stateDefaults && stateDefaults[ key ] !== undefined ) {
				return stateDefaults[ key ];
			}
			if ( isOpen && inactiveDefaults && inactiveDefaults[ key ] !== undefined ) {
				return null; // null means "use inactive value"
			}
			return undefined;
		};

		const sourceDefault = getDefault( 'source' ) || { 'icon-type': 'char', value: '▾' };
		const normalizedSource = {
			kind: sourceDefault[ 'icon-type' ] || sourceDefault.kind || 'char',
			value: sourceDefault.value || '▾',
		};

		const stateMeta = {
			showWhen: isOpen ? { ...shown, [ useDifferentAttrName ]: [ true ] } : shown,
			...( isOpen && { state: 'is-open' } ),
		};
		// Images have a maximum size and no color; the other icons a font size and a color
		const sourceName = buildAttrName( baseName, 'Source', state );
		const onlyFor = ( ...kinds ) => ( {
			showWhen: { ...stateMeta.showWhen, [ `${ sourceName }.kind` ]: kinds },
		} );

		const buildResponsiveVar = ( baseVar, device ) => {
			if ( device === 'tablet' ) {
				return `var(${ baseVar }-tablet, var(${ baseVar }))`;
			}
			if ( device === 'mobile' ) {
				return `var(${ baseVar }-mobile, var(${ baseVar }-tablet, var(${ baseVar })))`;
			}
			return `var(${ baseVar })`;
		};

		const buildStateResponsiveVar = ( stateVar, baseVar, device ) => {
			const baseChain = buildResponsiveVar( baseVar, device );
			if ( device === 'tablet' ) {
				return `var(${ stateVar }-tablet, var(${ stateVar }, ${ baseChain }))`;
			}
			if ( device === 'mobile' ) {
				return `var(${ stateVar }-mobile, var(${ stateVar }-tablet, var(${ stateVar }, ${ baseChain })))`;
			}
			return `var(${ stateVar }, ${ baseChain })`;
		};

		const baseInitialVar = `${ cssVarPrefix }-initial-rotation`;
		const openInitialVar = `${ cssVarPrefix }-initial-rotation-is-open`;
		const animationVar = `${ cssVarPrefix }-animation-rotation`;
		const initialRotationValue = isOpen
			? `var(${ openInitialVar }, var(${ baseInitialVar }))`
			: `var(${ baseInitialVar })`;
		const baseOffsetXVar = `${ cssVarPrefix }-offset-x`;
		const baseOffsetYVar = `${ cssVarPrefix }-offset-y`;
		const openOffsetXVar = `${ cssVarPrefix }-offset-x-is-open`;
		const openOffsetYVar = `${ cssVarPrefix }-offset-y-is-open`;

		// Transform logic:
		// - Closed: translate(base offsets) + rotate(initial)
		// - Open: translate(open offsets if set, else base) + rotate((open-initial or initial) + animation delta)
		const buildTransformValue = ( device ) => {
			const offsetX = isOpen
				? buildStateResponsiveVar( openOffsetXVar, baseOffsetXVar, device )
				: buildResponsiveVar( baseOffsetXVar, device );
			const offsetY = isOpen
				? buildStateResponsiveVar( openOffsetYVar, baseOffsetYVar, device )
				: buildResponsiveVar( baseOffsetYVar, device );
			const rotation = isOpen
				? `calc(${ initialRotationValue } + var(${ animationVar }))`
				: initialRotationValue;
			return `translate(${ offsetX }, ${ offsetY }) rotate(${ rotation })`;
		};
		const transformValueByDevice = {
			desktop: buildTransformValue( 'desktop' ),
			tablet: buildTransformValue( 'tablet' ),
			mobile: buildTransformValue( 'mobile' ),
		};

		return {
			[ buildAttrName( baseName, 'Source', state ) ]: {
				iconKey: `${ iconKey }Source`,
				type: 'object',
				default: normalizedSource,
				control: 'IconPicker',
				themeable: true,
				responsive: false,
				outputsCSS: false,
				label: `Icon${ stateLabel }`,
				description: `Icon when ${ state === 'inactive' ? 'closed' : 'open' }`,
				...stateMeta,
				...( ! isOpen && simple ),
			},

			[ buildAttrName( baseName, 'Color', state ) ]: {
				iconKey: `${ iconKey }Color`,
				type: 'string',
				default: getDefault( 'color' ) || '#333333',
				control: 'ColorControl',
				cssProperty: 'color',
				cssVar: `${ cssVarPrefix }-color${ stateVarSuffix }`,
				element: structureElement,
				themeable: true,
				responsive: false,
				outputsCSS: true,
				label: `Color${ stateLabel }`,
				description: 'Icon color (for character/library icons)',
				...stateMeta,
				...onlyFor( 'char', 'library' ),
				...( ! isOpen && simple ),
			},

			[ buildAttrName( baseName, 'InitialRotation', state ) ]: {
				iconKey: `${ iconKey }Rotation`,
				type: 'string',
				default: getDefault( 'initialRotation' ) || getDefault( 'rotation' ) || '0deg',
				control: 'AngleControl',
				cssVar: `${ cssVarPrefix }-initial-rotation${ stateVarSuffix }`,
				element: structureElement,
				themeable: true,
				responsive: false,
				outputsCSS: true,
				label: `Initial Rotation${ stateLabel }`,
				description: `Rotation applied before animation for the ${ state } icon`,
				min: -180,
				max: 180,
				step: 1,
				unit: 'deg',
				...stateMeta,
			},

			[ buildAttrName( baseName, 'Transform', state ) ]: {
				type: 'string',
				cssProperty: 'transform',
				cssValueByDevice: transformValueByDevice,
				element: structureElement,
				themeable: true,
				responsive: true,
				outputsCSS: true,
				...( isOpen && { state: 'is-open' } ),
			},

			[ buildAttrName( baseName, 'Size', state ) ]: {
				iconKey: `${ iconKey }Size`,
				type: 'string',
				default: getDefault( 'size' ) || '16px',
				control: 'SizeControl',
				cssProperty: 'font-size',
				cssVar: `${ cssVarPrefix }-size${ stateVarSuffix }`,
				element: structureElement,
				themeable: true,
				responsive: responsiveAttrs.includes( 'size' ),
				outputsCSS: true,
				label: `Size${ stateLabel }`,
				description: 'Icon size (for character/library icons)',
				min: 8,
				max: 64,
				step: 1,
				unit: 'px',
				...stateMeta,
				...onlyFor( 'char', 'library' ),
			},

			[ buildAttrName( baseName, 'MaxSize', state ) ]: {
				iconKey: `${ iconKey }MaxSize`,
				type: 'string',
				default: getDefault( 'maxSize' ) || '24px',
				control: 'SizeControl',
				cssProperty: 'max-width',
				cssVar: `${ cssVarPrefix }-max-size${ stateVarSuffix }`,
				element: structureElement,
				themeable: true,
				responsive: responsiveAttrs.includes( 'maxSize' ),
				outputsCSS: true,
				label: `Image Size${ stateLabel }`,
				description: 'Maximum icon size (for image icons)',
				min: 8,
				max: 128,
				step: 1,
				unit: 'px',
				...stateMeta,
				...onlyFor( 'image' ),
			},

			[ buildAttrName( baseName, 'OffsetX', state ) ]: {
				iconKey: `${ iconKey }OffsetX`,
				type: 'string',
				default: getDefault( 'offsetX' ) || '0px',
				control: 'SizeControl',
				cssVar: `${ cssVarPrefix }-offset-x${ stateVarSuffix }`,
				element: structureElement,
				themeable: true,
				responsive: responsiveAttrs.includes( 'offsetX' ),
				outputsCSS: true,
				label: `Offset X${ stateLabel }`,
				description: 'Horizontal translate offset of icon',
				min: -100,
				max: 100,
				step: 1,
				unit: 'px',
				...stateMeta,
			},

			[ buildAttrName( baseName, 'OffsetY', state ) ]: {
				iconKey: `${ iconKey }OffsetY`,
				type: 'string',
				default: getDefault( 'offsetY' ) || '0px',
				control: 'SizeControl',
				cssVar: `${ cssVarPrefix }-offset-y${ stateVarSuffix }`,
				element: structureElement,
				themeable: true,
				responsive: responsiveAttrs.includes( 'offsetY' ),
				outputsCSS: true,
				label: `Offset Y${ stateLabel }`,
				description: 'Vertical translate offset of icon',
				min: -100,
				max: 100,
				step: 1,
				unit: 'px',
				...stateMeta,
			},
		};
	};

	states.forEach( ( state ) => {
		Object.assign( expanded, generateStateAttributes( state ) );
	} );

	return expanded;
}

module.exports = {
	expandIconPanelMacro,
};
