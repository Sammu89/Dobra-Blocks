/**
 * Where in the source is an error of the usage statistics
 *
 * Usage: npm run find:error -- build/editor/index.js 123 [folder with the maps]
 *
 * The maps are the ones of the build that has the error: source-maps/, made by npm run build.
 * Prints the pieces of source that ended up in that line.
 *
 * @package
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const { SourceMapConsumer } = require( 'source-map' );

const [ file = '', line, folder = path.resolve( __dirname, '..', 'source-maps' ) ] = process.argv.slice( 2 );

( async () => {
	const map = path.join( folder, `${ file.replace( /^build\//, '' ) }.map` );
	if ( ! fs.existsSync( map ) || ! Number( line ) ) {
		throw new Error( `Usage: npm run find:error -- build/editor/index.js 123\nMap: ${ map }` );
	}
	const consumer = await new SourceMapConsumer( JSON.parse( fs.readFileSync( map, 'utf8' ) ) );
	const found = new Map();
	consumer.eachMapping( ( { generatedLine, source, originalLine } ) => {
		if ( generatedLine === Number( line ) && source ) {
			found.set( source, [ ...( found.get( source ) || [] ), originalLine ] );
		}
	} );
	found.forEach( ( lines, source ) => {
		const code = ( consumer.sourceContentFor( source, true ) || '' ).split( '\n' );
		console.log( `\n${ source.replace( /^webpack:\/\/[^/]*\//, '' ) }` );
		[ ...new Set( lines ) ]
			.sort( ( a, b ) => a - b )
			.forEach( ( number ) => console.log( `${ String( number ).padStart( 5 ) }  ${ code[ number - 1 ] ?? '' }` ) );
	} );
} )().catch( ( error ) => {
	console.error( error.message );
	process.exit( 1 );
} );
