/**
 * Block Attributes Generator
 *
 * The attributes of a block as WordPress registers them, for the editor
 * (editor-schema.js) and for the server (options.js).
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

// Controls whose value is a size
const SIZE_CONTROLS = [
	'SizeControl',
	'FontSizeControl',
	'RangeControl',
	'BorderControl',
	'SpacingControl',
	'RadiusControl',
	'LineHeightControl',
	'LetterSpacingControl',
	'AngleControl',
];

/**
 * Types WordPress accepts for an attribute
 *
 * WordPress silently drops a saved value of another type when a post is opened, so this
 * covers every form the controls save, in this version and in earlier ones: sizes as text, as
 * a number, or as an object with a value per device; colors and styles per side or as one text.
 *
 * @param {Object} attr - Schema attribute
 * @return {string|string[]} Types
 */
function getType(attr) {
	const type = attr.type || 'string';
	if (type === 'string' && /shadow/.test(attr.cssProperty || '')) {
		return ['array', 'string']; // The text "none", or a list of layers
	}
	if (
		['string', 'number'].includes(type) &&
		(attr.responsive === true || SIZE_CONTROLS.includes(attr.control))
	) {
		return ['string', 'number', 'object'];
	}
	if (type === 'number' && typeof attr.default === 'string') {
		return ['number', 'string'];
	}
	if (type === 'object' && attr.cssProperty) {
		return ['object', 'string', 'number'];
	}
	return type;
}

/**
 * Attribute definitions of a block, as WordPress registers them
 *
 * @param {string} blockType - Block type (accordion, tabs, toc)
 * @param {Object} schema    - Comprehensive schema
 * @return {Object} Definitions by attribute name
 */
function getAttributeDefinitions(blockType, schema) {
	const { attributes } = schema;

	if (!attributes || typeof attributes !== 'object') {
		throw new Error(`Invalid schema: missing attributes object for ${blockType}`);
	}

	// Attributes every block with themes has, unless its schema already defines them
	const definitions = {};
	const structural = !schema.structure ? {} : {
		currentTheme: { type: 'string', default: '' },
		customizations: { type: 'object', default: {} },
		[`${blockType}Id`]: { type: 'string', default: '' },
	};
	Object.entries(structural).forEach(([name, definition]) => {
		if (!attributes[name]) {
			definitions[name] = definition;
		}
	});

	Object.keys(attributes).sort((a, b) => a.localeCompare(b)).forEach((name) => {
		const def = attributes[name];
		const type = getType(def);
		definitions[name] = { type, default: def.default };
	});

	return definitions;
}

module.exports = { getAttributeDefinitions };
