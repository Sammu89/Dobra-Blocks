/**
 * Appearance > Dobra themes
 *
 * Where themes are renamed, deleted, recovered, exported and imported, and where the ones of
 * the plugin are taken out of the lists. How a theme looks is
 * changed in a block of a page, never here.
 *
 * @package
 * @since 1.0.0
 */

import '../utils/report-errors';
import domReady from '@wordpress/dom-ready';
import { __, _n, sprintf } from '@wordpress/i18n';
import { createRoot, useCallback, useEffect, useState } from '@wordpress/element';
import {
	Button,
	Dropdown,
	DropdownMenu,
	FormFileUpload,
	Notice,
	SelectControl,
	Spinner,
	TabPanel,
	TextControl,
	ToggleControl,
	VisuallyHidden,
} from '@wordpress/components';
import apiFetch from '@wordpress/api-fetch';
import { moreVertical } from '@wordpress/icons';
import { FormModal } from '../components/ThemeSelector';
import { getEditorSettings } from '../editor/settings';
import { getUsageText } from '../utils/theme-text';
import { downloadTheme, readThemeFile } from './files';
import { Preview } from './Preview';
import './screen.scss';

const API = '/dobra-blocks/v1';
const getPath = ( blockType, { name }, action = '' ) =>
	`${ API }/themes/${ blockType }/${ encodeURIComponent( name ) }${ action }`;

// What a block without a theme looks like. The accordion and tabs of WordPress keep its look.
const getDefaultTheme = ( blockType ) => ( {
	name: '',
	label:
		getEditorSettings().edition === 'native' && blockType !== 'toc'
			? __( 'WordPress', 'dobra-blocks' )
			: __( 'Default', 'dobra-blocks' ),
	builtIn: true,
} );

function Usage( { theme: { pageCount = 0, pages = [], shared = 0 } } ) {
	const text = getUsageText( pageCount, shared );
	if ( ! text ) {
		return <p className="dobra-themes__usage">{ __( 'Not used yet', 'dobra-blocks' ) }</p>;
	}
	/* translators: %s: Such as "3 pages" */
	const label = sprintf( __( 'In %s', 'dobra-blocks' ), text );
	return (
		<p className="dobra-themes__usage">
			{ pageCount === 0 ? (
				label
			) : (
				<Dropdown
					renderToggle={ ( { isOpen, onToggle } ) => (
						<Button variant="link" onClick={ onToggle } aria-expanded={ isOpen }>
							{ label }
						</Button>
					) }
					renderContent={ () => (
						<ul className="dobra-themes__pages">
							{ pages.map( ( { title, link }, index ) => (
								<li key={ index }>{ link ? <a href={ link }>{ title }</a> : title }</li>
							) ) }
							{ pageCount > pages.length && (
								<li>
									{ sprintf(
										/* translators: %d: Number of pages */
										_n( 'and %d more', 'and %d more', pageCount - pages.length, 'dobra-blocks' ),
										pageCount - pages.length
									) }
								</li>
							) }
						</ul>
					) }
				/>
			) }
		</p>
	);
}

function Card( { blockType, theme, menu, onToggle } ) {
	return (
		<li className={ `dobra-themes__card${ theme.hidden ? ' is-hidden' : '' }` }>
			<Preview blockType={ blockType } theme={ theme } />
			<div className="dobra-themes__info">
				<div>
					<h3>{ theme.label }</h3>
					{ theme.name !== '' && <Usage theme={ theme } /> }
				</div>
				{ menu && (
					<DropdownMenu
						icon={ moreVertical }
						/* translators: %s: Theme name */
						label={ sprintf( __( 'Actions for “%s”', 'dobra-blocks' ), theme.label ) }
						controls={ menu }
					/>
				) }
			</div>
			{ onToggle && (
				<div className="dobra-themes__toggle">
					<ToggleControl
						label={
							<>
								{ __( 'Show in the theme list', 'dobra-blocks' ) }
								<VisuallyHidden>{ `: ${ theme.label }` }</VisuallyHidden>
							</>
						}
						checked={ ! theme.hidden }
						onChange={ ( isShown ) => onToggle( [ theme.name ], ! isShown ) }
						__nextHasNoMarginBottom
					/>
				</div>
			) }
		</li>
	);
}

function RenameModal( { theme, onRename, onClose } ) {
	const [ name, setName ] = useState( theme.name );
	return (
		<FormModal
			/* translators: %s: Theme name */
			title={ sprintf( __( 'Rename “%s”', 'dobra-blocks' ), theme.name ) }
			button={ __( 'Rename', 'dobra-blocks' ) }
			isDisabled={ ! name.trim() || name.trim() === theme.name }
			onSubmit={ () => onRename( name.trim() ) }
			onClose={ onClose }
		>
			<TextControl
				label={ __( 'Theme name', 'dobra-blocks' ) }
				help={ __( 'The pages that use the theme keep it.', 'dobra-blocks' ) }
				value={ name }
				onChange={ setName }
				// eslint-disable-next-line jsx-a11y/no-autofocus -- the only field of a window the person opened
				autoFocus
				maxLength={ 50 }
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/>
		</FormModal>
	);
}

function DeleteModal( { blockType, theme, themes, onDelete, onClose } ) {
	const [ replacement, setReplacement ] = useState( '' );
	const usage = getUsageText( theme.pageCount, theme.shared );
	return (
		<FormModal
			/* translators: %s: Theme name */
			title={ sprintf( __( 'Delete “%s”?', 'dobra-blocks' ), theme.name ) }
			button={ __( 'Delete', 'dobra-blocks' ) }
			isDestructive
			onSubmit={ () => onDelete( replacement ) }
			onClose={ onClose }
		>
			<p className="dobra-blocks-modal__text">
				<strong>
					{ usage
						? /* translators: %s: Such as "3 pages" */
						  sprintf( __( 'This theme is in %s.', 'dobra-blocks' ), usage )
						: __( 'No page uses this theme.', 'dobra-blocks' ) }
				</strong>
			</p>
			{ usage && (
				<SelectControl
					label={ __( 'Its blocks change to', 'dobra-blocks' ) }
					value={ replacement }
					options={ [ getDefaultTheme( blockType ), ...themes.filter( ( { name, hidden } ) => name !== theme.name && ! hidden ) ].map(
						( { name, label } ) => ( { value: name, label } )
					) }
					onChange={ setReplacement }
					__nextHasNoMarginBottom
					__next40pxDefaultSize
				/>
			) }
			<p className="dobra-blocks-modal__text">
				{ __( 'You can recover it for 30 days.', 'dobra-blocks' ) }
			</p>
		</FormModal>
	);
}

function BlockThemes( { blockType, themes, deleted, run, openModal, setHidden } ) {
	const own = themes.filter( ( { builtIn } ) => ! builtIn );
	const basic = themes.filter( ( theme ) => theme.builtIn && ! theme.gallery && ! theme.plain );
	const gallery = themes.filter( ( theme ) => theme.gallery && ! theme.plain );
	const setGallery = ( hidden ) => setHidden( blockType, gallery.map( ( { name } ) => name ), hidden );
	const onToggle = ( names, hidden ) => setHidden( blockType, names, hidden );
	const getMenu = ( theme ) => [
		[
			{
				title: __( 'Rename', 'dobra-blocks' ),
				onClick: () => openModal( { type: 'rename', blockType, theme } ),
			},
			{
				title: __( 'Export', 'dobra-blocks' ),
				onClick: () => downloadTheme( blockType, theme ),
			},
			theme.previous && {
				title: __( 'Undo the last update', 'dobra-blocks' ),
				onClick: () =>
					run(
						{ path: getPath( blockType, theme ), method: 'PUT', data: { values: theme.previous } },
						/* translators: %s: Theme name */
						sprintf( __( '“%s” looks as it did before.', 'dobra-blocks' ), theme.name )
					),
			},
		].filter( Boolean ),
		[
			{
				title: __( 'Delete', 'dobra-blocks' ),
				onClick: () => openModal( { type: 'delete', blockType, theme } ),
			},
		],
	];
	return (
		<>
			<h2>{ __( 'My themes', 'dobra-blocks' ) }</h2>
			<p>
				{ __(
					'To create a theme, change a block in a page and choose “Save as new theme”.',
					'dobra-blocks'
				) }
			</p>
			{ own.length > 0 && (
				<ul className="dobra-themes__grid is-own">
					{ own.map( ( theme ) => (
						<Card key={ theme.name } blockType={ blockType } theme={ theme } menu={ getMenu( theme ) } />
					) ) }
				</ul>
			) }

			<h2>{ __( 'Included in the plugin', 'dobra-blocks' ) }</h2>
			<p>
				{ __(
					'These never change. Use them as they are or as the start of a new theme.',
					'dobra-blocks'
				) }
			</p>
			<ul className="dobra-themes__grid">
				<Card blockType={ blockType } theme={ getDefaultTheme( blockType ) } />
				{ basic.map( ( theme ) => (
					<Card key={ theme.name } blockType={ blockType } theme={ theme } onToggle={ onToggle } />
				) ) }
			</ul>

			<h2>{ __( 'Gallery', 'dobra-blocks' ) }</h2>
			<p>
				{ __(
					'Bold looks that show how far the options go. Hide the ones you do not want in the theme list of the block: the pages that use them do not change.',
					'dobra-blocks'
				) }
			</p>
			<div className="dobra-themes__all">
				<Button
					variant="secondary"
					size="compact"
					disabled={ gallery.every( ( { hidden } ) => hidden ) }
					onClick={ () => setGallery( true ) }
				>
					{ __( 'Hide the whole gallery', 'dobra-blocks' ) }
				</Button>
				<Button
					variant="secondary"
					size="compact"
					disabled={ gallery.every( ( { hidden } ) => ! hidden ) }
					onClick={ () => setGallery( false ) }
				>
					{ __( 'Show the whole gallery', 'dobra-blocks' ) }
				</Button>
			</div>
			<ul className="dobra-themes__grid is-gallery">
				{ gallery.map( ( theme ) => (
					<Card key={ theme.name } blockType={ blockType } theme={ theme } onToggle={ onToggle } />
				) ) }
			</ul>

			{ deleted.length > 0 && (
				<>
					<h2>{ __( 'Deleted', 'dobra-blocks' ) }</h2>
					<ul className="dobra-themes__deleted">
						{ deleted.map( ( theme ) => (
							<li key={ theme.name }>
								<span>
									<strong>{ theme.name }</strong>{ ' ' }
									{
										/* translators: %s: Date */
										sprintf( __( 'can be recovered until %s', 'dobra-blocks' ), theme.until )
									}
								</span>
								<Button
									variant="secondary"
									size="small"
									onClick={ () =>
										run(
											{ path: getPath( blockType, theme, '/restore' ), method: 'POST' },
											/* translators: %s: Theme name */
											sprintf( __( '“%s” is back.', 'dobra-blocks' ), theme.name )
										)
									}
								>
									{ __( 'Recover', 'dobra-blocks' ) }
								</Button>
							</li>
						) ) }
					</ul>
				</>
			) }
		</>
	);
}

// What the person needs to know after importing a file
function getImportText( { theme, skipped, fonts } ) {
	return [
		/* translators: %s: Theme name */
		sprintf( __( 'Imported “%s”.', 'dobra-blocks' ), theme.name ),
		fonts.length > 0 &&
			sprintf(
				/* translators: %s: Font names */
				__( 'This site does not have the font %s, so the theme uses the font of the site.', 'dobra-blocks' ),
				fonts.join( ', ' )
			),
		skipped > 0 &&
			sprintf(
				/* translators: %d: Number of options */
				_n(
					'%d option was left out because it is not safe or does not exist in this version.',
					'%d options were left out because they are not safe or do not exist in this version.',
					skipped,
					'dobra-blocks'
				),
				skipped
			),
	]
		.filter( Boolean )
		.join( ' ' );
}

function Screen() {
	const [ blocks, setBlocks ] = useState( null );
	const [ notices, setNotices ] = useState( [] );
	const [ modal, setModal ] = useState( null );
	// Set by an import, to show the block the theme is for
	const [ shown, setShown ] = useState( { tab: 'accordion' } );
	const [ isImporting, setIsImporting ] = useState( false );

	const load = useCallback( async () => {
		try {
			setBlocks( await apiFetch( { path: `${ API }/theme-screen` } ) );
		} catch ( { message } ) {
			setNotices( [ { status: 'error', text: message } ] );
		}
	}, [] );
	useEffect( () => {
		load();
	}, [ load ] );

	const change = async ( request, text ) => {
		await apiFetch( request );
		setNotices( [ { status: 'success', text } ] );
		await load();
	};
	const run = ( request, text ) =>
		change( request, text ).catch( ( { message } ) =>
			setNotices( [ { status: 'error', text: message } ] )
		);

	// The switch moves at once, and goes back if the server refuses
	const setHidden = async ( blockType, names, hidden ) => {
		setNotices( [] );
		setBlocks( ( before ) => ( {
			...before,
			[ blockType ]: {
				...before[ blockType ],
				themes: before[ blockType ].themes.map( ( theme ) =>
					names.includes( theme.name ) ? { ...theme, hidden } : theme
				),
			},
		} ) );
		try {
			await apiFetch( {
				path: `${ API }/hidden-themes/${ blockType }`,
				method: 'POST',
				data: { names, hidden },
			} );
		} catch ( { message } ) {
			await load();
			setNotices( [ { status: 'error', text: message } ] );
		}
	};

	const importFiles = async ( files ) => {
		setIsImporting( true );
		const results = [];
		for ( const file of files ) {
			try {
				const result = await apiFetch( {
					path: `${ API }/themes/import`,
					method: 'POST',
					data: { file: await readThemeFile( file ) },
				} );
				results.push( {
					status: result.fonts.length || result.skipped ? 'warning' : 'success',
					text: getImportText( result ),
				} );
				setShown( { tab: result.blockType, time: Date.now() } );
			} catch ( { message } ) {
				results.push( { status: 'error', text: `${ file.name }: ${ message }` } );
			}
		}
		setNotices( results );
		await load();
		setIsImporting( false );
	};

	return (
		<div className="dobra-themes">
			<header className="dobra-themes__header">
				<h1>{ __( 'Dobra themes', 'dobra-blocks' ) }</h1>
				<FormFileUpload
					accept=".json,application/json"
					multiple
					onChange={ ( event ) => {
						const files = [ ...event.target.files ];
						event.target.value = ''; // The same file can be chosen again
						importFiles( files );
					} }
					render={ ( { openFileDialog } ) => (
						<Button variant="secondary" onClick={ openFileDialog } isBusy={ isImporting }>
							{ __( 'Import themes', 'dobra-blocks' ) }
						</Button>
					) }
				/>
			</header>

			{ notices.map( ( { status, text } ) => (
				<Notice key={ text } status={ status } onRemove={ () => setNotices( [] ) }>
					{ text }
				</Notice>
			) ) }

			{ ! blocks && notices.length === 0 && <Spinner /> }
			{ blocks && (
				<TabPanel
					key={ shown.time }
					initialTabName={ shown.tab }
					tabs={ [
						{ name: 'accordion', title: __( 'Accordion', 'dobra-blocks' ) },
						{ name: 'tabs', title: __( 'Tabs', 'dobra-blocks' ) },
						{ name: 'toc', title: __( 'Table of Contents', 'dobra-blocks' ) },
					] }
				>
					{ ( { name } ) => (
						<BlockThemes
							blockType={ name }
							{ ...blocks[ name ] }
							run={ run }
							openModal={ setModal }
							setHidden={ setHidden }
						/>
					) }
				</TabPanel>
			) }

			{ modal?.type === 'rename' && (
				<RenameModal
					theme={ modal.theme }
					onClose={ () => setModal( null ) }
					onRename={ ( newName ) =>
						change(
							{
								path: getPath( modal.blockType, modal.theme, '/rename' ),
								method: 'POST',
								data: { newName },
							},
							/* translators: %s: Theme name */
							sprintf( __( 'The theme is now called “%s”.', 'dobra-blocks' ), newName )
						)
					}
				/>
			) }
			{ modal?.type === 'delete' && (
				<DeleteModal
					blockType={ modal.blockType }
					theme={ modal.theme }
					themes={ blocks[ modal.blockType ].themes }
					onClose={ () => setModal( null ) }
					onDelete={ ( replacement ) =>
						change(
							{
								path: getPath( modal.blockType, modal.theme ),
								method: 'DELETE',
								data: { replacement },
							},
							/* translators: %s: Theme name */
							sprintf( __( '“%s” was deleted. You can recover it below.', 'dobra-blocks' ), modal.theme.name )
						)
					}
				/>
			) }
		</div>
	);
}

domReady( () => {
	const root = document.getElementById( 'dobra-blocks-themes' );
	if ( root ) {
		createRoot( root ).render( <Screen /> );
	}
} );
