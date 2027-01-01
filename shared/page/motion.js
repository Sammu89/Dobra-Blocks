/**
 * Movement of panels, for the page and for the preview in the editor
 *
 * The animations never decide the final state of a panel: with reduced motion, without
 * support for them or when one is interrupted, the panel still ends open or closed.
 *
 * @package
 * @since 1.0.0
 */

const BOX = [ 'height', 'paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth' ];
const running = new WeakMap();

/**
 * Whether the person asked their device for less movement
 *
 * @return {boolean} Reduced motion
 */
export const prefersReducedMotion = () =>
	window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

/**
 * Whether an element is in sight or can be scrolled to: not in a closed accordion or tab
 *
 * @param {HTMLElement} element Element
 * @return {boolean} Visible
 */
export const isVisible = ( element ) =>
	element.getClientRects().length > 0 && ( element.checkVisibility?.() ?? true );

/**
 * Go back to a title that another panel, closing above, took out of sight
 *
 * @param {HTMLElement} title Title
 */
export function keepInSight( title ) {
	if ( title.getBoundingClientRect().top < 0 ) {
		title.scrollIntoView( { behavior: prefersReducedMotion() ? 'auto' : 'smooth' } );
	}
}

const findable = new WeakSet();

/**
 * Close a panel; the search of the browser still finds what is in it, where it can
 *
 * @param {HTMLElement} panel Panel
 */
export function hidePanel( panel ) {
	if ( findable.has( panel ) ) {
		panel.setAttribute( 'hidden', 'until-found' );
	} else {
		panel.hidden = true;
	}
}

/**
 * Let the search of the browser find the text of a closed panel
 *
 * @param {HTMLElement} panel   Panel
 * @param {Function}    onFound Opens it
 */
export function makeFindable( panel, onFound ) {
	if ( ! ( 'onbeforematch' in panel ) ) {
		return;
	}
	findable.add( panel );
	if ( panel.hidden ) {
		hidePanel( panel );
	}
	panel.addEventListener( 'beforematch', ( event ) => event.target === panel && onFound() );
}

const toMilliseconds = ( duration ) =>
	parseFloat( duration ) * ( /\ds$/.test( duration.trim() ) ? 1000 : 1 );

/**
 * How a block moves
 *
 * @param {HTMLElement} block     Root element of the block
 * @param {string}      blockType accordion, tabs or toc
 * @param {string}      type      Animation: none, fade, slide or slideFade
 * @return {Object|null} type, duration and easing; null when nothing should move
 */
export function getMotion( block, blockType, type ) {
	if ( type === 'none' || ! block.animate || prefersReducedMotion() ) {
		return null;
	}
	const style = block.ownerDocument.defaultView.getComputedStyle( block );
	const duration = toMilliseconds( style.getPropertyValue( `--${ blockType }-animation-duration` ) );
	return duration > 0
		? { type, duration, easing: style.getPropertyValue( '--gp-curve' ).trim() || 'ease' }
		: null;
}

function play( panel, frames, { duration, easing }, onDone ) {
	const animation = panel.animate( frames, { duration, easing } );
	running.set( panel, animation );
	animation.onfinish = () => {
		running.delete( panel );
		onDone?.();
	};
}

function stop( panel ) {
	running.get( panel )?.cancel();
	running.delete( panel );
}

/**
 * Open or close a panel
 *
 * @param {HTMLElement} panel     Panel, closed by its "hidden" attribute
 * @param {boolean}     isOpening Whether it opens
 * @param {Object|null} motion    Result of getMotion()
 * @param {Function}    onDone    Called at the end
 * @param {Object}      extra     Other sizes of the closed panel, by CSS property
 */
export function togglePanel( panel, isOpening, motion, onDone, extra = {} ) {
	const sizes = [ ...BOX, ...Object.keys( extra ) ];
	const read = () => {
		const style = panel.ownerDocument.defaultView.getComputedStyle( panel );
		return Object.fromEntries( [ ...sizes, 'opacity' ].map( ( name ) => [ name, style[ name ] ] ) );
	};
	const closed = {
		...Object.fromEntries( BOX.map( ( name ) => [ name, '0px' ] ) ),
		...extra,
		opacity: '0',
	};
	// Halfway through another animation, continue from there
	const from = panel.hidden ? closed : read();
	stop( panel );
	panel.hidden = false;

	const finish = () => {
		if ( ! isOpening ) {
			hidePanel( panel );
		}
		onDone?.();
	};
	if ( ! motion ) {
		finish();
		return;
	}
	const to = isOpening ? read() : closed;
	const names = [
		...( motion.type === 'fade' ? [] : sizes ),
		...( motion.type === 'slide' ? [] : [ 'opacity' ] ),
	];
	const pick = ( values ) => Object.fromEntries( names.map( ( name ) => [ name, values[ name ] ] ) );
	play( panel, [ pick( from ), pick( to ) ], motion, finish );
}

// Where a panel comes from, away from the tabs
const SIDES = {
	horizontal: ( distance ) => `translateY(${ distance })`,
	'vertical-left': ( distance ) => `translateX(${ distance })`,
	'vertical-right': ( distance ) => `translateX(-${ distance })`,
};

/**
 * Bring in the panel of a tab
 *
 * @param {HTMLElement} panel       Panel, already visible
 * @param {Object|null} motion      Result of getMotion()
 * @param {string}      orientation Orientation of the tabs
 */
export function showPanel( panel, motion, orientation ) {
	stop( panel );
	if ( ! motion ) {
		return;
	}
	const move = SIDES[ orientation ] || SIDES.horizontal;
	play(
		panel,
		[
			{
				...( motion.type !== 'slide' && { opacity: 0 } ),
				...( motion.type === 'slide' && { transform: move( '1.5rem' ) } ),
				...( motion.type === 'slideFade' && { transform: move( '0.5rem' ) } ),
			},
			{
				...( motion.type !== 'slide' && { opacity: 1 } ),
				...( motion.type !== 'fade' && { transform: 'none' } ),
			},
		],
		motion
	);
}
