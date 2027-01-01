/**
 * CSS Variables Generator
 *
 * The CSS variable of each option and how its value is written. shared/utils/css-vars.js
 * reads it to draw a block in the editor and to save it.
 *
 * Input: schemas/generated/{block}.json
 * Output: shared/config/{block}-css-vars-generated.json
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const { getNumberUnit } = require( './css-value' );

/**
 * One row per option, in the order of the schema: saved styles follow it
 *
 * @param {Object} schema Comprehensive schema
 * @return {Object} Rows by option name. Fields that say the usual are left out.
 */
function getCssVars( { attributes, cssVarMap } ) {
	const rows = Object.entries( attributes )
		.filter( ( [ , attr ] ) => attr.outputsCSS !== false && attr.cssVar && cssVarMap[ attr.cssVar ] )
		.map( ( [ name, attr ] ) => {
			const unit = getNumberUnit( attr );
			return [
				name,
				{
					cssVar: attr.cssVar,
					unit: unit === 'px' ? undefined : unit,
					responsive: cssVarMap[ `${ attr.cssVar }-mobile` ] ? true : undefined,
					shadow: attr.cssProperty === 'box-shadow' ? true : undefined,
					valueMap: attr.cssValueMap,
					follows: attr.follows?.css,
					// Not part of themes: each block saves its own value, unless it is the default
					own: attr.themeable === true ? undefined : true,
					default:
						attr.follows || ( attr.themeable !== true && ! attr.alwaysSaved ) ? attr.default : undefined,
				},
			];
		} );
	return Object.fromEntries( rows );
}

/**
 * Write the file of every block
 *
 * @param {string[]} blocks    Block types
 * @param {string}   schemaDir Directory of the comprehensive schemas
 * @param {string}   outputDir Directory to write to
 * @return {string[]} Written files
 */
function generateCssVars( blocks, schemaDir, outputDir ) {
	return blocks.map( ( block ) => {
		const schema = JSON.parse( fs.readFileSync( path.join( schemaDir, `${ block }.json` ), 'utf8' ) );
		const target = path.join( outputDir, `${ block }-css-vars-generated.json` );
		fs.writeFileSync( target, `${ JSON.stringify( getCssVars( schema ), null, '\t' ) }\n` );
		return target;
	} );
}

module.exports = { generateCssVars };
