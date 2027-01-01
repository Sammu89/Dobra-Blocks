/**
 * Runs Plugin Check, the tool of WordPress.org, on the zip to install.
 *
 * Usage: node tools/plugin-check.mjs [ZIP] [options of "wp plugin check"]
 * Without a zip: the one npm run build makes for the version in package.json (folder in layout.js).
 *
 * Needs Docker running. The WordPress it uses is the same one the GitHub action of Plugin Check
 * starts, so both find the same. It stays in node_modules/.cache for the next time.
 * Ends with an error when Plugin Check finds errors. Warnings are only listed.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire( import.meta.url );
const AdmZip = require( 'adm-zip' );
const { ZIP } = require( './layout' );
const { name: SLUG, version } = require( '../package.json' );

const WP_ENV = '@wordpress/env@12.4.1';
const HOME = fileURLToPath( new URL( '../node_modules/.cache/plugin-check', import.meta.url ) );
const args = process.argv.slice( 2 );
const zip = path.resolve( args[ 0 ]?.endsWith( '.zip' ) ? args.shift() : path.join( ZIP, `${ SLUG }-${ version }.zip` ) );

function stop( message ) {
	console.error( `✗ Plugin Check: ${ message }` );
	process.exit( 1 );
}

// Everything it prints goes to the terminal, except what "capture" asks for
function wpEnv( params, capture = false ) {
	const { status, stdout } = spawnSync( 'npx', [ '--yes', WP_ENV, ...params ], {
		cwd: HOME,
		encoding: 'utf8',
		maxBuffer: 1e9,
		stdio: [ 'ignore', capture ? 'pipe' : 'inherit', 'inherit' ],
	} );
	return { ok: status === 0, output: stdout ?? '' };
}
const wp = ( params, capture ) => wpEnv( [ 'run', 'cli', '--', 'wp', ...params ], capture );

if ( ! fs.existsSync( zip ) ) {
	stop( `${ zip } does not exist. Run npm run build` );
}
if ( spawnSync( 'docker', [ 'info' ], { stdio: 'ignore' } ).status !== 0 ) {
	stop( 'Docker is not running' );
}

// The folder stays and only its contents change, or Docker would lose it
const plugin = path.join( HOME, SLUG );
fs.mkdirSync( plugin, { recursive: true } );
fs.readdirSync( plugin ).forEach( ( file ) => fs.rmSync( path.join( plugin, file ), { recursive: true } ) );
new AdmZip( zip ).extractAllTo( HOME, true );
fs.writeFileSync(
	path.join( HOME, '.wp-env.json' ),
	JSON.stringify( { core: null, port: 8880, testsEnvironment: false, mappings: { [ `wp-content/plugins/${ SLUG }` ]: `./${ SLUG }` } } )
);

let output;
const ready =
	wpEnv( [ 'start' ] ).ok && wp( [ 'plugin', 'install', 'plugin-check', '--activate', '--force' ] ).ok && wp( [ 'plugin', 'activate', SLUG ] ).ok;
if ( ready ) {
	( { output } = wp(
		[ 'plugin', 'check', SLUG, '--format=json', '--require=./wp-content/plugins/plugin-check/cli.php', ...args ],
		true
	) );
}
wpEnv( [ 'stop' ] );
if ( ! ready ) {
	stop( 'WordPress did not start with the two plugins active' );
}

// "FILE: name", then a line with its results. Without results there is a line that says so
const lines = output.split( '\n' );
const found = lines.flatMap( ( line, index ) =>
	line.startsWith( 'FILE: ' ) ? JSON.parse( lines[ index + 1 ] ).map( ( result ) => ( { file: line.slice( 6 ).trim(), ...result } ) ) : []
);
if ( ! found.length && ! /No errors found/i.test( output ) ) {
	stop( `it did not finish.\n${ output }` );
}
found.forEach( ( { file, line, column, type, code, message } ) => console.log( `${ type } ${ file }:${ line }:${ column } ${ code }\n    ${ message }` ) );
const errors = found.filter( ( { type } ) => type === 'ERROR' ).length;
console.log( `${ errors ? '✗' : '✅' } Plugin Check, ${ path.basename( zip ) }: ${ errors } errors, ${ found.length - errors } warnings` );
process.exit( errors ? 1 : 0 );
