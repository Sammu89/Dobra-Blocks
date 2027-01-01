/**
 * Pages of the plugin on GitHub and WordPress.org
 *
 * The texts are in dev/readme, one file per language, with the same lines in the same order.
 * Writes README.md and readme.txt in English (WordPress.org accepts no other language there),
 * docs/readme/README.{locale}.md, and with a folder as argument the files to import in
 * translate.wordpress.org after the plugin is approved.
 *
 * Run: node tools/build-readme.mjs [folder for the .po files]
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

import fs from 'node:fs';
import path from 'node:path';
import layout from './layout.js';

const { SOURCE, REPO } = layout;
// In alphabetical order, as the links show them
const LANGUAGES = {
	de_DE: 'Deutsch',
	en: 'English',
	es_ES: 'Español',
	fr_FR: 'Français',
	nl_NL: 'Nederlands',
	pt_PT: 'Português',
	pt_BR: 'Português do Brasil',
};
const read = ( ...file ) => fs.readFileSync( path.join( SOURCE, ...file ), 'utf8' );
const lines = ( locale ) => read( 'readme', `${ locale }.md` ).split( '\n' );
const kind = ( line ) => line.match( /^(#+|\*|\d+\.) / )?.[ 1 ] ?? ( line ? 'text' : '' );
const bare = ( line ) => line.replace( /^(#+|\*|\d+\.) /, '' );

const english = lines( 'en' );
for ( const locale of Object.keys( LANGUAGES ) ) {
	const other = lines( locale );
	const wrong = english.findIndex( ( line, i ) => kind( line ) !== kind( other[ i ] ?? '' ) );
	if ( wrong > -1 || other.length !== english.length ) {
		throw new Error( `readme/${ locale }.md: line ${ wrong + 1 } does not match en.md` );
	}
}

// GitHub: the same texts, plus what is in github.json. The plugin is installed from the zip, the
// versions are a table, and each question opens with a click. The pictures are in docs/images.
// hub2wp only lists the plugins that have "Stable tag" in README.md
const stable = `Stable tag: ${ read( 'dobra-blocks.php' ).match( /^ \* Version: +(.+)$/m )[ 1 ] }`;
const github = JSON.parse( read( 'readme', 'github.json' ) );
const at = ( line ) => english.indexOf( line );
const row = ( cells ) => `| ${ cells.join( ' | ' ) } |`;
const table = ( head, rows ) => [ row( head ), row( head.map( () => '---' ) ), ...rows.map( row ) ];
const anchor = ( title ) => `#${ title.toLowerCase().replace( /[^\p{L}\p{N} -]/gu, '' ).replace( / /g, '-' ) }`;
const badge = ( name, value ) => `![${ name } ${ value }](https://img.shields.io/badge/${ name }-${ encodeURIComponent( value ) }-2271b1)`;
function githubBody( locale ) {
	const { download, features, versions, install, help, pictures } = github[ locale ];
	const picture = ( file, alt ) => `![${ alt }](${ locale === 'en' ? 'docs' : '..' }/images/${ file }.png)`;
	// Two pictures side by side, each under its title
	const pair = ( files, texts ) => [ ...table( texts.map( ( [ title ] ) => title ), [ files.map( ( file, i ) => picture( file, texts[ i ][ 1 ] ) ) ] ), '' ];
	const texts = lines( locale );
	const why = at( '### Why use it' );
	const which = at( '### Which versions of WordPress it works with' );
	const setup = at( '### Install the plugin' );
	const questions = at( '## Frequently Asked Questions' );
	const list = ( from ) => english.findIndex( ( line, i ) => i > from + 1 && ! line );
	const title = ( i ) => bare( texts[ i ] );
	const links = [ features.title, title( which ), title( at( '## Installation' ) ), title( questions ) ];
	const faq = [];
	let isOpen = false;
	const close = () => isOpen && faq.push( '</details>', '' );
	texts.slice( questions ).forEach( ( line ) => {
		if ( line.startsWith( '#' ) ) {
			close();
			isOpen = line.startsWith( '#### ' );
		}
		faq.push( ...( isOpen && line.startsWith( '#### ' ) ? [ '<details>', `<summary><strong>${ bare( line ) }</strong></summary>` ] : [ line ] ) );
	} );
	faq.push( ...( faq.at( -1 ) ? [ '' ] : [] ), help, '' );
	close();
	return [
		picture( 'banner', pictures.banner ),
		'',
		[ badge( 'WordPress', '6.2+' ), badge( 'PHP', '7.4+' ), badge( 'License', 'GPL v2+' ) ].join( ' ' ),
		'',
		...( locale === 'en' ? [ `<sub>${ stable }</sub>`, '' ] : [] ),
		`**${ texts[ 0 ] }**`,
		'',
		`### ⬇ ${ download }`,
		'',
		links.map( ( text ) => `[${ text }](${ anchor( text ) })` ).join( ' · ' ),
		...texts.slice( 1, why ),
		picture( 'three-blocks', pictures.blocks ),
		'',
		`### ${ features.title }`,
		'',
		...features.rows.map( ( [ name, text ] ) => `* **${ name }:** ${ text }` ),
		'',
		...pair( [ 'accordion-themes', 'tabs-themes' ], pictures.looks.slice( 0, 2 ) ),
		...pair( [ 'table-of-contents-themes', 'photo-background' ], pictures.looks.slice( 2 ) ),
		...texts.slice( why, which + 2 ),
		...table( versions, texts.slice( which + 2, list( which ) ).map( ( line ) => bare( line ).match( /^(.+?) ?:\*\* (.+)$/ ).slice( 1 ).map( ( cell, i ) => ( i ? cell : `${ cell }**` ) ) ) ),
		...texts.slice( list( which ), at( '### Languages' ) ),
		...texts.slice( at( '### Languages' ), setup + 2 ),
		...install.map( ( text, i ) => `${ i + 1 }. ${ text }` ),
		...texts.slice( list( setup ), questions ),
		picture( 'editor', pictures.editor ),
		'',
		...pair( [ 'save-theme', 'theme-manager' ], pictures.themes ),
		...faq,
	];
}
const page = ( locale ) => {
	const folder = locale === 'en' ? 'docs/readme/' : '';
	const bar = Object.entries( LANGUAGES )
		.map( ( [ key, name ] ) => ( key === locale ? `**${ name }**` : `[${ name }](${ key === 'en' ? '../../README.md' : `${ folder }README.${ key }.md` })` ) )
		.join( ' · ' );
	return [ '# Dobra Blocks', '', bar, '', ...githubBody( locale ) ].join( '\n' ).trimEnd() + '\n';
};
fs.mkdirSync( path.join( REPO, 'docs', 'readme' ), { recursive: true } );
for ( const locale of Object.keys( LANGUAGES ) ) {
	if ( locale === 'en' ) {
		fs.writeFileSync( path.join( REPO, 'README.md' ), `${ page( locale ) }\n${ read( 'readme', 'developers.txt' ) }` );
	} else {
		fs.writeFileSync( path.join( REPO, 'docs', 'readme', `README.${ locale }.md` ), page( locale ) );
	}
}

// WordPress.org: "=" titles, and in the questions only the questions
const { head, credits, foot, translations } = JSON.parse( read( 'readme', 'wordpress-org.json' ) );
const version = read( 'dobra-blocks.php' ).match( /^ \* Version: +(.+)$/m )[ 1 ];
let isQuestions = false;
const text = english.slice( 1 ).flatMap( ( line ) => {
	if ( line.startsWith( '## ' ) ) {
		isQuestions = line === '## Frequently Asked Questions';
		// Source and credits close the description
		return [ ...( line === '## Installation' ? credits : [] ), `== ${ bare( line ) } ==` ];
	}
	if ( line.startsWith( '#' ) ) {
		return isQuestions && line.startsWith( '### ' ) ? [] : [ `= ${ bare( line ) } =` ];
	}
	return [ line ];
} );
fs.writeFileSync(
	path.join( REPO, 'readme.txt' ),
	`${ [ ...head, `Stable tag: ${ version }`, 'License: GPLv2 or later', 'License URI: https://www.gnu.org/licenses/gpl-2.0.html', '', english[ 0 ], ...text, ...foot ].join( '\n' ).replace( /\n{3,}/g, '\n\n' ).trimEnd() }\n`
);

// translate.wordpress.org: one text per title, paragraph and list item, as HTML
const target = process.argv[ 2 ];
if ( target ) {
	fs.mkdirSync( target, { recursive: true } );
	const html = ( line ) => bare( line ).replace( /\*\*(.+?)\*\*/g, '<strong>$1</strong>' ).replace( / > /g, ' &gt; ' );
	const quote = ( value ) => `"${ value.replace( /\\/g, '\\\\' ).replace( /"/g, '\\"' ) }"`;
	for ( const locale of Object.keys( LANGUAGES ).filter( ( key ) => key !== 'en' ) ) {
		const other = lines( locale );
		const pairs = new Map();
		english.forEach( ( line, i ) => line && ! /^##? /.test( line ) && pairs.set( html( line ), html( other[ i ] ) ) );
		// Captions of the pictures and the changelog
		Object.entries( translations ).forEach( ( [ from, to ] ) => pairs.set( html( from ), html( to[ locale ] ) ) );
		const header = `msgid ""\nmsgstr ""\n"Project-Id-Version: Dobra Blocks readme\\n"\n"Language: ${ locale }\\n"\n"MIME-Version: 1.0\\n"\n"Content-Type: text/plain; charset=UTF-8\\n"\n"Content-Transfer-Encoding: 8bit\\n"\n`;
		fs.writeFileSync( path.join( target, `readme-${ locale }.po` ), `${ [ header, ...[ ...pairs ].map( ( [ from, to ] ) => `msgid ${ quote( from ) }\nmsgstr ${ quote( to ) }\n` ) ].join( '\n' ) }` );
	}
}
