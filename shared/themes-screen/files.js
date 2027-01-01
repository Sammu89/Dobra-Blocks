/**
 * Theme files: one theme each, for one block type
 *
 * The server checks everything in a file before saving it (server/storage/theme-import.php).
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';

const MAX_SIZE = 200 * 1024;

/**
 * Download a theme
 *
 * @param {string} blockType Block type
 * @param {Object} theme     Theme
 */
export function downloadTheme( blockType, { name, values } ) {
	const content = { plugin: 'dobra-blocks', format: 1, blockType, name, values };
	const url = URL.createObjectURL(
		new Blob( [ JSON.stringify( content, null, '\t' ) ], { type: 'application/json' } )
	);
	const link = document.createElement( 'a' );
	link.href = url;
	link.download = `dobra-${ blockType }-${ name.replace( /\s+/g, '-' ) }.json`;
	document.body.append( link );
	link.click();
	link.remove();
	// The browser needs the address until the download starts
	setTimeout( () => URL.revokeObjectURL( url ), 10000 );
}

/**
 * Read a file the person chose
 *
 * @param {File} file File
 * @return {Promise<Object>} Content
 */
export async function readThemeFile( file ) {
	try {
		if ( file.size <= MAX_SIZE ) {
			return JSON.parse( await file.text() );
		}
	} catch {
		// Same answer as for a file that is too big
	}
	throw new Error( __( 'This file is not a Dobra Blocks theme.', 'dobra-blocks' ) );
}
