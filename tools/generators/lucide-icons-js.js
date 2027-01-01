/**
 * Lucide Icons for the Editor
 *
 * All icons in one compact file that the editor downloads only when it needs one
 * (shared/utils/lucide.js). It is JavaScript so PHP can load it before the editor, and JSON
 * after the first "=" so the editor can read it without running it.
 *
 * Input: the lucide-react package
 * Output: build/editor/lucide-icons.js
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const { createElement } = require( 'react' );
const { renderToStaticMarkup } = require( 'react-dom/server' );
const lucide = require( 'lucide-react' );

/**
 * Read the shapes of every icon
 *
 * @return {Object} "icons": class names and shapes by name; "aliases": other names of the same icon
 */
function getLucideIcons() {
	const icons = {};
	const aliases = {};
	const firstName = new Map();
	Object.entries( lucide ).forEach( ( [ name, Icon ] ) => {
		// The bare "Icon" component and helpers draw nothing on their own
		if ( ! /^[A-Z]/.test( name ) || name === 'Icon' || ! Icon?.$$typeof ) {
			return;
		}
		if ( firstName.has( Icon ) ) {
			aliases[ name ] = firstName.get( Icon );
			return;
		}
		firstName.set( Icon, name );
		const svg = renderToStaticMarkup( createElement( Icon, { size: '1em' } ) );
		const [ , classes, body ] = svg.match( / class="lucide ([^"]*)"[^>]*>(.*)<\/svg>$/ );
		const shapes = [ ...body.matchAll( /<(\w+)((?: [\w-]+="[^"]*")*)><\/\1>/g ) ].map(
			( [ , tag, attributes ] ) => {
				const props = Object.fromEntries(
					[ ...attributes.matchAll( / ([\w-]+)="([^"]*)"/g ) ].map( ( m ) => [ m[ 1 ], m[ 2 ] ] )
				);
				// Most shapes are a path, stored as its text
				return tag === 'path' && Object.keys( props ).join() === 'd' ? props.d : [ tag, props ];
			}
		);
		icons[ name ] = [ classes, ...shapes ];
	} );
	return { icons, aliases };
}

/**
 * Write the file
 *
 * @param {string} target Output file
 */
function generateLucideIconsJs( target ) {
	fs.mkdirSync( path.dirname( target ), { recursive: true } );
	fs.writeFileSync(
		target,
		`/* Lucide icons (https://lucide.dev, ISC license) */window.dobraBlocksLucide=${ JSON.stringify(
			getLucideIcons()
		) };`
	);
}

module.exports = { generateLucideIconsJs };
