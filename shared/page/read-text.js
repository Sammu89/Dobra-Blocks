/**
 * Text behind the blur, on a screen without a mouse: a tap makes that part readable, and a tap
 * anywhere else blurs it again. The mouse and the keyboard need only the styles.
 *
 * @package
 * @since 1.0.0
 */

const PARTS = '.accordion-content, .tab-panel, .dobra-toc';
const READ = 'is-read';

let isListening = false;

export function readOnTap() {
	if ( isListening || ! document.querySelector( '[data-text-place="blur"]' ) ) {
		return;
	}
	isListening = true;
	document.addEventListener( 'click', ( { target } ) => {
		const part = target.closest?.( PARTS );
		document.querySelectorAll( `.${ READ }` ).forEach( ( other ) => {
			if ( ! other.contains( target ) ) {
				other.classList.remove( READ );
			}
		} );
		if ( part?.closest( '[data-text-place="blur"]' ) ) {
			part.classList.add( READ );
		}
	} );
}
