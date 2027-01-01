/**
 * Makes the zip to install in WordPress: dobra-blocks-VERSION.zip (folder in layout.js).
 *
 * Runs by itself at the end of npm run build. Alone: npm run zip
 * Other folders: node tools/make-zip.js PLUGIN_FOLDER OUTPUT_FOLDER
 *
 * Stops, without leaving a zip, if a file is missing or the version is not the same everywhere.
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const AdmZip = require( 'adm-zip' );
const { ZIPPED } = require( './plugin-files' );
const { PLUGIN, ZIP } = require( './layout' );

const SLUG = 'dobra-blocks';
const ROOT = path.resolve( process.argv[ 2 ] || PLUGIN );
const OUT = path.resolve( process.argv[ 3 ] || ZIP );

function stop( message ) {
	console.error( `✗ No zip: ${ message }` );
	process.exit( 1 );
}

const missing = ZIPPED.filter( ( item ) => ! fs.existsSync( path.join( ROOT, item ) ) );
if ( missing.length ) {
	stop( `missing ${ missing.join( ', ' ) }. Run npm run build` );
}

const read = ( file ) => fs.readFileSync( path.join( ROOT, file ), 'utf8' );
const find = ( file, pattern ) => ( read( file ).match( pattern ) || [] )[ 1 ];
const versions = {
	'dobra-blocks.php, Version': find( 'dobra-blocks.php', /^ \* Version:\s*(\S+)/m ),
	'dobra-blocks.php, DOBRA_BLOCKS_VERSION': find(
		'dobra-blocks.php',
		/'DOBRA_BLOCKS_VERSION', '([^']+)'/
	),
	'readme.txt, Stable tag': find( 'readme.txt', /^Stable tag:\s*(\S+)/m ),
	'package.json, version': require( '../package.json' ).version,
};
const [ version ] = Object.values( versions );
if ( ! version || Object.values( versions ).some( ( other ) => other !== version ) ) {
	stop(
		'the version must be the same everywhere.\n' +
			Object.entries( versions )
				.map( ( [ where, value ] ) => `  ${ where }: ${ value }` )
				.join( '\n' )
	);
}

const zip = new AdmZip();
let count = 0;
function add( item ) {
	const full = path.join( ROOT, item );
	if ( fs.statSync( full ).isDirectory() ) {
		fs.readdirSync( full )
			.filter( ( name ) => ! [ '.DS_Store', 'Thumbs.db' ].includes( name ) )
			.sort()
			.forEach( ( name ) => add( `${ item }/${ name }` ) );
		return;
	}
	zip.addFile( `${ SLUG }/${ item }`, fs.readFileSync( full ), '', 0o644 );
	count++;
}
ZIPPED.forEach( add );

const file = path.join( OUT, `${ SLUG }-${ version }.zip` );
fs.mkdirSync( OUT, { recursive: true } );
zip.writeZip( file );
console.log( `✅ Zip to install: ${ file } (${ count } files, ${ Math.round( fs.statSync( file ).size / 1024 ) } KB)` );
