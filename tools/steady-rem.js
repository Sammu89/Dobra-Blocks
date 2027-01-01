/**
 * PostCSS: keeps the sizes of the plugin readable in themes that shrink `rem`.
 *
 * Many classic themes set the text of the page root to 62.5%, so 1rem is 10px instead of 16px:
 * a title of 1.25rem came out at 12.5px. Every size in rem written by the plugin becomes
 * max(1.25rem, 20px). It is the same size where the theme leaves the root alone, and it still
 * grows for visitors who ask their browser for larger text.
 *
 * Sizes that a person chooses in an option are saved in the post and stay as they are.
 */
const REM = /(?<![\w.#-])(-?)(\d*\.?\d+)rem\b/g;

module.exports = () => ( {
	postcssPlugin: 'steady-rem',
	Once( root ) {
		root.walkDecls( ( decl ) => {
			// The text column of Twenty Twenty is measured in the rem of that theme
			if ( decl.prop === '--gp-column' || ! decl.value.includes( 'rem' ) ) {
				return;
			}
			decl.value = decl.value.replace( REM, ( size, minus, number ) => {
				const pixels = Number( ( Number( number ) * 16 ).toFixed( 4 ) );
				return pixels === 0 ? '0px' : `${ minus ? 'min' : 'max' }(${ size }, ${ minus }${ pixels }px)`;
			} );
		} );
	},
} );
module.exports.postcss = true;
