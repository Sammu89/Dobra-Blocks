/**
 * Where the build writes, from "config" in package.json.
 *
 * REPO: README.md, readme.txt and docs/. PLUGIN: the compiled plugin. ZIP: the zip to install.
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const path = require( 'path' );
const { config } = require( '../package.json' );

const SOURCE = path.resolve( __dirname, '..' );

module.exports = {
	SOURCE,
	REPO: path.resolve( SOURCE, config.repo ),
	PLUGIN: path.resolve( SOURCE, config.plugin ),
	ZIP: path.resolve( SOURCE, config.zip ),
};
