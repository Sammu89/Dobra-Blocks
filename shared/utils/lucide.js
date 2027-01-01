/**
 * Lucide icons, downloaded only when a block or the icon picker needs them
 *
 * The file is about as heavy as the rest of the editor script, and most sites never use it.
 * PHP loads it with the editor when the post or a theme has a Lucide icon (server/init.php).
 *
 * @package
 * @since 1.0.0
 */

import { createElement } from '@wordpress/element';

const getUrl = () => window.dobraBlocksSettings?.lucideUrl;

let request;

/**
 * Download the icons without blocking the editor
 *
 * @return {Promise<Object>} Icons and aliases
 */
export function loadLucide() {
	if ( window.dobraBlocksLucide ) {
		return Promise.resolve( window.dobraBlocksLucide );
	}
	request =
		request ||
		new Promise( ( resolve, reject ) => {
			const script = document.createElement( 'script' );
			script.src = getUrl();
			script.onload = () => resolve( window.dobraBlocksLucide );
			script.onerror = () => {
				request = undefined;
				reject();
			};
			document.head.append( script );
		} );
	return request;
}

/**
 * Icons, right now
 *
 * save() cannot wait: without the icon, WordPress would report the block as invalid. This only
 * downloads when an icon arrives by a way PHP could not foresee, such as pasted content.
 *
 * @return {Object} Icons and aliases
 */
function getLucide() {
	if ( ! window.dobraBlocksLucide ) {
		const xhr = new window.XMLHttpRequest();
		xhr.open( 'GET', getUrl(), false );
		xhr.send();
		window.dobraBlocksLucide = JSON.parse(
			xhr.responseText.slice( xhr.responseText.indexOf( '=' ) + 1, -1 )
		);
	}
	return window.dobraBlocksLucide;
}

/**
 * Draw an icon exactly as saved posts have it
 *
 * @param {Object} props
 * @param {string} props.name Icon name, such as ChevronDown
 * @param {string} props.size Width and height
 * @return {Element|null} SVG
 */
export function LucideIcon( { name, size = '1em' } ) {
	const { icons, aliases } = getLucide();
	const icon = icons[ aliases[ name ] ?? name ];
	if ( ! icon ) {
		return null;
	}
	const [ classes, ...shapes ] = icon;
	return createElement(
		'svg',
		{
			xmlns: 'http://www.w3.org/2000/svg',
			width: size,
			height: size,
			viewBox: '0 0 24 24',
			fill: 'none',
			stroke: 'currentColor',
			strokeWidth: 2,
			strokeLinecap: 'round',
			strokeLinejoin: 'round',
			className: `lucide ${ classes }`,
			'aria-hidden': 'true',
		},
		...shapes.map( ( shape ) =>
			typeof shape === 'string'
				? createElement( 'path', { d: shape } )
				: createElement( shape[ 0 ], shape[ 1 ] )
		)
	);
}
