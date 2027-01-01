/**
 * What the plugin is made of: the only list of what the build copies to its folder
 * and of what goes in the zip.
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const BUILT = [
	'dobra-blocks.php',
	'uninstall.php',
	'LICENSE',
	'languages', // Translations
	'examples', // Example pages
	'images', // Photos of the themes
	'server', // PHP
	'build', // Compiled scripts and styles
	'blocks', // Only the block.json files
];

// readme.txt is written by build-readme.mjs
module.exports = { BUILT, ZIPPED: [ ...BUILT, 'readme.txt' ] };
