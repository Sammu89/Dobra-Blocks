/**
 * Writes the version of package.json in the two places of dobra-blocks.php.
 *
 * Runs by itself, followed by the build, with: npm version 1.2.3 --no-git-tag-version
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const { SOURCE } = require( './layout' );
const { version } = require( '../package.json' );

const file = path.join( SOURCE, 'dobra-blocks.php' );
const before = fs.readFileSync( file, 'utf8' );
fs.writeFileSync(
	file,
	before
		.replace( /^( \* Version:\s*)\S+/m, `$1${ version }` )
		.replace( /('DOBRA_BLOCKS_VERSION', ')[^']+/, `$1${ version }` )
);
console.log( `✅ Version ${ version }` );
