/**
 * Option Check
 *
 * Runs after webpack and stops the build when an option in the schemas does not make it
 * all the way: sidebar, editor, page and themes. The schemas are the only list of
 * options, so whatever this script accepts cannot drift apart.
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const { getMarkupOptions } = require( './generators/options' );
const { getSidebar } = require( './generators/sidebar' );

const ROOT = path.resolve( __dirname, '..' );
const read = ( file ) => fs.readFileSync( path.join( ROOT, file ), 'utf8' );
const listFiles = ( dir ) =>
	fs.readdirSync( path.join( ROOT, dir ), { withFileTypes: true } ).flatMap( ( entry ) => {
		const file = `${ dir }/${ entry.name }`;
		return entry.isDirectory() ? listFiles( file ) : [ file ];
	} );
const withoutComments = ( code ) =>
	code.replace( /\/\*[\s\S]*?\*\//g, '' ).replace( /(^|\s)\/\/.*$/gm, '$1' );

// Names of the inner parts of values, and attributes of other blocks that edit.js reads
const NOT_OPTIONS = {
	accordion: [ 'anchor' ],
	'accordion-group': [],
	tabs: [ 'currentTab', 'linkName', 'tabId', 'isDisabled', 'title', 'icon', 'badge', 'subtitle' ],
	toc: [ 'className', 'level', 'content', 'anchor', 'headingLevel', 'title', 'accordionId', 'tabsData', 'dobraOptions' ],
};

// Controls that edit several options at once, found by their "controlId"
const GROUPED = [ 'BorderControl', 'FontAppearanceControl', 'GlassControl', 'RadiusControl', 'SpacingControl' ];

const themeMarkupPhp = withoutComments( read( 'server/theme-markup.php' ) );
const errors = [];
const [ , controlList ] = read( 'shared/editor/controls.js' ).match(
	/export const CONTROLS = \{([^}]*)\}/
);
const controls = new Set( [
	'ColorControl', // Drawn by shared/editor/ColorRow.js
	...[ ...controlList.matchAll( /^\t(\w+)/gm ) ].map( ( match ) => match[ 1 ] ),
] );
const themePhp = read( 'server/css-defaults/css-mappings-generated.php' );
const themeSections = Object.fromEntries(
	themePhp.split( /^\t'(?=\w+' => array\($)/m ).slice( 1 ).map( ( section ) => [
		section.slice( 0, section.indexOf( "'" ) ),
		section,
	] )
);

for ( const block of [ 'accordion', 'accordion-group', 'tabs', 'toc' ] ) {
	const schema = JSON.parse( read( `schemas/generated/${ block }.json` ) );
	const fail = ( name, problem ) => errors.push( `${ block }: "${ name }" ${ problem }` );
	// A group always comes with accordions, which bring its styles and page script
	const assets = block === 'accordion-group' ? 'accordion' : block;
	const sheets = {
		page: read( `build/blocks/${ assets }/${ assets }.css` ),
		editor: read( `build/blocks/${ assets }/index.css` ),
	};
	getSidebar( schema ).problems.forEach( ( problem ) => errors.push( `${ block }: ${ problem }` ) );
	getMarkupOptions( schema ).forEach( ( name ) => {
		const attr = schema.attributes[ name ];
		const reachesOtherwise = ( attr.cssVar && attr.outputsCSS !== false ) || attr.dataAttr;
		if ( ! reachesOtherwise && ! themeMarkupPhp.includes( `'${ attr.iconKey || name }'` ) ) {
			fail( name, 'changes the HTML, but server/theme-markup.php does not apply it to saved posts' );
		}
	} );
	const code = withoutComments(
		[ 'edit.js', 'save.js', 'frontend.js' ]
			.map( ( file ) => read( `blocks/${ file === 'frontend.js' ? assets : block }/${ file }` ) )
			.concat( block === 'accordion-group' ? read( 'server/accordion-group.php' ) : [] )
			.concat( block === 'tabs' ? read( 'shared/utils/tabs-borders.js' ) : [] )
			.join( '\n' )
	);
	const mentions = ( name ) =>
		new RegExp( `(?<![\\w-])${ name }(?![\\w-])` ).test( code );
	const iconNames = new Set();
	const seenVars = {};
	const seenData = {};

	Object.entries( schema.attributes ).forEach( ( [ name, attr ] ) => {
		if ( attr.type === 'composite' || attr.cssValueByDevice ) {
			return;
		}
		if ( attr.iconKey ) {
			iconNames.add( attr.iconKey );
		}
		if ( attr.default === undefined ) {
			fail( name, 'has no default value' );
		}
		if ( attr.themeable !== true && attr.themeable !== false ) {
			fail( name, 'does not say whether it is "themeable"' );
		}

		// Sidebar
		if ( attr.control ) {
			if ( ! controls.has( attr.control ) ) {
				fail( name, `uses the unknown control "${ attr.control }"` );
			}
			if ( GROUPED.includes( attr.control ) && ! attr.controlId && ! Object.keys( attr.default || {} ).length ) {
				fail( name, `uses "${ attr.control }" without a "controlId"` );
			}
		}

		// Page, editor and themes
		const hasCss = attr.cssVar && attr.outputsCSS !== false;
		if ( hasCss ) {
			if ( seenVars[ attr.cssVar ] ) {
				fail( name, `shares ${ attr.cssVar } with "${ seenVars[ attr.cssVar ] }"` );
			}
			seenVars[ attr.cssVar ] = name;
			const devices = schema.cssVarMap[ `${ attr.cssVar }-mobile` ] ? [ '', '-tablet', '-mobile' ] : [ '' ];
			Object.entries( sheets ).forEach( ( [ where, css ] ) =>
				devices.forEach( ( device ) => {
					if ( ! new RegExp( `var\\(\\s*${ attr.cssVar }${ device }\\s*[,)]` ).test( css ) ) {
						fail( name, `has no effect: no ${ where } style uses ${ attr.cssVar }${ device }` );
					}
				} )
			);
			if ( attr.themeable && ! themeSections[ block ]?.includes( `'${ name }' =>` ) ) {
				fail( name, 'is missing from the theme CSS mappings' );
			}
		}
		if ( attr.dataAttr ) {
			if ( seenData[ attr.dataAttr ] ) {
				fail( name, `shares data-${ attr.dataAttr } with "${ seenData[ attr.dataAttr ] }"` );
			}
			seenData[ attr.dataAttr ] = name;
			const dataUsed =
				sheets.page.includes( `[data-${ attr.dataAttr }` ) ||
				code.includes( `data-${ attr.dataAttr }` ) ||
				mentions( name );
			if ( attr.control && ! dataUsed && ! attr.inlineVar ) {
				fail( name, `has no effect: nothing reads data-${ attr.dataAttr }` );
			}
		}
		const isWired = hasCss || attr.dataAttr || attr.iconKey || attr.controlState;
		if ( attr.control && ! isWired && ! mentions( name ) ) {
			fail(
				name,
				'has no effect: give it a "cssProperty", a "dataAttr", or use it in the block code'
			);
		}
	} );

	// Code that uses an option the schema does not have
	const known = new Set( [
		...Object.keys( schema.attributes ),
		...iconNames,
		...NOT_OPTIONS[ block ],
		'currentTheme',
		'customizations',
	] );
	const access =
		/\b(?:attributes|effectiveValues|allDefaults|icon)\??(?:\.(?!map\b|js\b)([a-zA-Z]\w*)|\[\s*'([\w-]+)'\s*\])/g;
	for ( const match of code.matchAll( access ) ) {
		const name = match[ 1 ] || match[ 2 ];
		if ( ! known.has( name ) ) {
			fail( name, 'is used in the block code but is not in the schema' );
		}
	}
}

// Files that claim to be generated must really come from this build
const started = fs.statSync( path.join( ROOT, 'schemas/generated/accordion.json' ) ).mtimeMs;
[ 'shared', 'server', 'styles', 'blocks', 'schemas' ].flatMap( listFiles ).forEach( ( file ) => {
	const isOutput =
		! /^schemas\/(parsers|blocks)/.test( file ) &&
		( /[-/]generated/i.test( file ) || /^\W*(\*[^\n]*\n)*[^\n]*AUTO-?GENERATED/.test( read( file ).slice( 0, 400 ) ) );
	if ( isOutput && fs.statSync( path.join( ROOT, file ) ).mtimeMs < started - 60000 ) {
		errors.push( `${ file } says it is generated, but no generator writes it` );
	}
} );

// Themes that come with the plugin
Object.entries( JSON.parse( read( 'server/storage/builtin-themes.json' ) ) ).forEach( ( [ block, themes ] ) => {
	const { attributes } = JSON.parse( read( `schemas/generated/${ block }.json` ) );
	Object.entries( themes ).forEach( ( [ id, values ] ) =>
		Object.keys( values ).forEach( ( name ) => {
			if ( ! attributes[ name ]?.themeable ) {
				errors.push( `${ block }: the theme "${ id }" sets "${ name }", which themes cannot have` );
			}
		} )
	);
} );

const unique = [ ...new Set( errors ) ];
if ( unique.length > 0 ) {
	console.error( `✗ ${ unique.length } option problem(s):\n  - ${ unique.join( '\n  - ' ) }` );
	process.exit( 1 );
}
console.log( '✅ Every option reaches the sidebar, the editor, the page and themes' );
