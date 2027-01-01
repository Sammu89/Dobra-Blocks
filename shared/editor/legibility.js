/**
 * Whether the texts of a block can be read over its photo, and the colour filter they need
 *
 * Counts the worst pixel, not an average: a white flower behind one word is enough to lose it.
 * Of the blurs it counts less than they do, because the edges of a photo are blurred less.
 *
 * @package
 * @since 1.0.0
 */

// Contrast the accessibility rules ask for, and a little more for what is suggested
export const MINIMUM = 4.5;
const TARGET = 4.7;

const SAMPLE_WIDTH = 120;
const BLOCK_WIDTH = 800;
const CREAM = [ 232, 201, 138 ]; // The third colour of the patches, in styles/shared/backdrop.scss

const photos = new Map();

function loadPhoto( address ) {
	if ( ! photos.has( address ) ) {
		photos.set(
			address,
			new Promise( ( resolve ) => {
				const image = new window.Image();
				if ( new URL( address, window.location.href ).origin !== window.location.origin ) {
					image.crossOrigin = 'anonymous';
				}
				image.onload = () => resolve( image );
				image.onerror = () => resolve( null );
				image.src = address;
			} )
		);
	}
	return photos.get( address );
}

const createCanvas = ( width, height ) => {
	const canvas = document.createElement( 'canvas' );
	canvas.width = width;
	canvas.height = height;
	return canvas.getContext( '2d', { willReadFrequently: true } );
};

// Red, green, blue (0 to 255) and opacity (0 to 1) of any CSS colour; null when it is none
let picker;
function readColor( css ) {
	if ( ! css || ! window.CSS.supports( 'color', css ) || /^(inherit|currentcolor)$/i.test( css ) ) {
		return null;
	}
	picker = picker || createCanvas( 1, 1 );
	picker.clearRect( 0, 0, 1, 1 );
	picker.fillStyle = css;
	picker.fillRect( 0, 0, 1, 1 );
	const [ red, green, blue, alpha ] = picker.getImageData( 0, 0, 1, 1 ).data;
	return [ red, green, blue, alpha / 255 ];
}

// Every colour of a gradient, or the only one
const readColors = ( css ) =>
	( /gradient\(/.test( css || '' ) ? css.match( /#[\da-f]{3,8}\b|\b(?:rgb|hsl)a?\([^)]*\)/gi ) || [] : [ css ] )
		.map( readColor )
		.filter( Boolean );

// One pass of a blur in one direction, with the average of the neighbours
function blurLine( pixels, count, step, lines, lineStep, radius ) {
	const line = new Float32Array( count );
	for ( let start = 0; start < lines; start++ ) {
		for ( let channel = 0; channel < 3; channel++ ) {
			const first = start * lineStep + channel;
			const at = ( index ) => pixels[ first + Math.min( count - 1, Math.max( 0, index ) ) * step ];
			let sum = 0;
			for ( let index = -radius; index <= radius; index++ ) {
				sum += at( index );
			}
			for ( let index = 0; index < count; index++ ) {
				line[ index ] = sum / ( 2 * radius + 1 );
				sum += at( index + radius + 1 ) - at( index - radius );
			}
			for ( let index = 0; index < count; index++ ) {
				pixels[ first + index * step ] = line[ index ];
			}
		}
	}
}

async function readPhoto( address, blur ) {
	const image = await loadPhoto( address );
	if ( ! image?.naturalWidth ) {
		return null;
	}
	const width = SAMPLE_WIDTH;
	const height = Math.max( 1, Math.min( 4 * width, Math.round( ( width * image.naturalHeight ) / image.naturalWidth ) ) );
	const context = createCanvas( width, height );
	context.drawImage( image, 0, 0, width, height );
	let pixels;
	try {
		pixels = Float32Array.from( context.getImageData( 0, 0, width, height ).data );
	} catch ( error ) {
		return null; // A photo of another site that does not let its pixels be read
	}
	const sigma = ( blur * width ) / BLOCK_WIDTH;
	const radius = Math.round( ( Math.sqrt( 4 * sigma * sigma + 1 ) - 1 ) / 2 );
	for ( let pass = 0; radius > 0 && pass < 3; pass++ ) {
		blurLine( pixels, width, 4, height, width * 4, radius );
		blurLine( pixels, height, width * 4, width, 4, radius );
	}
	const colors = [];
	for ( let index = 0; index < pixels.length; index += 4 ) {
		colors.push( [ pixels[ index ], pixels[ index + 1 ], pixels[ index + 2 ] ] );
	}
	return colors;
}

const toLinear = ( value ) => {
	const part = value / 255;
	return part <= 0.04045 ? part / 12.92 : ( ( part + 0.055 ) / 1.055 ) ** 2.4;
};
const getLight = ( [ red, green, blue ] ) =>
	0.2126 * toLinear( red ) + 0.7152 * toLinear( green ) + 0.0722 * toLinear( blue );
const mix = ( under, [ red, green, blue, alpha ], strength ) => {
	const amount = alpha * strength;
	return [
		under[ 0 ] + ( red - under[ 0 ] ) * amount,
		under[ 1 ] + ( green - under[ 1 ] ) * amount,
		under[ 2 ] + ( blue - under[ 2 ] ) * amount,
	];
};

/**
 * @param {Object}     values   Value of every option
 * @param {string[][]} readable Names of the options with a text and, when it has one, its background
 * @param {Function}   resolve  Turns a link to the palette into its colour
 * @return {Promise<Object|null>} "contrast" of the worst text now, and "needed", the strength of the
 *                                filter that makes all of them readable, or the best there is; null
 *                                when it cannot be known
 */
export async function checkLegibility( values, readable, resolve ) {
	const isPatches = values.backdrop === 'patches';
	const address = /^url\(["']?(.+?)["']?\)$/.exec( values.backdropImage || '' )?.[ 1 ];
	const inPanels = values.backdropPlace === 'panels';
	const glass = Number( values.glassStrength ?? 100 ) / 100;
	if ( ! isPatches && ! address ) {
		return null;
	}
	const colors = isPatches
		? [ CREAM, ...[ values.backdropPatch1, values.backdropPatch2 ].map( ( css ) => readColor( resolve( css ) ) ).filter( Boolean ) ]
		: await readPhoto(
				address,
				Math.hypot(
					0.9 * parseFloat( values.backdropBlur ),
					inPanels || glass === 1 ? 0 : 0.4 * parseFloat( values.glassBlur )
				)
		  );
	if ( ! colors ) {
		return null;
	}

	const filters = readColors( resolve( values.filterColor ) );
	const isTextUnder = values.textPlace === 'filter';
	// With a photo in the panels only, their text is right on it, and the titles are not
	const pairs = ( inPanels ? readable.slice( -1 ) : readable ).flatMap( ( [ text, background ], index ) => {
		const color = readColor( resolve( values[ text ] ) );
		// The discreet styles of the tabs have no colour behind the titles
		const isBare = inPanels || ! background || ( index < readable.length - 1 && ( values.tabStyle ?? 'tabs' ) !== 'tabs' );
		const layers = isBare ? [] : readColors( resolve( values[ background ] ) );
		return color ? ( layers.length > 0 ? layers : [ [ 0, 0, 0, 0 ] ] ).map( ( layer ) => [ color, layer ] ) : [];
	} );
	if ( pairs.length === 0 || filters.length === 0 ) {
		return null;
	}

	const getContrast = ( strength ) => {
		let worst = 21;
		filters.forEach( ( filter ) =>
			pairs.forEach( ( [ text, layer ] ) => {
				const textLight = getLight( isTextUnder ? mix( text, filter, strength ) : text );
				colors.forEach( ( color ) => {
					const behind = isTextUnder
						? mix( mix( color, layer, glass ), filter, strength )
						: mix( mix( color, filter, strength ), layer, glass );
					const light = getLight( behind );
					const contrast =
						( Math.max( light, textLight ) + 0.05 ) / ( Math.min( light, textLight ) + 0.05 );
					worst = Math.min( worst, contrast );
				} );
			} )
		);
		return worst;
	};

	let needed = 0;
	let best = 0;
	for ( let strength = 0; strength <= 100; strength += 5 ) {
		const contrast = getContrast( strength / 100 );
		if ( contrast > best + 0.01 ) {
			best = contrast;
			needed = strength;
		}
		if ( contrast >= TARGET ) {
			break;
		}
	}
	return { contrast: getContrast( Number( values.filterStrength ) / 100 ), needed, best };
}
