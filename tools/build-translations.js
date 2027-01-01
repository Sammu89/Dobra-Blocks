/**
 * Translations
 *
 * For every languages/dobra-blocks-{locale}.po, writes the two files WordPress reads:
 * .mo (PHP texts) and .json (editor texts, one file for all scripts, see server/i18n.php).
 *
 * To add texts to translate: npm run make:pot (needs WP-CLI), then update the .po files.
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require( 'fs' );
const path = require( 'path' );
const gettextParser = require( 'gettext-parser' );

const folder = path.resolve( __dirname, '../languages' );
const labels = fs.readFileSync(
	path.resolve( __dirname, '../shared/config/labels-generated.js' ),
	'utf8'
);

fs.readdirSync( folder )
	.filter( ( file ) => file.endsWith( '.po' ) )
	.forEach( ( file ) => {
		const target = path.join( folder, file.replace( /\.po$/, '' ) );
		const po = gettextParser.po.parse( fs.readFileSync( path.join( folder, file ) ) );
		const headers = Object.fromEntries(
			Object.entries( po.headers ).map( ( [ name, value ] ) => [ name.toLowerCase(), value ] )
		);

		fs.writeFileSync( `${ target }.mo`, gettextParser.mo.compile( po ) );

		const messages = {
			'': { domain: 'messages', lang: headers.language, 'plural-forms': headers[ 'plural-forms' ] },
		};
		Object.entries( po.translations ).forEach( ( [ context, entries ] ) =>
			Object.values( entries ).forEach( ( { msgid, msgstr } ) => {
				if ( msgid && msgstr.some( Boolean ) ) {
					messages[ context ? `${ context }\u0004${ msgid }` : msgid ] = msgstr;
				}
			} )
		);
		fs.writeFileSync(
			`${ target }.json`,
			JSON.stringify( { domain: 'messages', locale_data: { messages } } ) + '\n'
		);

		// New options are easy to add without a translation: name them, but do not stop the build
		const missing = [ ...labels.matchAll( /__\( ('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"),/g ) ]
			.map( ( match ) => new Function( `return ${ match[ 1 ] }` )() )
			.filter( ( text ) => ! messages[ text ] );
		console.log( `✅ ${ file }: ${ Object.keys( messages ).length - 1 } texts` );
		if ( missing.length ) {
			console.warn( `⚠️  ${ file } does not translate: ${ missing.join( ' | ' ) }` );
		}
	} );
