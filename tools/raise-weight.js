/**
 * PostCSS plugin: rules for the parts of a block win over the rules of the site's theme
 *
 * Classic themes style every button, link, list and image of the page, often with heavy
 * selectors such as "button:not(:hover):not(:active):not(.has-background)". What is chosen in
 * the block would lose to them. ":not(#gp)" matches every element and gives the selector the
 * weight of an id. All rules for the parts get it, so their order among themselves is the same.
 *
 * The block itself (.dobra-*) is left out: its margins and width are meant to give way to
 * the theme until someone chooses them. See styles/shared/layout.scss.
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const parser = require( 'postcss-selector-parser' );

const PART = /^(accordion|tabs?|toc)-/;
const WEIGHT = ':not(#gp)';

const raise = parser( ( root ) =>
	root.each( ( selector ) => {
		let isPart = false;
		selector.walkClasses( ( node ) => {
			isPart = isPart || PART.test( node.value );
		} );
		if ( ! isPart ) {
			return;
		}
		// In front of ::before and the like, which must stay last
		const last = selector.last;
		const weight = parser.pseudo( { value: WEIGHT } );
		if ( last.type === 'pseudo' && /^::|^:(before|after)$/.test( last.value ) ) {
			selector.insertBefore( last, weight );
		} else {
			selector.append( weight );
		}
	} )
);

module.exports = () => ( {
	postcssPlugin: 'dobra-blocks-raise-weight',
	Once( root ) {
		if ( ! /[\\/]styles[\\/](blocks|native)[\\/]/.test( root.source?.input?.file || '' ) ) {
			return;
		}
		root.walkRules( ( rule ) => {
			if ( rule.parent.type === 'atrule' && /keyframes$/.test( rule.parent.name ) ) {
				return;
			}
			rule.selector = raise.processSync( rule.selector );
		} );
	},
} );
module.exports.postcss = true;
