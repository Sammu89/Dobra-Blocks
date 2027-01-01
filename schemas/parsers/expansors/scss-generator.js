const { buildCssVarName } = require( '../naming-utils' );
const { getNumberUnit, toCssValue } = require( '../../../tools/generators/css-value' );

const STATE_ORDER = {
	base: 0,
	// Links follow the visited, hover, active order; otherwise visited links never react
	visited: 1,
	'is-open': 1,
	hover: 2,
	focus: 3,
	active: 4,
	'focus-visible': 5,
	'focus-within': 6,
	link: 8,
	target: 9,
};

const PSEUDO_STATES = new Set( [
	'hover',
	'focus',
	'active',
	'focus-visible',
	'focus-within',
	'visited',
	'link',
	'target',
] );

function buildSelector( baseSelector, state, device, blockType ) {
	let selector = baseSelector;

	if ( state && state !== 'base' && state !== 'inactive' ) {
		if ( state === 'is-open' ) {
			const itemSelector = `.dobra-${ blockType }`;
			selector = `${ itemSelector }.is-open ${ baseSelector }`;
		} else if ( PSEUDO_STATES.has( state ) ) {
			// "active" is also a class: the open tab, the TOC entry being read
			selector =
				state === 'active'
					? `${ baseSelector }:is(:active, .active)`
					: `${ baseSelector }:${ state }`;
		}
	}

	if ( device !== 'desktop' ) {
		// The device attribute sits on the block root itself
		const deviceAttr = `[data-dobra-device="${ device }"]`;
		selector = selector.startsWith( `.dobra-${ blockType }` )
			? selector.replace( `.dobra-${ blockType }`, `.dobra-${ blockType }${ deviceAttr }` )
			: `${ deviceAttr } ${ selector }`;
	}

	return selector;
}

function shouldEmitCSS( attr ) {
	if ( ! attr ) {
		return false;
	}
	if ( attr.type === 'composite' ) {
		return false;
	}
	if ( attr.outputsCSS === false ) {
		return false;
	}
	// Icons are styled for all blocks in styles/shared/icon.scss
	if ( [].concat( attr.element ).includes( 'icon' ) ) {
		return false;
	}
	return Boolean( attr.cssProperty && attr.element );
}

const formatShadow = ( { inset, x, y, blur, spread, color } ) =>
	[ inset && 'inset', ...[ x, y, blur, spread ].map( ( length ) => toCssValue( length, 'px' ) ), color ]
		.filter( Boolean )
		.join( ' ' );

function normalizeDefaultValue( attr ) {
	if ( ! attr || attr.default === undefined || attr.default === null ) {
		return null;
	}

	if ( attr.follows ) {
		return attr.follows.css;
	}
	if (
		attr.cssValueMap &&
		Object.prototype.hasOwnProperty.call( attr.cssValueMap, attr.default )
	) {
		return attr.cssValueMap[ attr.default ];
	}

	if ( Array.isArray( attr.default ) ) {
		return attr.default.map( formatShadow ).join( ', ' ) || 'none';
	}

	// Same formatter as the editor and the page, so units are never missing here
	return toCssValue( attr.default, getNumberUnit( attr ) );
}

function buildVarChain( attr, device, blockType ) {
	const state = attr.state || 'base';
	let baseVar =
		attr.cssVar || buildCssVarName( blockType, attr.element, attr.cssProperty, state );

	// Ensure CSS variable has -- prefix
	if ( ! baseVar.startsWith( '--' ) ) {
		baseVar = `--${ baseVar }`;
	}

	const variants = Array.isArray( attr.cssVarVariants )
		? attr.cssVarVariants
		: [ baseVar, `${ baseVar }-tablet`, `${ baseVar }-mobile` ];

	if ( device === 'desktop' ) {
		return `var(${ baseVar })`;
	}

	const tabletVar = variants[ 1 ] || `${ baseVar }-tablet`;
	const mobileVar = variants[ 2 ] || `${ baseVar }-mobile`;

	if ( device === 'tablet' ) {
		return `var(${ tabletVar }, var(${ baseVar }))`;
	}

	return `var(${ mobileVar }, var(${ tabletVar }, var(${ baseVar })))`;
}

/**
 * TOC links are styled per heading level ("h2-color-text", "h2FontSize"), so each level
 * needs its own selector. Per-level colors only count when unified colors are off.
 *
 * @param {string} attrName  Attribute name
 * @param {Object} attr      Attribute definition
 * @param {string} elementId Element the attribute styles
 * @param {string} selector  Selector of that element
 * @param {string} blockType Block type
 */
function getLevelSelector( attrName, attr, elementId, selector, blockType ) {
	const level = /^h([1-6])/.exec( attrName )?.[ 1 ];
	if ( blockType !== 'toc' || selector !== '.toc-link' ) {
		return selector;
	}
	if ( ! level ) {
		return `.toc-link-colors-unified ${ selector }`;
	}
	// Typography goes on the list item, so the number in front of the link gets it too
	return attr.cssProperty === 'color'
		? `.toc-link-colors-per-level .toc-h${ level } > ${ selector }`
		: `.toc-h${ level }`;
}

function groupAttributes( attributes, elements, blockType ) {
	const groups = {};

	Object.entries( attributes || {} ).forEach( ( [ attrName, attr ] ) => {
		if ( ! shouldEmitCSS( attr ) ) {
			return;
		}

		const elementIds = Array.isArray( attr.element ) ? attr.element : [ attr.element ];
		const state = attr.state || 'base';
		const devices = attr.responsive ? [ 'desktop', 'tablet', 'mobile' ] : [ 'desktop' ];

		elementIds.forEach( ( elementId ) => {
			const element = elements[ elementId ];
			if ( ! element || ! element.selector ) {
				return;
			}

			devices.forEach( ( device ) => {
				const selector = getLevelSelector(
					attrName,
					attr,
					elementId,
					element.selector,
					blockType
				);
				const key = `${ elementId }:${ selector }:${ state }:${ device }`;
				if ( ! groups[ key ] ) {
					groups[ key ] = {
						element: elementId,
						selector,
						state,
						device,
						attributes: [],
					};
				}

				groups[ key ].attributes.push( {
					name: attrName,
					cssProperty: attr.cssProperty,
					cssVar: attr.cssVar,
					device,
					...attr,
				} );
			} );
		} );
	} );

	return groups;
}

function generateRootVariables( attributes, blockType ) {
	const lines = [];
	const devices = [];
	const seen = new Set();
	const entries = Object.entries( attributes || {} )
		.filter(
			( [ , attr ] ) =>
				attr && attr.cssVar && attr.type !== 'composite' && attr.outputsCSS !== false
		)
		.sort( ( a, b ) => {
			const aVar = a[ 1 ].cssVar || '';
			const bVar = b[ 1 ].cssVar || '';
			return aVar.localeCompare( bVar );
		} );

	entries.forEach( ( [ , attr ] ) => {
		const value = normalizeDefaultValue( attr );
		if ( value === null ) {
			return;
		}
		if ( seen.has( attr.cssVar ) ) {
			return;
		}
		seen.add( attr.cssVar );
		// Ensure CSS variable has -- prefix
		const cssVarName = attr.cssVar.startsWith( '--' ) ? attr.cssVar : `--${ attr.cssVar }`;
		lines.push( `  ${ cssVarName }: ${ value };` );
		if ( attr.responsive ) {
			devices.push( `  ${ cssVarName }-tablet: initial;`, `  ${ cssVarName }-mobile: initial;` );
		}
	} );

	if ( lines.length === 0 ) {
		return '';
	}

	// Also on every block: CSS variables are inherited, so without this a block placed inside
	// another one would take its theme and customizations. :where() keeps the weight at zero,
	// below the block's own theme and customizations.
	return (
		`:root,\n:where(.dobra-${ blockType }) {\n${ lines.join( '\n' ) }\n}\n\n` +
		( devices.length > 0
			? `:where(.dobra-${ blockType }) {\n${ devices.join( '\n' ) }\n}\n\n`
			: '' )
	);
}

function generateSelectorBlock( group, blockType ) {
	const { selector, state, device, attributes } = group;
	const fullSelector = buildSelector( selector, state, device, blockType );

	const propertyMap = {};
	attributes.forEach( ( attr ) => {
		const value =
			( attr.cssValueByDevice && attr.cssValueByDevice[ device ] ) ||
			( typeof attr.cssValue === 'string' && attr.cssValue.length > 0
				? attr.cssValue
				: buildVarChain( attr, device, blockType ) );
		propertyMap[ attr.cssProperty ] = `  ${ attr.cssProperty }: ${ value };`;
	} );

	const rules = Object.values( propertyMap ).join( '\n' );
	return `${ fullSelector } {\n${ rules }\n}`;
}

function generateUniversalSCSS( comprehensiveSchema ) {
	const { blockType, attributes, structure } = comprehensiveSchema;
	const elements = structure?.elements || {};

	let scss = '';
	scss += `/**\n`;
	scss += ` * AUTO-GENERATED - DO NOT EDIT\n`;
	scss += ` * Source: comprehensive schema for ${ blockType }\n`;
	scss += ` */\n\n`;

	scss += generateRootVariables( attributes, blockType );

	const groups = groupAttributes( attributes, elements, blockType );
	const sortedGroups = Object.entries( groups ).sort( ( a, b ) => {
		const groupA = a[ 1 ];
		const groupB = b[ 1 ];

		const deviceOrder = { desktop: 0, tablet: 1, mobile: 2 };
		const deviceDiff = deviceOrder[ groupA.device ] - deviceOrder[ groupB.device ];
		if ( deviceDiff !== 0 ) {
			return deviceDiff;
		}

		const stateDiff =
			( STATE_ORDER[ groupA.state ] ?? 99 ) - ( STATE_ORDER[ groupB.state ] ?? 99 );
		if ( stateDiff !== 0 ) {
			return stateDiff;
		}

		return groupA.element.localeCompare( groupB.element );
	} );

	let currentDevice = null;
	let currentState = null;

	sortedGroups.forEach( ( [ , group ] ) => {
		if ( group.device !== currentDevice ) {
			currentDevice = group.device;
			scss += `\n/* ========================================\n`;
			scss += `   ${ currentDevice.toUpperCase() }\n`;
			scss += `   ======================================== */\n\n`;
			currentState = null;
		}

		if ( group.state !== currentState ) {
			currentState = group.state;
			if ( currentState !== 'base' ) {
				scss += `/* ${ currentState } state */\n`;
			}
		}

		scss += generateSelectorBlock( group, blockType );
		scss += '\n\n';
	} );

	return scss;
}

function generateAndWriteSCSS( comprehensiveSchema, outputPath ) {
	const fs = require( 'fs' );
	const scss = generateUniversalSCSS( comprehensiveSchema );

	fs.writeFileSync( outputPath, scss, 'utf8' );
	return scss;
}

module.exports = { generateAndWriteSCSS };
