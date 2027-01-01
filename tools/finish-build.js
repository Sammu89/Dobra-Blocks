/**
 * What webpack leaves to do
 *
 * - Write the Lucide icons as a file of their own, downloaded only when needed.
 * - Delete the empty scripts webpack writes next to each stylesheet.
 * - Keep the source maps of the dashboard scripts out of the plugin, in source-maps/.
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const { generateLucideIconsJs } = require( './generators/lucide-icons-js' );

const BUILD = path.resolve( __dirname, '..', 'build' );

generateLucideIconsJs( path.join( BUILD, 'editor', 'lucide-icons.js' ) );

[ 'accordion', 'tabs', 'toc' ].forEach( ( block ) =>
	[ block, 'index' ].forEach( ( name ) =>
		[ '.js', '.asset.php' ].forEach( ( extension ) =>
			fs.rmSync( path.join( BUILD, 'blocks', block, name + extension ), { force: true } )
		)
	)
);

// Every script without anything of its own: the ones of the stylesheets of the native edition
[ 'accordion', 'tabs', 'accordion-editor', 'tabs-editor' ].forEach( ( name ) =>
	[ '.js', '.asset.php' ].forEach( ( extension ) =>
		fs.rmSync( path.join( BUILD, 'native', name + extension ), { force: true } )
	)
);

const MAPS = path.resolve( __dirname, '..', 'source-maps' );
fs.rmSync( MAPS, { recursive: true, force: true } );
fs.readdirSync( BUILD, { recursive: true } )
	.filter( ( file ) => file.endsWith( '.map' ) )
	.forEach( ( file ) => {
		if ( /^(editor|themes)[\\/]index\.js\.map$/.test( file ) ) {
			fs.mkdirSync( path.dirname( path.join( MAPS, file ) ), { recursive: true } );
			fs.copyFileSync( path.join( BUILD, file ), path.join( MAPS, file ) );
		}
		fs.rmSync( path.join( BUILD, file ) );
	} );
