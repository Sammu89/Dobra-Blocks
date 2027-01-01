/**
 * Look of an enhanced block in the editor, and what the sidebar can do to it
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useMemo, useReducer } from '@wordpress/element';
import { useDispatch, useRegistry, useSelect } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { store as noticesStore } from '@wordpress/notices';
import { STORE_NAME } from '@shared/data';
import { calculateDeltas } from '@shared/utils/delta-calculator';
import { getDefaults, getUnthemedNames, isSame } from '@shared/utils/schema';
import {
	BLOCK_TYPES,
	clearNativeOptions,
	getLook,
	getNativeTwins,
	isEnhanced,
	keepUnthemed,
	mergeOptions,
	PLAIN_THEME,
	readNativeOptions,
} from './look';
import { SCHEMAS } from './schemas';

const ROOTS = Object.keys( BLOCK_TYPES );

/**
 * The accordion or tabs a block is part of
 *
 * @param {Object} editor   Selectors of the block editor
 * @param {string} clientId Any of its blocks, or itself
 * @return {string|undefined} Client id
 */
export function findRoot( editor, clientId ) {
	let id = clientId;
	while ( id && ! ROOTS.includes( editor.getBlockName( id ) ) ) {
		id = editor.getBlockRootClientId( id );
	}
	return id || undefined;
}

const findChild = ( editor, clientId, name ) =>
	editor.getBlockOrder( clientId ).find( ( id ) => editor.getBlockName( id ) === name );

const NATIVE_PARTS = { 'core/tab-list': 'list', 'core/tab-panels': 'panels' };

/**
 * @param {string} rootId Client id of core/accordion or core/tabs
 * @return {Object|null} blockType and what getLook() gives, with isEnhanced; null while the
 *                       themes are not known
 */
export function useLook( rootId ) {
	const state = useSelect(
		( select ) => {
			const editor = select( blockEditorStore );
			const blockType = BLOCK_TYPES[ editor.getBlockName( rootId ) ];
			if ( ! blockType ) {
				return {};
			}
			const attributes = editor.getBlockAttributes( rootId );
			const panelsId = findChild( editor, rootId, 'core/tab-panels' );
			const titleIds =
				blockType === 'tabs'
					? editor.getBlockOrder( panelsId )
					: editor
							.getBlockOrder( rootId )
							.flatMap( ( id ) => [ id, findChild( editor, id, 'core/accordion-heading' ) ] );
			const { getThemes, areThemesLoaded } = select( STORE_NAME );
			return {
				blockType,
				attributes,
				list: editor.getBlockAttributes( findChild( editor, rootId, 'core/tab-list' ) ),
				panels: editor.getBlockAttributes( panelsId ),
				hasLook: isEnhanced(
					attributes,
					titleIds.map( ( id ) => editor.getBlockAttributes( id ) )
				),
				themes: getThemes( blockType ),
				isLoaded: areThemesLoaded( blockType ),
			};
		},
		[ rootId ]
	);
	const { blockType, attributes, list, panels, hasLook, themes, isLoaded } = state;
	const { loadThemes } = useDispatch( STORE_NAME );
	useEffect( () => {
		if ( blockType && ! isLoaded ) {
			loadThemes( blockType );
		}
	}, [ blockType, isLoaded, loadThemes ] );

	return useMemo( () => {
		if ( ! blockType || ! isLoaded ) {
			return null;
		}
		const parts = blockType === 'tabs' ? { 'core/tab-list': list, 'core/tab-panels': panels } : {};
		return {
			blockType,
			themes,
			isEnhanced: hasLook,
			...getLook( { blockType, attributes, parts, themes } ),
		};
	}, [ blockType, attributes, list, panels, hasLook, themes, isLoaded ] );
}

/**
 * Look of one item: what it has different counts as its changes
 *
 * @param {Object} look    Result of useLook()
 * @param {Object} options Its dobraOptions
 * @param {Object} title   Attributes of its core/accordion-heading
 * @return {Object} Look
 */
export function getItemLook( look, options = {}, title = {} ) {
	const before = { ...look.values, ...options };
	const native = readNativeOptions( look.blockType, 'core/accordion-heading', title, before );
	return { ...look, expected: look.values, options, native, values: { ...before, ...native } };
}

// Block and options of the last change, to tell one choice from the next
let lastChange = '';

// Changed looks of each theme, by block, while the editor is open
const changedLooks = new Map();

/**
 * What the sidebar can do to a block
 *
 * @param {string}      rootId Client id of core/accordion or core/tabs
 * @param {Object|null} look   Result of useLook(), or of getItemLook()
 * @param {string}      saveId Block that keeps the options: the root, or one item
 * @return {Object} save, isCustomized, and the actions of the theme list
 */
export function useLookActions( rootId, look, saveId = rootId ) {
	const registry = useRegistry();
	const editor = useSelect( blockEditorStore );
	const { updateBlockAttributes, __unstableMarkLastChangeAsPersistent: keepUndoStep } =
		useDispatch( blockEditorStore );
	const { createTheme, updateTheme } = useDispatch( STORE_NAME );
	const { createSuccessNotice, createErrorNotice } = useDispatch( noticesStore );
	const [ , redraw ] = useReducer( ( count ) => count + 1, 0 );
	const { blockType, values, expected, options, native, themes } = look;
	const schema = SCHEMAS[ blockType ];
	const unthemed = getUnthemedNames( schema );
	const currentTheme = look.theme === PLAIN_THEME ? '' : look.theme;

	// Blocks whose native controls count as options
	const getParts = () => {
		if ( saveId !== rootId ) {
			return editor.getBlockOrder( saveId ).filter( ( id ) => editor.getBlockName( id ) === 'core/accordion-heading' );
		}
		return [
			rootId,
			...editor.getBlockOrder( rootId ).filter( ( id ) => NATIVE_PARTS[ editor.getBlockName( id ) ] ),
		];
	};

	// A native value would win over ours: the choice made here takes its place
	const save = ( updates ) => {
		const names = Object.keys( updates );
		const twins = getNativeTwins( blockType, names ).filter( ( name ) => native[ name ] !== undefined );
		const everything = {
			...Object.fromEntries( twins.map( ( name ) => [ name, native[ name ] ] ) ),
			...updates,
			// Without a background, a photo of WordPress's own sidebar goes too
			...( updates.backdrop === 'none' && native.backdropImage && { backdropImage: undefined } ),
		};
		// Two changes can arrive before the block is drawn again
		const stored = editor.getBlockAttributes( saveId ).dobraOptions;
		const dobraOptions = mergeOptions( stored || {}, everything, expected );
		registry.batch( () => {
			getParts().forEach( ( id ) => {
				const cleared = clearNativeOptions(
					blockType,
					editor.getBlockName( id ),
					editor.getBlockAttributes( id ),
					Object.keys( everything )
				);
				if ( Object.keys( cleared ).length > 0 ) {
					updateBlockAttributes( id, cleared );
				}
			} );
			if ( ! isSame( dobraOptions, stored ) ) {
				updateBlockAttributes( saveId, { dobraOptions } );
			}
		} );
		// Every option is in the same attribute, which WordPress would take for one long change
		const change = `${ saveId } ${ names.join( ' ' ) }`;
		if ( change !== lastChange ) {
			lastChange = change;
			keepUndoStep();
		}
	};

	const changed = Object.keys( { ...options, ...native } ).filter(
		( name ) => ! unthemed.includes( name ) && ! isSame( values[ name ], expected[ name ] )
	);
	const isCustomized = changed.length > 0;

	const takeSnapshot = () =>
		getParts().map( ( id ) => {
			const attributes = editor.getBlockAttributes( id );
			const cleared = clearNativeOptions( blockType, editor.getBlockName( id ), attributes );
			return [
				id,
				{
					...Object.fromEntries( Object.keys( cleared ).map( ( name ) => [ name, attributes[ name ] ] ) ),
					...( id === rootId && {
						dobraTheme: attributes.dobraTheme,
						dobraOptions: attributes.dobraOptions,
					} ),
				},
			];
		} );
	const restore = ( snapshot ) =>
		registry.batch( () =>
			snapshot.forEach( ( [ id, attributes ] ) => updateBlockAttributes( id, attributes ) )
		);
	const setClean = ( dobraTheme ) =>
		registry.batch( () =>
			getParts().forEach( ( id ) => {
				const attributes = editor.getBlockAttributes( id );
				updateBlockAttributes( id, {
					...clearNativeOptions( blockType, editor.getBlockName( id ), attributes ),
					...( id === rootId && {
						dobraTheme: dobraTheme || undefined,
						dobraOptions: keepUnthemed( blockType, attributes.dobraOptions ),
					} ),
				} );
			} )
		);

	const looks = changedLooks.get( rootId ) || {};
	const remember = ( id, snapshot ) => {
		changedLooks.set( rootId, { ...changedLooks.get( rootId ), [ id ]: snapshot } );
		redraw();
	};

	const getThemeValues = () => calculateDeltas( values, getDefaults( schema ), unthemed );

	return {
		save,
		isCustomized,
		selector: {
			blockType,
			currentTheme,
			isCustomized,
			themes,
			themesLoaded: true,
			sessionCache: { ...looks, ...( isCustomized && { [ currentTheme ]: true } ) },
			onThemeChange: ( id, isChanged ) => {
				if ( isCustomized ) {
					remember( currentTheme, takeSnapshot() );
				}
				if ( isChanged && looks[ id ] ) {
					setClean( id );
					restore( looks[ id ] );
				} else {
					setClean( id );
				}
			},
			onReset: () => {
				setClean( currentTheme );
				remember( currentTheme, undefined );
			},
			onSaveNew: async ( name ) => {
				await createTheme( blockType, name, getThemeValues() );
				setClean( name );
				remember( currentTheme, undefined );
			},
			onUpdate: async () => {
				const before = takeSnapshot();
				const valuesBefore = themes[ currentTheme ].values;
				await updateTheme( blockType, currentTheme, getThemeValues() );
				setClean( currentTheme );
				remember( currentTheme, undefined );
				createSuccessNotice(
					/* translators: %s: Theme name */
					sprintf( __( 'Theme “%s” updated.', 'dobra-blocks' ), currentTheme ),
					{
						type: 'snackbar',
						actions: [
							{
								label: __( 'Undo', 'dobra-blocks' ),
								onClick: async () => {
									try {
										await updateTheme( blockType, currentTheme, valuesBefore );
										restore( before );
									} catch ( error ) {
										createErrorNotice(
											error?.message || __( 'The theme could not be saved.', 'dobra-blocks' ),
											{ type: 'snackbar' }
										);
									}
								},
							},
						],
					}
				);
			},
		},
		isPlain: look.theme === PLAIN_THEME,
	};
}
