/**
 * A block with a theme, drawn by the site itself (server/themes-screen.php)
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { useRef, useState } from '@wordpress/element';
import { getEditorSettings } from '../editor/settings';

const MAX_HEIGHT = 280;

/**
 * @param {Object} props
 * @param {string} props.blockType Block type
 * @param {Object} props.theme     Theme
 */
export function Preview( { blockType, theme } ) {
	const frame = useRef();
	const [ height, setHeight ] = useState( 160 );
	const url = new URL( getEditorSettings().previewUrl );
	url.searchParams.set( 'block', blockType );
	url.searchParams.set( 'theme', theme.name );
	// A changed theme is another address, so the picture is drawn again
	url.searchParams.set( 'changed', theme.modified || '' );

	const fit = () => {
		try {
			const block = frame.current.contentDocument.querySelector( '.dobra-blocks-preview' );
			setHeight( Math.min( MAX_HEIGHT, Math.max( 60, block.offsetHeight ) ) );
		} catch {
			// The site is on another domain than its dashboard: keep the height
		}
	};
	return (
		<iframe
			ref={ frame }
			className="dobra-themes__preview"
			/* translators: %s: Theme name */
			title={ sprintf( __( 'Preview of “%s”', 'dobra-blocks' ), theme.label ) }
			src={ url.href }
			style={ { height } }
			loading="lazy"
			tabIndex="-1"
			onLoad={ () => {
				fit();
				// The table of contents fills itself a moment later
				setTimeout( fit, 600 );
			} }
		/>
	);
}
