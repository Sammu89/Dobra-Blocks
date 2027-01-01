/**
 * Editor Schema Generator
 *
 * What the editor needs to know about the options of a block, and nothing else: the
 * definition WordPress registers and what the sidebar shows. The comprehensive schemas are
 * ten times heavier and only used while building.
 *
 * Input: schemas/generated/{block}.json
 * Output: shared/config/{block}-schema-generated.json
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const { getAttributeDefinitions } = require( './attributes' );
const { getSidebar } = require( './sidebar' );

// Kept only when a control draws the option
const CONTROL_FIELDS = [
	'bringsAlong',
	'label',
	'control',
	'controlId',
	'controlLabel',
	'cssProperty',
	'options',
	'min',
	'max',
	'step',
	'unit',
	'units',
	'responsive',
	'simple',
	'simpleWhen',
	'on',
	'off',
	'borderPart',
	'showWhen',
	'disabledWhen',
	'state',
	'follows',
	'gradient',
	'readable',
	'inherits',
];
// The other controls say it all with their label
const CONTROLS_WITH_HELP = [ 'ToggleControl', 'SelectControl', 'TextControl', 'RangeControl' ];

/**
 * Reduce a comprehensive schema to what the editor uses
 *
 * @param {string} block  Block type
 * @param {Object} schema Comprehensive schema
 * @return {Object} Editor schema
 */
function getEditorSchema( block, schema ) {
	const { groups, places } = getSidebar( schema );
	const attributes = {};
	Object.entries( getAttributeDefinitions( block, schema ) ).forEach( ( [ name, definition ] ) => {
		if ( definition.type === 'composite' ) {
			return;
		}
		const source = schema.attributes[ name ] || {};
		const option = { ...definition };
		if ( source.themeable === true ) {
			option.themeable = true;
		}
		if ( source.iconKey ) {
			option.iconKey = source.iconKey;
		}
		if ( source.control && source.visibleOnSidebar !== false ) {
			CONTROL_FIELDS.forEach( ( field ) => {
				const value = source[ field ];
				if ( value !== undefined && value !== false ) {
					option[ field ] = value;
				}
			} );
			if ( CONTROLS_WITH_HELP.includes( source.control ) && source.description ) {
				option.help = source.description;
			}
			Object.assign( option, places[ name ] );
		}
		attributes[ name ] = option;
	} );

	return {
		blockType: block,
		groups,
		attributes,
	};
}

/**
 * Write the editor schema of every block
 *
 * @param {string[]} blocks    Block types
 * @param {string}   schemaDir Directory of the comprehensive schemas
 * @param {string}   outputDir Directory to write to
 * @return {string[]} Written files
 */
function generateEditorSchemas( blocks, schemaDir, outputDir ) {
	return blocks.map( ( block ) => {
		const schema = JSON.parse( fs.readFileSync( path.join( schemaDir, `${ block }.json` ), 'utf8' ) );
		const target = path.join( outputDir, `${ block }-schema-generated.json` );
		fs.writeFileSync( target, `${ JSON.stringify( getEditorSchema( block, schema ), null, '\t' ) }\n` );
		return target;
	} );
}

module.exports = { generateEditorSchemas, getEditorSchema };
