/**
 * Copies what the plugin is made of, after webpack, to the folder of the compiled plugin
 * (see layout.js), and removes the temporary build folder when the source is in a folder of its own.
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const { BUILT } = require( './plugin-files' );
const { SOURCE, REPO, PLUGIN } = require( './layout' );

// Of the blocks, only block.json: the rest is compiled
const isWanted = ( file ) =>
	! path.relative( SOURCE, file ).startsWith( `blocks${ path.sep }` ) ||
	fs.lstatSync( file ).isDirectory() ||
	path.basename( file ) === 'block.json';

function removeEmptyFolders( folder ) {
	fs.readdirSync( folder, { withFileTypes: true } )
		.filter( ( entry ) => entry.isDirectory() )
		.forEach( ( entry ) => removeEmptyFolders( path.join( folder, entry.name ) ) );
	if ( ! fs.readdirSync( folder ).length ) {
		fs.rmdirSync( folder );
	}
}

fs.mkdirSync( PLUGIN, { recursive: true } );
BUILT.forEach( ( item ) => {
	const target = path.join( PLUGIN, item );
	fs.rmSync( target, { recursive: true, force: true } );
	fs.cpSync( path.join( SOURCE, item ), target, { recursive: true, filter: isWanted } );
} );
removeEmptyFolders( path.join( PLUGIN, 'blocks' ) );
if ( REPO !== PLUGIN ) {
	fs.copyFileSync( path.join( REPO, 'readme.txt' ), path.join( PLUGIN, 'readme.txt' ) );
}
if ( REPO !== SOURCE ) {
	fs.rmSync( path.join( SOURCE, 'build' ), { recursive: true, force: true } );
}
console.log( `✅ Plugin: ${ PLUGIN }` );
