/**
 * Prints the text of the release on GitHub.
 *
 * Usage: node tools/release-notes.mjs VERSION
 * It is docs/releases/VERSION.md. Without that page: what "Changelog" in readme.txt says about the
 * version, and how to install it.
 */

import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const { REPO } = createRequire( import.meta.url )( './layout' );
const version = process.argv[ 2 ];
if ( ! /^\d+\.\d+\.\d+$/.test( version ) ) {
	console.error( '✗ Release notes: the version must be like 1.2.3' );
	process.exit( 1 );
}

const page = path.join( REPO, 'docs/releases', `${ version }.md` );
if ( fs.existsSync( page ) ) {
	process.stdout.write( fs.readFileSync( page ) );
} else {
	const [ , changelog = '' ] = fs.readFileSync( path.join( REPO, 'readme.txt' ), 'utf8' ).split( /^== Changelog ==$/m );
	const [ , text = '' ] = changelog.split( /^== /m )[ 0 ].split( `= ${ version } =\n` );
	const changes = text.split( /^= /m )[ 0 ].trim();
	console.log( `${ changes ? `## What changed\n\n${ changes }\n\n` : '' }## Install

Sites that already have Dobra Blocks: download the zip and send it as below. WordPress asks before it replaces the earlier version, and your pages and themes stay as they are.

1. Under **Assets**, download \`dobra-blocks-${ version }.zip\`. Do not unzip it. The "Source code" files are not the plugin.
2. In WordPress, choose **Plugins > Add Plugin > Upload Plugin**.
3. Choose the file, click **Install Now** and then **Activate Plugin**.` );
}
