/**
 * Theme of a block
 *
 * Choosing a theme is all most people see here. The buttons only show while the block has
 * changes of its own: keep them as a new theme, bring them to the theme, or drop them.
 * Renaming, deleting, exporting and importing are in the themes screen (shared/themes-screen).
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { SelectControl, Button, Modal, Notice, TextControl } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { select } from '@wordpress/data';
import apiFetch from '@wordpress/api-fetch';
import { HStack, VStack } from '../editor/native';
import { getEditorSettings } from '../editor/settings';
import { getUsageText } from '../utils/theme-text';

const CUSTOMIZED = '::customized';

// Without a theme, WordPress's own blocks look like WordPress
export const getThemeLabel = ( themes, id ) =>
	id
		? themes[ id ]?.label || id
		: themes[ 'dobra:plain' ]?.label || __( 'Default', 'dobra-blocks' );

/**
 * Options of the list, with the customized look of each theme next to it
 *
 * @param {Object}   props
 * @param {string[]} props.ids          Theme ids
 * @param {Object}   props.themes       All themes
 * @param {Object}   props.sessionCache Customized looks of this session, by theme
 * @return {Array} Options
 */
const ThemeOptions = ( { ids, themes, sessionCache } ) =>
	ids.flatMap( ( id ) => [
		<option key={ id } value={ id }>
			{ getThemeLabel( themes, id ) }
		</option>,
		sessionCache[ id ] && (
			<option key={ id + CUSTOMIZED } value={ id + CUSTOMIZED }>
				{
					/* translators: %s: Theme name */
					sprintf( __( '%s (customized)', 'dobra-blocks' ), getThemeLabel( themes, id ) )
				}
			</option>
		),
	] );

/**
 * Form in a window that stays open, with the reason, when the server refuses
 *
 * @param {Object}   props
 * @param {string}   props.title      Title
 * @param {string}   props.button     Text of the button
 * @param {boolean}  props.isDisabled Not ready to send
 * @param {Function} props.onSubmit   Async action
 * @param {Function} props.onClose    Closes the window
 * @param {Element}  props.children   Content
 */
export function FormModal( { title, button, isDisabled, isDestructive, onSubmit, onClose, children } ) {
	const [ isBusy, setIsBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const submit = async ( event ) => {
		event.preventDefault();
		if ( isBusy || isDisabled ) {
			return;
		}
		setIsBusy( true );
		setError( '' );
		try {
			await onSubmit();
			onClose();
		} catch ( problem ) {
			setError( problem?.message || __( 'The theme could not be saved.', 'dobra-blocks' ) );
			setIsBusy( false );
		}
	};
	return (
		<Modal title={ title } onRequestClose={ onClose } className="dobra-blocks-modal">
			<form onSubmit={ submit }>
				<VStack spacing={ 4 }>
					{ error && (
						<Notice status="error" isDismissible={ false }>
							{ error }
						</Notice>
					) }
					{ children }
					<HStack justify="flex-end">
						<Button variant="tertiary" onClick={ onClose }>
							{ __( 'Cancel', 'dobra-blocks' ) }
						</Button>
						<Button
							type="submit"
							variant="primary"
							isDestructive={ isDestructive }
							isBusy={ isBusy }
							disabled={ isDisabled }
						>
							{ button }
						</Button>
					</HStack>
				</VStack>
			</form>
		</Modal>
	);
}

function SaveModal( { onSave, onClose } ) {
	const [ name, setName ] = useState( '' );
	return (
		<FormModal
			title={ __( 'Save as new theme', 'dobra-blocks' ) }
			button={ __( 'Save theme', 'dobra-blocks' ) }
			isDisabled={ ! name.trim() }
			onSubmit={ () => onSave( name.trim() ) }
			onClose={ onClose }
		>
			<TextControl
				label={ __( 'Theme name', 'dobra-blocks' ) }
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

function UpdateModal( { blockType, theme, onUpdate, onClose } ) {
	const [ usage, setUsage ] = useState( null );
	useEffect( () => {
		const post = select( 'core/editor' )?.getCurrentPostId();
		const query = Number.isInteger( post ) ? `?post=${ post }` : '';
		apiFetch( {
			path: `/dobra-blocks/v1/themes/${ blockType }/${ encodeURIComponent( theme ) }/usage${ query }`,
		} )
			.then( setUsage )
			.catch( () => setUsage( {} ) );
	}, [ blockType, theme ] );

	let text = __( 'Checking which pages use this theme…', 'dobra-blocks' );
	if ( usage ) {
		const places = getUsageText( usage.pages, usage.shared );
		if ( usage.pages === undefined ) {
			text = __( 'Every page that uses this theme changes.', 'dobra-blocks' );
		} else if ( places ) {
			text = sprintf(
				/* translators: %s: Such as "3 pages and 1 pattern or template" */
				__( 'Besides this page, %s with this theme will change.', 'dobra-blocks' ),
				places
			);
		} else {
			text = __( 'No other page uses this theme.', 'dobra-blocks' );
		}
	}
	return (
		<FormModal
			/* translators: %s: Theme name */
			title={ sprintf( __( 'Update “%s”?', 'dobra-blocks' ), theme ) }
			button={ __( 'Update theme', 'dobra-blocks' ) }
			isDisabled={ ! usage }
			onSubmit={ onUpdate }
			onClose={ onClose }
		>
			<p className="dobra-blocks-modal__text">
				<strong>{ text }</strong>
			</p>
			<p className="dobra-blocks-modal__text">
				{ __(
					'Visitors see the new look right away. Changes made in a single block stay on top of the theme.',
					'dobra-blocks'
				) }
			</p>
		</FormModal>
	);
}

/**
 * @param {Object}   props
 * @param {string}   props.blockType     Block type: 'accordion', 'tabs', or 'toc'
 * @param {string}   props.currentTheme  Theme id, empty for the default look
 * @param {boolean}  props.isCustomized  Whether the block has changes of its own
 * @param {Object}   props.themes        Themes by id
 * @param {boolean}  props.themesLoaded  Whether they were loaded
 * @param {Object}   props.sessionCache  Customized looks of this session, by theme
 * @param {Function} props.onThemeChange Called with the theme and whether to use its customized look
 * @param {Function} props.onSaveNew     Creates a theme
 * @param {Function} props.onUpdate      Updates the current theme
 * @param {Function} props.onReset       Drops the changes of the block
 */
export function ThemeSelector( {
	blockType,
	currentTheme = '',
	isCustomized,
	themes,
	themesLoaded,
	sessionCache,
	onThemeChange,
	onSaveNew,
	onUpdate,
	onReset,
} ) {
	const [ openModal, setOpenModal ] = useState( null );
	const closeModal = () => setOpenModal( null );
	// Only for who can manage themes
	const { themesUrl, settingsUrl } = getEditorSettings();
	const ids = Object.keys( themes );
	const own = ids.filter( ( id ) => ! themes[ id ].builtIn );
	// Hidden in the themes screen, but a block that uses one still shows its name
	const builtIn = ids.filter(
		( id ) => themes[ id ].builtIn && ! themes[ id ].plain && ( ! themes[ id ].hidden || id === currentTheme )
	);
	const basic = builtIn.filter( ( id ) => ! themes[ id ].gallery );
	const gallery = builtIn.filter( ( id ) => themes[ id ].gallery );
	const canUpdate = own.includes( currentTheme );

	return (
		<div className="theme-selector">
			<SelectControl
				label={ __( 'Theme', 'dobra-blocks' ) }
				value={ currentTheme + ( isCustomized ? CUSTOMIZED : '' ) }
				onChange={ ( value ) =>
					onThemeChange( value.replace( CUSTOMIZED, '' ), value.endsWith( CUSTOMIZED ) )
				}
				disabled={ ! themesLoaded }
				__next40pxDefaultSize
				__nextHasNoMarginBottom
			>
				{ own.length > 0 && (
					<optgroup label={ __( 'My themes', 'dobra-blocks' ) }>
						<ThemeOptions ids={ own } themes={ themes } sessionCache={ sessionCache } />
					</optgroup>
				) }
				<optgroup label={ __( 'Included in the plugin', 'dobra-blocks' ) }>
					<ThemeOptions ids={ [ '', ...basic ] } themes={ themes } sessionCache={ sessionCache } />
				</optgroup>
				{ gallery.length > 0 && (
					<optgroup label={ __( 'Gallery', 'dobra-blocks' ) }>
						<ThemeOptions ids={ gallery } themes={ themes } sessionCache={ sessionCache } />
					</optgroup>
				) }
			</SelectControl>

			{ isCustomized && (
				<VStack className="theme-actions" spacing={ 2 }>
					<p className="dobra-blocks-help">
						{ __( 'Your changes are only in this block.', 'dobra-blocks' ) }{ ' ' }
						<Button variant="link" onClick={ onReset }>
							{ __( 'Back to the theme', 'dobra-blocks' ) }
						</Button>
					</p>
					{ themesUrl && (
						<Button variant="primary" onClick={ () => setOpenModal( 'save' ) }>
							{ __( 'Save as new theme', 'dobra-blocks' ) }
						</Button>
					) }
					{ themesUrl && canUpdate && (
						<Button variant="secondary" onClick={ () => setOpenModal( 'update' ) }>
							{
								/* translators: %s: Theme name */
								sprintf( __( 'Update “%s”', 'dobra-blocks' ), currentTheme )
							}
						</Button>
					) }
				</VStack>
			) }

			{ themesUrl && (
				<Button className="theme-manage" variant="link" href={ themesUrl } target="_blank">
					{ __( 'Manage themes', 'dobra-blocks' ) }
				</Button>
			) }
			{ settingsUrl && (
				<Button className="theme-manage" variant="link" href={ settingsUrl } target="_blank">
					{ __( 'Settings for the whole site', 'dobra-blocks' ) }
				</Button>
			) }

			{ openModal === 'save' && <SaveModal onSave={ onSaveNew } onClose={ closeModal } /> }
			{ openModal === 'update' && (
				<UpdateModal
					blockType={ blockType }
					theme={ currentTheme }
					onUpdate={ onUpdate }
					onClose={ closeModal }
				/>
			) }
		</div>
	);
}
