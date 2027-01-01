/**
 * Icons of the blocks in the editor
 *
 * WordPress has blocks with the same names. Every icon here has the folded corner and the color
 * of the plugin, so people can tell them apart in the inserter and in the list of blocks.
 *
 * @package
 * @since 1.0.0
 */

import { Path, SVG } from '@wordpress/primitives';

const COLOR = '#1f6b4f';

// A page with a folded corner, around the drawing of each block
const makeIcon = ( drawing ) => ( {
	foreground: COLOR,
	src: (
		<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
			<Path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M5 3h9.5L21 9.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 1.5a.5.5 0 0 0-.5.5v14a.5.5 0 0 0 .5.5h14a.5.5 0 0 0 .5-.5V10.5H13.5V4.5H5Z"
			/>
			<Path d={ drawing } />
		</SVG>
	),
} );

export const accordionIcon = makeIcon( 'M6.5 8h4.5v1.5H6.5zM8 13h8l-4 4z' );
export const accordionGroupIcon = makeIcon( 'M6.5 7h4.5v1.5H6.5zM6.5 11.5h4.5V13H6.5zM6.5 16h11v1.5h-11z' );
export const tabsIcon = makeIcon( 'M6.5 7h1.5v3.5H6.5zM9.5 7H11v3.5H9.5zM6.5 12.5h11v5h-11z' );
export const tocIcon = makeIcon( 'M6.5 7H11v1.5H6.5zM8.5 12h9v1.5h-9zM8.5 16h9v1.5h-9z' );
