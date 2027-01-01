/**
 * Example pages
 *
 * Writes examples/pages.json, the three pages that server/examples.php creates as drafts (in
 * English only), and examples/samples.json, the blocks that preview themes, whose texts
 * server/examples.php translates. The themes are in server/storage/builtin-themes.json. The
 * blocks are drawn by the real editor, so their HTML is what a person would save. Run it again
 * after changing the texts below, the themes or the HTML the blocks save.
 *
 * Needs a WordPress with this plugin, and playwright-core in the current folder:
 *   cd <folder with playwright-core> && BASE=http://localhost:8080 node <this file>
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire( path.join( process.cwd(), 'x.js' ) )( 'playwright-core' );
const BASE = process.env.BASE || 'http://localhost:8080';
const TARGET = path.resolve( path.dirname( fileURLToPath( import.meta.url ) ), '../examples' );
const THEMES = JSON.parse( fs.readFileSync( path.resolve( TARGET, '../server/storage/builtin-themes.json' ), 'utf8' ) );

/* The two functions below run inside the editor */

/**
 * The pages, and the block that shows each theme in the themes screen
 *
 * @param {Object} themes Themes of the plugin.
 * @return {Object} { pages, samples } with block definitions.
 */
function getExamples( themes ) {
	const corners = ( v ) => ( { topLeft: v, topRight: v, bottomRight: v, bottomLeft: v } );
	const shadow = ( y, blur, color ) => [ { x: { value: 0, unit: 'px' }, y: { value: y, unit: 'px' }, blur: { value: blur, unit: 'px' }, spread: { value: 0, unit: 'px' }, color, inset: false } ];
	const box = ( name, v ) => Object.fromEntries( [ 'top', 'right', 'bottom', 'left' ].map( ( s ) => [ `${ name }-${ s }`, v ] ) );
	const lib = ( value ) => ( { kind: 'library', value } );

	const OCEAN = 'dobra:ocean';
	const TERRACOTTA = 'dobra:terracotta';
	const NIGHT = 'dobra:night';
	const MINIMAL = 'dobra:minimal';

	// Blocks as [ name, attributes, inner blocks ]
	const p = ( content ) => [ 'core/paragraph', { content }, [] ];
	const h = ( level, content, anchor ) => [ 'core/heading', { level, content, ...( anchor && { anchor } ) }, [] ];
	const ul = ( ...items ) => [ 'core/list', {}, items.map( ( content ) => [ 'core/list-item', { content }, [] ] ) ];
	// With a theme, "own" is what a person changed in that block; "fixed" never belongs to themes
	const styled = ( type, theme, own, fixed ) => ( theme ? { ...themes[ type ][ theme ], ...own, ...fixed, currentTheme: theme, customizations: own } : { ...own, ...fixed, customizations: own } );
	const accordion = ( theme, title, inner, own = {}, fixed = {} ) => [ 'dobra-blocks/accordion', { ...styled( 'accordion', theme, own, fixed ), title }, inner ];
	const group = ( attributes, ...inner ) => [ 'dobra-blocks/accordion-group', attributes, inner ];
	const tab = ( title, ...inner ) => [ 'dobra-blocks/tab-panel', { title }, inner ];
	const withExtras = ( [ name, attributes, inner ], extras ) => [ name, { ...attributes, ...extras }, inner ];
	const tabs = ( theme, panels, own = {}, fixed = {} ) => [ 'dobra-blocks/tabs', styled( 'tabs', theme, own, fixed ), panels ];
	const toc = ( theme, titleText, own = {}, fixed = {} ) => [ 'dobra-blocks/toc', { ...styled( 'toc', theme, own, fixed ), titleText }, [] ];

	const intro = p( 'This page was created by Dobra Blocks. It is a draft, so visitors cannot see it. Change it, copy blocks from it or delete it.' );

	// Extreme examples: each one is a theme of the gallery, and "own" is only what depends on the page
	const ONLY_H2 = { includeH3: false, includeH4: false, includeH5: false, includeH6: false };
	const headed = ( level, content, className, anchor ) => [ 'core/heading', { level, content, ...( className && { className } ), ...( anchor && { anchor } ) }, [] ];

	// Restrained themes, each with the content of a site that could use it
	const everyday = {
		accordion: [
			h( 2, 'For any site' ),
			p( 'Seven restrained themes, ready to use as they are. All but Corporate keep the font of the site, and each one has a matching version for tabs and for the table of contents.' ),
			...[
				[ 'dobra:site', 'Site colors', 'The background and the text color of the site, exchanged under the mouse. If the site changes colors, so does the block. Sites that do not name these two colors get black on white.', [ 'What is included?', 'Everything on the list, with no extra costs.' ], [ 'Can I change my mind?', 'Yes, until the day before.' ] ],
				[ 'dobra:card', 'Card', 'For an online service or an app.', [ 'How do I cancel my subscription?', 'In your account, under Plan. You keep access until the end of the month you paid for.' ], [ 'Do you have a free trial?', 'Fourteen days, without a card.' ] ],
				[ 'dobra:corporate', 'Corporate', 'For companies, law firms and private banks. Its titles use Palatino, a font most computers and iPhones have.', [ 'Tax and accounting', 'Annual accounts, payroll and advice for companies of any size.' ], [ 'Contracts and disputes', 'We review, negotiate and, when there is no other way, go to court.' ] ],
				[ 'dobra:clinic', 'Clinic', 'For health, wellness and schools.', [ 'What should I bring to the first visit?', 'Your ID, a list of the medicines you take and any recent test results.' ], [ 'How do I change an appointment?', 'Call or write to us up to 24 hours before.' ] ],
				[ 'dobra:boutique', 'Boutique', 'For product pages, hotels and restaurants.', [ 'Materials and care', 'Washed linen. Machine wash at 30 degrees, dry in the shade.' ], [ 'Delivery and returns', 'Two to four working days. Free returns for 30 days.' ] ],
				[ 'dobra:journal', 'Journal', 'For blogs and long articles. It has no background and takes the text color of the page, so it also works on dark pages.', [ 'How we chose the ten trails', 'We walked all of them twice, in spring and in autumn, and left out those that need a car at both ends.' ], [ 'Sources and corrections', 'Distances come from the park maps.' ] ],
				[ 'dobra:graphite', 'Graphite', 'A dark bar without a color of its own, next to any logo.', [ 'Technical details', 'Weight 1.2 kg, height 30 cm, two-year guarantee.' ], [ 'What is in the box', 'The device, a cable and a printed guide.' ] ],
			].flatMap( ( [ theme, name, text, first, second ] ) => [
				h( 3, name ),
				p( text ),
				accordion( theme, first[ 0 ], [ p( first[ 1 ] ) ], {}, { initiallyOpen: true, headingLevel: 'h4' } ),
				accordion( theme, second[ 0 ], [ p( second[ 1 ] ) ], {}, { headingLevel: 'h4' } ),
			] ),
		],
		tabs: [
			h( 2, 'For any site' ),
			p( 'Seven restrained themes, ready to use as they are. All but Corporate keep the font of the site, and each one has a matching version for accordions and for the table of contents.' ),
			...[
				[ 'dobra:site', 'Site colors', [ 'Overview', 'The colors come from the site and change with it.' ], [ 'Details', 'Sites that do not name their colors get black on white.' ], [ 'Prices', 'The same all year.' ] ],
				[ 'dobra:card', 'Card', [ 'Monthly', '12 euros a month. Stop whenever you want.' ], [ 'Yearly', '120 euros a year, two months free.' ], [ 'For teams', 'From five people, with one invoice.' ] ],
				[ 'dobra:corporate', 'Corporate', [ 'Services', 'Accounting, payroll and tax advice.' ], [ 'Team', 'Eleven people in two offices.' ], [ 'Contacts', 'Weekdays, from 9 am to 6 pm.' ] ],
				[ 'dobra:clinic', 'Clinic', [ 'Before', 'Do not eat for six hours.' ], [ 'During', 'It takes half an hour and does not hurt.' ], [ 'After', 'You can go back to work on the same day.' ] ],
				[ 'dobra:boutique', 'Boutique', [ 'Description', 'A light shirt in washed linen, cut wide.' ], [ 'Size', 'It runs large: if in doubt, take the smaller one.' ], [ 'Delivery', 'Two to four working days.' ] ],
				[ 'dobra:journal', 'Journal', [ 'Spring', 'Mud on the paths and flowers everywhere.' ], [ 'Summer', 'Start early and carry water.' ], [ 'Autumn', 'The best light of the year.' ] ],
				[ 'dobra:graphite', 'Graphite', [ 'Windows', 'Version 10 or later.' ], [ 'Mac', 'The last three versions.' ], [ 'Linux', 'As a package or from the source.' ] ],
			].flatMap( ( [ theme, name, ...panels ] ) => [
				h( 3, name ),
				tabs( theme, panels.map( ( [ title, text ] ) => tab( title, p( text ) ) ) ),
			] ),
		],
		toc: [
			headed( 2, 'For any site', 'extreme' ),
			p( 'Seven restrained themes, ready to use as they are. All but Corporate keep the font of the site, and each one has a matching version for accordions and for tabs.' ),
			...[ [ 'dobra:site', 'Site colors' ], [ 'dobra:card', 'Card' ], [ 'dobra:corporate', 'Corporate' ], [ 'dobra:clinic', 'Clinic' ], [ 'dobra:boutique', 'Boutique' ], [ 'dobra:journal', 'Journal' ], [ 'dobra:graphite', 'Graphite' ] ].flatMap( ( [ theme, name ] ) => [
				headed( 3, name, 'extreme' ),
				toc( theme, 'In this article', { excludeClasses: 'extreme' }, { filterMode: 'Exclude by class' } ),
			] ),
		],
	};

	// Six accordions, one inside the other, each in the next color
	const doll = ( [ [ title, color, dark ], ...rest ] ) => accordion( 'dobra:doll', title, [
		p( rest.length ? 'There is another one inside.' : 'That was the last one.' ),
		...( rest.length ? [ doll( rest ) ] : [] ),
	], { ...box( 'block-box-border-color', color ), 'title-color-background': color, 'title-color-background-hover': dark, 'content-color-background': color }, rest.length > 3 ? { initiallyOpen: true } : {} );

	const extremes = {
		accordion: [
			h( 2, 'Pushed to the limit' ),
			p( 'The same block, with its options taken as far as they go. Each look is a theme of the gallery, made without a line of CSS: select one and open the advanced mode to see how, or choose the same theme in a block of yours.' ),

			h( 3, 'A terminal' ),
			accordion( 'dobra:terminal', 'run diagnostics', [ p( '12 checks passed, 0 failed' ), p( 'memory 41% / disk 63% / uptime 212 days' ), p( 'ready_' ) ], {}, { initiallyOpen: true, badge: 'live' } ),

			h( 3, 'A poster' ),
			p( 'The edge of the header cuts the title. Two options do it: Vertical Offset of the title at 0.3em, and no padding below it. The cut is the same in every text size.' ),
			accordion( 'dobra:poster', 'Tonight', [ p( 'One night only. Doors open at nine. The band starts when the room is full.' ) ], {}, { initiallyOpen: true } ),

			h( 3, 'A comic book' ),
			accordion( 'dobra:comic', 'Meanwhile, at the port...', [ p( '“Nobody touches that box,” said the captain. Somebody touched it.' ) ], {}, { initiallyOpen: true, accordionWidth: '90%', accordionHorizontalAlign: 'left' } ),

			h( 3, 'A letter' ),
			accordion( 'dobra:letter', 'My dear friend,', [ p( 'The garden is quiet since you left. The lemon tree has flowers again, and the cat sleeps in your chair.' ), p( 'Write soon.' ) ], {}, { initiallyOpen: true, accordionWidth: '80%' } ),

			h( 3, 'Soft as soap' ),
			accordion( 'dobra:soap', 'Press here', [ p( 'No borders at all. The shape comes only from the shadow and a color close to the page.' ) ], {}, { initiallyOpen: true, accordionWidth: '60%' } ),

			h( 3, 'Six, one inside the other' ),
			doll( [ [ 'Red', '#d7263d', '#b01e31' ], [ 'Orange', '#d9600f', '#b34e0b' ], [ 'Green', '#1b8a5a', '#146b46' ], [ 'Blue', '#1f6fd6', '#1859ad' ], [ 'Indigo', '#4b3fbf', '#3b3199' ], [ 'Violet', '#8e2fb8', '#722494' ] ] ),

			h( 3, 'A help center in one block' ),
			p( 'Search, Roman numbers, second lines, badges and a button that opens them all, in one group.' ),
			group( { oneAtATime: false, showSearch: true, searchPlaceholder: 'Search the answers', showToggleAll: true, toggleAllStyle: 'button', numbering: 'upper-roman' }, ...[
				[ 'Change my password', 'Account', 'Open your profile, choose Security and write the new password twice.', 'Popular' ],
				[ 'Close my account', 'Account', 'Your data is erased after 30 days. Until then you can come back.', '' ],
				[ 'Get an invoice', 'Payments', 'Every invoice is in your orders, ready to print.', '' ],
				[ 'Pay in instalments', 'Payments', 'Three payments, without interest, from 60 euros.', 'New' ],
				[ 'Follow a parcel', 'Delivery', 'The link is in the message we sent when the parcel left.', '' ],
				[ 'Change the address', 'Delivery', 'You can do it until the parcel leaves the warehouse.', '24 h' ],
			].map( ( [ title, subtitle, text, badge ] ) => accordion( 'dobra:help', title, [ p( text ) ], { 'block-box-border-color-left': { Account: '#7c3aed', Payments: '#0d9488', Delivery: '#ea580c' }[ subtitle ] }, { subtitle, ...( badge && { badge } ) } ) ) ),
		],

		tabs: [
			h( 2, 'Pushed to the limit' ),
			p( 'The same block, with its options taken as far as they go. Every look but the last is a theme of the gallery, made without a line of CSS: select one and open the advanced mode to see how, or choose the same theme in a block of yours.' ),

			h( 3, 'A control room' ),
			tabs( 'dobra:control-room', [
				[ 'Engine', 'Rocket', 'OK', 'Thrust 98%. Fuel 71%. Temperature normal.' ],
				[ 'Oxygen', 'Wind', 'OK', 'Fourteen days left at the current rate.' ],
				[ 'Radar', 'Radar', '3', 'Three objects, none on a collision course.' ],
				[ 'Alarm', 'TriangleAlert', '!', 'Door 4 has been open for eleven minutes.' ],
			].map( ( [ title, icon, badge, text ] ) => withExtras( tab( title, p( text ), p( 'last reading 00:00:04' ) ), { icon: lib( `lucide:${ icon }` ), badge } ) ), {}, { orientation: 'vertical-left' } ),

			h( 3, 'A switch' ),
			tabs( 'dobra:switch', [ [ 'Day', 'Sun', 'Light curtains, long walks and coffee outside.' ], [ 'Night', 'Moon', 'One lamp, one book and the window half open.' ] ].map( ( [ title, icon, text ] ) => withExtras( tab( title, p( text ) ), { icon: lib( `lucide:${ icon }` ) } ) ), {} ),

			h( 3, 'Cut with scissors' ),
			tabs( 'dobra:cutout', [ [ 'Paper', 'Folded, cut and glued by hand.' ], [ 'Scissors', 'Always the good ones, never the kitchen ones.' ], [ 'Glue', 'Wait until it is dry. Really.' ] ].map( ( [ title, text ] ) => tab( title, p( text ) ) ), {}, { tabsWidth: '90%', tabsHorizontalAlign: 'left' } ),

			h( 3, 'Twenty doors' ),
			p( 'A calendar: twenty round tabs, the most a block takes. Two are still locked.' ),
			tabs( 'dobra:calendar', Array.from( { length: 20 }, ( unused, index ) => withExtras( tab( String( index + 1 ), p( `Door ${ index + 1 }: ${ [ 'a walnut', 'a song', 'a hot chocolate', 'a letter', 'a candle' ][ index % 5 ] }.` ) ), index > 17 ? { isDisabled: true } : {} ) ), {} ),

			h( 3, 'A magazine' ),
			tabs( 'dobra:magazine', [ [ 'Essays', 'Ideas that take their time', 'On silence, by someone who talks too much.' ], [ 'Travel', 'Slow trains and small towns', 'Four days without a map, and one with the wrong one.' ], [ 'Table', 'Recipes with a past', 'The soup my grandmother never wrote down.' ] ].map( ( [ title, subtitle, text ] ) => withExtras( tab( title, p( text ) ), { subtitle } ) ), {}, { mobileLayout: 'accordion' } ),

			h( 3, 'Everything inside everything' ),
			p( 'Tabs in a row, with tabs on the left inside, tabs on the right inside those and an accordion at the bottom. On a phone the outer ones become an accordion.' ),
			tabs( OCEAN, [
				tab( 'Continent', p( 'First floor.' ), tabs( NIGHT, [
					tab( 'Country', p( 'Second floor.' ), tabs( TERRACOTTA, [
						tab( 'City', p( 'Third floor.' ), accordion( MINIMAL, 'Street', [ p( 'And here is the door.' ) ], {}, { initiallyOpen: true } ) ),
						tab( 'Village', p( 'One café, two churches.' ) ),
					], {}, { orientation: 'vertical-right' } ) ),
					tab( 'Island', p( 'Nobody lives here.' ) ),
				], {}, { orientation: 'vertical-left' } ) ),
				tab( 'Ocean', p( 'Only water.' ) ),
			], { tabPanelLine: 'inactive' }, { mobileLayout: 'accordion' } ),
		],

		toc: [
			headed( 2, 'Pushed to the limit', 'extreme' ),
			p( 'The same block, with its options taken as far as they go. Each look is a theme of the gallery, made without a line of CSS: select one and open the advanced mode to see how, or choose the same theme in a block of yours.' ),

			headed( 3, 'A terminal', 'extreme' ),
			toc( 'dobra:terminal', 'ls ./page', { excludeClasses: 'extreme' }, { filterMode: 'Exclude by class' } ),

			headed( 3, 'A poster', 'extreme' ),
			toc( 'dobra:poster', 'Programme', ONLY_H2, { tocWidth: '90%', tocHorizontalAlign: 'left' } ),

			headed( 3, 'A menu', 'extreme' ),
			p( 'The entries were put in another order and have other words. The headings of the page did not change.' ),
			toc( 'dobra:menu', 'Carte', { ...ONLY_H2, excludeClasses: 'extreme' }, { filterMode: 'Exclude by class', tocWidth: '70%', tocEdits: { order: [ 'colors', 'closed', 'main', 'numbers', 'before' ], texts: { colors: 'To start, a color for each level', closed: 'Then, something closed at first' } } } ),

			headed( 3, 'Five levels, five colors, five ways to count', 'extreme' ),
			toc( 'dobra:levels', 'The way down', { includeClasses: 'depth' }, { filterMode: 'Include by class' } ),
			headed( 2, 'The sea', 'extreme depth' ),
			p( 'The surface: light, waves and birds.' ),
			headed( 3, 'Twilight', 'extreme depth' ),
			p( 'Below 200 metres there is hardly any light.' ),
			headed( 4, 'Midnight', 'extreme depth' ),
			p( 'Below 1,000 metres there is none.' ),
			headed( 5, 'The abyss', 'extreme depth' ),
			p( 'Below 4,000 metres the water is close to freezing.' ),
			headed( 6, 'The trenches', 'extreme depth' ),
			p( 'Almost 11,000 metres at the deepest point.' ),

			headed( 3, 'Folded, timed and counted', 'extreme' ),
			p( 'Subheadings stay folded under their heading, with the reading time and a bar of how much was read.' ),
			toc( 'dobra:folded', 'The whole page', {} ),
		],
	};

	const pages = {
		accordion: {
			title: 'Dobra Blocks: accordion examples',
			blocks: [
				intro,
				h( 2, 'Frequently asked questions' ),
				p( 'Four accordions with the Ocean theme, in a group: opening one closes the others. Change one of them and save it as a new theme: the others stay as they are.' ),
				p( 'A link can open one of them: <a href="#payment">see the payment methods</a>.' ),
				group( { oneAtATime: true },
				accordion( OCEAN, 'How long does delivery take?', [ p( 'Between two and four working days. Islands may take one more day.' ) ], {}, { initiallyOpen: true, headingLevel: 'h3' } ),
				accordion( OCEAN, 'Can I return a product?', [ p( 'Yes, for 30 days. You need:' ), ul( 'The order number', 'The original box', 'The reason for the return' ) ], {}, { headingLevel: 'h3' } ),
				accordion( OCEAN, 'Which payment methods do you accept?', [ p( 'Card, bank transfer and digital wallets.' ) ], {}, { headingLevel: 'h3', anchor: 'payment' } ),
				accordion( OCEAN, 'Is there a store I can visit?', [ p( 'This one uses the same theme with its own title color, set only in this block. It keeps that color even if the theme changes.' ) ], { 'title-color-background': '#1f7a4d', 'title-color-background-hover': '#17603c', 'title-icon-color': '#ffe08a' }, { headingLevel: 'h3' } ) ),

				h( 2, 'A house in the country' ),
				p( 'Serif letters, a warm palette and a title size for each device: 22px on computers, 20px on tablets and 17px on phones.' ),
				accordion( TERRACOTTA, 'Rooms', [ p( 'Three rooms with a view of the olive trees.' ), ul( '<strong>Olive</strong>: double bed, private bathroom', '<strong>Cork oak</strong>: two single beds', '<strong>Stone</strong>: double bed and fireplace' ) ], {}, { initiallyOpen: true } ),
				accordion( TERRACOTTA, 'How to get there', [ p( 'An hour and a half by car from the airport. The last two kilometres are a dirt road.' ) ] ),

				h( 2, 'Technical help, level by level' ),
				p( 'Accordions inside accordions. Each level opens and closes on its own.' ),
				accordion( NIGHT, 'The device does not turn on', [
					p( 'Start with the simplest cause.' ),
					accordion( NIGHT, 'The light is off', [
						p( 'Try another socket.' ),
						accordion( NIGHT, 'It is still off', [ p( 'Replace the cable. If nothing changes, contact support.' ) ] ),
					] ),
					accordion( NIGHT, 'The light blinks', [ p( 'Hold the button for ten seconds.' ) ] ),
				], {}, { initiallyOpen: true } ),

				h( 2, 'Only lines' ),
				p( 'No boxes or shadows, and a different icon for open and closed. The group numbers them and has a button that opens them all.' ),
				group( { oneAtATime: false, showToggleAll: true, numbering: 'decimal' },
				accordion( MINIMAL, 'What we do', [ p( 'Small websites that load fast.' ) ] ),
				accordion( MINIMAL, 'How we work', [ p( 'One person follows the project from start to finish.' ) ] ),
				accordion( MINIMAL, 'What it costs', [ p( 'You get a fixed price before we start.' ) ] ) ),

				h( 2, 'Shaped by hand' ),
				p( 'No theme: every border, corner and space was set in this block.' ),
				accordion( null, 'A color on each side', [ p( 'Two round corners, a dashed line and more space inside.' ) ], { ...box( 'block-box-border-width', '4px' ), 'block-box-border-color-top': '#b3261e', 'block-box-border-color-right': '#1f7a4d', 'block-box-border-color-bottom': '#0b4f6c', 'block-box-border-color-left': '#e0a100', 'block-box-border-radius-top-left': '24px', 'block-box-border-radius-bottom-right': '24px', ...box( 'content-box-padding', '28px' ), 'divider-border-border-width-top': '2px', 'divider-border-border-style-top': 'dashed', 'divider-border-border-color-top': '#e0a100', titleAlignment: 'center', 'title-typography-text-transform': 'uppercase', 'title-typography-letter-spacing': '2px' }, { initiallyOpen: true } ),

				h( 2, 'With tabs inside' ),
				accordion( OCEAN, 'Opening hours', [ tabs( OCEAN, [ tab( 'Summer', p( 'Every day, from 9 am to 8 pm.' ) ), tab( 'Winter', p( 'Tuesday to Sunday, from 10 am to 5 pm.' ) ) ] ) ], {}, { initiallyOpen: true } ),
				...everyday.accordion,
				...extremes.accordion,
			],
		},
		tabs: {
			title: 'Dobra Blocks: tabs examples',
			blocks: [
				intro,
				h( 2, 'Compare plans' ),
				p( 'Each tab can have an icon and a badge of its own.' ),
				tabs( OCEAN, [
					withExtras( tab( 'Basic', p( 'To get started.' ), ul( 'One user', 'Email support' ) ), { icon: lib( 'lucide:User' ) } ),
					withExtras( tab( 'Team', p( 'For small groups.' ), ul( 'Ten users', 'Phone support', 'Weekly reports' ) ), { icon: lib( 'lucide:Users' ), badge: 'New' } ),
					withExtras( tab( 'Company', p( 'For those who need everything.' ), ul( 'Unlimited users', 'Your own manager' ) ), { icon: lib( 'lucide:Building2' ) } ),
				], { stretchButtonsToRow: true } ),

				h( 2, 'Three cities, side by side' ),
				p( 'Vertical tabs on the left, in a dark theme.' ),
				tabs( NIGHT, [
					tab( 'Lisboa', p( 'Seven hills, trams and the river Tagus.' ), ul( 'Best month: May', 'Stay: three days' ) ),
					tab( 'Porto', p( 'Port wine cellars and the Dom Luís bridge.' ), ul( 'Best month: June', 'Stay: two days' ) ),
					tab( 'Faro', p( 'The old town and the islands of Ria Formosa.' ), ul( 'Best month: September', 'Stay: two days' ) ),
				], {}, { orientation: 'vertical-left', headingLevel: 'h3' } ),

				h( 2, 'Opens without a click' ),
				p( 'Vertical tabs on the right. Move the mouse over the names.' ),
				tabs( TERRACOTTA, [
					tab( 'Starter', p( 'Pumpkin soup with toasted seeds.' ) ),
					tab( 'Main course', p( 'Roast cod with potatoes and olive oil.' ) ),
					tab( 'Dessert', p( 'Baked apple with cinnamon.' ) ),
				], {}, { orientation: 'vertical-right', activationMode: 'hover' } ),

				h( 2, 'A whole year in one row' ),
				p( 'When the names do not fit, arrows appear to scroll through them.' ),
				tabs( MINIMAL, [ 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December' ].map( ( month ) => tab( month, p( `What happened in ${ month }.` ) ) ) ),

				h( 2, 'Without boxes' ),
				p( 'Plain titles with a faint background that slides to the open tab and follows the mouse.' ),
				tabs( 'dobra:discreet', [ tab( 'Overview', p( 'What we do, in one sentence.' ) ), tab( 'Services', p( 'Three of them, and no more.' ) ), tab( 'Contacts', p( 'We reply within one day.' ) ) ] ),
				p( 'The same idea for a house in the country. Move the mouse over the names.' ),
				tabs( 'dobra:herdade', [ tab( 'The house', p( 'Six rooms, a long table and a fireplace.' ) ), tab( 'The garden', p( 'Olive trees, a tank to swim in and a lot of shade.' ) ), tab( 'Getting here', p( 'The last two kilometres are a dirt road.' ) ) ] ),

				h( 2, 'Blocks inside tabs' ),
				p( 'The first tab holds accordions and the second holds more tabs. The folder opens with its tab.' ),
				tabs( OCEAN, [
					tab( 'Questions', accordion( OCEAN, 'Do I need an account?', [ p( 'Only to see past orders.' ) ] ), accordion( TERRACOTTA, 'Do you send gifts?', [ p( 'Yes, wrapped and without the price.' ) ] ) ),
					tab( 'Contacts', tabs( MINIMAL, [ tab( 'Phone', p( 'Weekdays, from 9 am to 6 pm.' ) ), tab( 'Email', p( 'We reply within one day.' ) ) ] ) ),
				], { 'tab-icon-show': true, 'tab-icon-use-different-icons': true, 'tab-icon-source': lib( 'lucide:Folder' ), 'tab-icon-source-is-open': lib( 'lucide:FolderOpen' ), 'tab-icon-animation-rotation': '0deg', 'tab-icon-position': 'left', 'tab-icon-color': '#7fd6f5', 'tab-icon-color-is-open': '#0b4f6c' } ),

				h( 2, 'Shaped by hand' ),
				p( 'No theme: round buttons with a shadow, centered, and a line above the text.' ),
				tabs( null, [ tab( 'Morning', p( 'Coffee and the news.' ) ), tab( 'Afternoon', p( 'A walk by the sea.' ) ), tab( 'Evening', p( 'Dinner with friends.' ) ) ], { tabButtonBorderRadius: corners( 20 ), tabButtonShadow: shadow( 2, 6, 'rgba(0,0,0,0.25)' ), 'tab-button-color-background-active': '#1f7a4d', 'tab-button-color-text-active': '#ffffff', 'tab-icon-show': false, enableFocusBorder: false, enableTabsListContentBorder: true, tabsListContentBorderColor: '#1f7a4d', tabsListContentBorderWidth: 4, tabListAlignment: 'center', panelBorderWidth: 0 } ),
				...everyday.tabs,
				...extremes.tabs,
			],
		},
		toc: {
			title: 'Dobra Blocks: table of contents examples',
			blocks: [
				intro,
				p( 'The table of contents follows the headings of the page. Change a heading and it changes too. Below, the same page is listed in seventeen ways.' ),
				p( 'On a phone, the first one becomes a small bar that stays at the top, with the current section and a line that shows how much was read.' ),
				toc( OCEAN, 'On this page', { compactOnMobile: true, showProgress: true } ),

				h( 2, 'Before you travel', 'before' ),
				p( 'Two weeks before is enough for a short trip.' ),
				h( 3, 'Documents' ),
				p( 'Check the dates of your passport.' ),
				h( 4, 'Insurance' ),
				p( 'Keep the number on paper as well.' ),
				h( 3, 'Luggage' ),
				p( 'One small suitcase is easier on trains.' ),

				h( 2, 'Roman numbers and letters', 'numbers' ),
				p( 'Another theme, with its own numbers for each level.' ),
				toc( TERRACOTTA, 'Chapters', { excludeClasses: 'extreme' }, { filterMode: 'Exclude by class' } ),
				h( 3, 'Where to sleep' ),
				p( 'Near a station you save time every day.' ),
				h( 3, 'Where to eat' ),
				p( 'Look for menus in one language only.' ),

				h( 2, 'Closed at first', 'closed' ),
				p( 'It takes one line until someone opens it, and closes again after a click on a heading.' ),
				toc( NIGHT, 'Show the contents', { clickBehavior: 'navigate-and-collapse', excludeClasses: 'extreme' }, { initiallyCollapsed: true, filterMode: 'Exclude by class' } ),

				h( 2, 'Only the main headings', 'main' ),
				p( 'No box, no numbers and always open. One entry is hidden and another has a shorter text than its heading.' ),
				toc( MINIMAL, 'Summary', { includeH3: false, includeH4: false, includeH5: false, includeH6: false, excludeClasses: 'extreme' }, { isCollapsible: false, filterMode: 'Exclude by class', tocEdits: { texts: { colors: 'Colors' }, hidden: [ 'closed' ] } } ),

				h( 2, 'A color for each level', 'colors' ),
				p( 'No theme: colors, sizes and spaces were set in this block. It also lists the titles of the accordion and tabs below.' ),
				toc( null, 'Detailed contents', { unifiedLinkColors: false, 'h2-color-text': '#8a3b12', 'h2-color-text-visited': '#8a3b12', 'h3-color-text': '#1f7a4d', 'h3-color-text-visited': '#1f7a4d', 'h4-color-text': '#5b3fa0', 'h4-color-text-visited': '#5b3fa0', h2FontSize: '18px', h3FontSize: '15px', h3FontStyle: 'italic', h4FontSize: '13px', levelIndent: '2rem', itemSpacing: '4px', blockBorderRadius: { ...corners( 16 ), unit: 'px' } , excludeClasses: 'extreme' }, { tocWidth: '80%', filterMode: 'Exclude by class' } ),
				accordion( OCEAN, 'What if I miss the train?', [ p( 'Ask for the next one at the ticket office.' ) ], {}, { headingLevel: 'h3' } ),
				tabs( OCEAN, [ tab( 'By train', p( 'Arrive ten minutes early.' ) ), tab( 'By plane', p( 'Arrive two hours early.' ) ) ], {}, { headingLevel: 'h3' } ),
				...everyday.toc,
				...extremes.toc,
			],
		},
	};
	// A text changed here is also changed in dobra_blocks_get_example_samples()
	const samples = {
		accordion: [ accordion( '', 'When do you open?', [ p( 'From Monday to Friday, from 9 to 18.' ) ], {}, { initiallyOpen: true } ) ],
		tabs: [ tabs( '', [ tab( 'Before', p( 'Bring your documents.' ) ), tab( 'During', p( 'It takes half an hour.' ) ), tab( 'After', p( 'We send you the results.' ) ) ] ) ],
		toc: [ toc( '', 'On this page' ), h( 2, 'Before the visit' ), h( 3, 'Documents' ), h( 2, 'On the day' ) ],
	};
	return { pages, samples };
}

/**
 * Draw a page in the editor
 *
 * @param {Array} blocks Definitions from getExamples().
 * @return {Promise<Object>} { content, problems }
 */
async function drawPage( blocks ) {
	const problems = [];
	const make = ( [ name, attributes, inner ] ) => {
		const known = wp.blocks.getBlockType( name ).attributes;
		for ( const [ attribute, value ] of Object.entries( attributes ) ) {
			const type = Array.isArray( value ) ? 'array' : typeof value;
			if ( name.startsWith( 'dobra-blocks/' ) && ! [].concat( known[ attribute ]?.type ).includes( type ) ) {
				problems.push( `${ name } does not take ${ attribute } as ${ type }` );
			}
		}
		return wp.blocks.createBlock( name, attributes, inner.map( make ) );
	};
	wp.data.dispatch( 'core/block-editor' ).resetBlocks( blocks.map( make ) );
	// The blocks give themselves ids and read the headings of the page
	await new Promise( ( resolve ) => setTimeout( resolve, 6000 ) );
	return { content: wp.data.select( 'core/editor' ).getEditedPostContent(), problems };
}

const browser = await chromium.launch( { executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: [ '--no-sandbox' ] } );
const context = await browser.newContext();
context.setDefaultTimeout( 30000 );
const login = await context.newPage();
await login.goto( `${ BASE }/wp-login.php` );
await login.fill( '#user_login', process.env.WP_USER || 'admin' );
await login.fill( '#user_pass', process.env.WP_PASS || 'admin' );
await Promise.all( [ login.waitForURL( /wp-admin/ ), login.click( '#wp-submit' ) ] );

fs.mkdirSync( TARGET, { recursive: true } );
const draw = async ( type, blocks, themes ) => {
	const page = await context.newPage();
	await page.goto( `${ BASE }/wp-admin/post-new.php?post_type=page` );
	await page.waitForFunction( () => window.wp?.blocks?.getBlockType( 'dobra-blocks/toc' ) );
	await page.waitForTimeout( 1500 );
	const { content, problems } = await page.evaluate( drawPage, blocks );
	if ( problems.length || ! themes.every( ( name ) => content.includes( `"currentTheme":"${ name }"` ) ) ) {
		throw new Error( `${ type }: ${ problems.join( ', ' ) || 'a theme is missing' }` );
	}
	await page.close();
	// Pictures of the plugin have the address of the site that shows them
	return content.replace( /https?:[^"'()]*\/dobra-blocks\/images\//g, '%images%/' );
};
const write = ( name, data ) => {
	fs.writeFileSync( path.join( TARGET, `${ name }.json` ), JSON.stringify( data, null, '\t' ) + '\n' );
	console.log( `✅ examples/${ name }.json` );
};

// The look of WordPress and the one blocks start with, only listed for the blocks of WordPress
const shown = ( type ) => Object.keys( THEMES[ type ] ).filter( ( name ) => ! [ 'dobra:plain', 'dobra:default' ].includes( name ) );

const examples = getExamples( THEMES );
const result = {};
for ( const [ type, { title, blocks } ] of Object.entries( examples.pages ) ) {
	result[ type ] = { title, content: await draw( type, blocks, shown( type ) ) };
}
write( 'pages', result );
const samples = {};
for ( const [ type, blocks ] of Object.entries( examples.samples ) ) {
	samples[ type ] = await draw( type, blocks, [] );
}
write( 'samples', samples );
await browser.close();
