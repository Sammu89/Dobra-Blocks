/**
 * Themes in the editor
 *
 * Loads, creates and updates them through the REST API. Renaming and deleting happen in the
 * themes screen, outside the editor (shared/themes-screen).
 *
 * @package
 * @since 1.0.0
 */

import { createReduxStore, register } from '@wordpress/data';
import apiFetch from '@wordpress/api-fetch';

export const STORE_NAME = 'dobra-blocks/themes';

// The editor gets the themes with the page (server/editor.php): when they come later, WordPress
// draws the blocks one by one a second time, which takes seconds in a long article
const DEFAULT_STATE = window.dobraBlocksSettings?.themes || {};

const NONE = {};

/**
 * @param {Object} state  Themes by block type; a block type is missing until they are loaded
 * @param {Object} action Action
 * @return {Object} New state
 */
const reducer = ( state = DEFAULT_STATE, action ) => {
	switch ( action.type ) {
		case 'SET_THEMES':
			return { ...state, [ action.blockType ]: action.themes };
		case 'SET_THEME':
			return action.theme?.name
				? {
						...state,
						[ action.blockType ]: { ...state[ action.blockType ], [ action.theme.name ]: action.theme },
				  }
				: state;
		default:
			return state;
	}
};

const request = ( path, method, data ) => ( { type: 'API_FETCH', request: { path, method, data } } );

const actions = {
	/**
	 * Load all themes of a block type
	 *
	 * @param {string} blockType Block type
	 */
	*loadThemes( blockType ) {
		try {
			const themes = yield request( `/dobra-blocks/v1/themes/${ blockType }`, 'GET' );
			return { type: 'SET_THEMES', blockType, themes };
		} catch ( error ) {
			// The list stays closed, as while they load
			return { type: 'LOAD_THEMES_ERROR' };
		}
	},

	/**
	 * Create a theme. Who calls it shows the error.
	 *
	 * @param {string} blockType Block type
	 * @param {string} name      Name, not used by another theme
	 * @param {Object} values    Value of every option
	 */
	*createTheme( blockType, name, values ) {
		const theme = yield request( '/dobra-blocks/v1/themes', 'POST', { blockType, name, values } );
		return { type: 'SET_THEME', blockType, theme };
	},

	/**
	 * Change a theme. Who calls it shows the error.
	 *
	 * @param {string} blockType Block type
	 * @param {string} name      Name
	 * @param {Object} values    Value of every option
	 */
	*updateTheme( blockType, name, values ) {
		const theme = yield request(
			`/dobra-blocks/v1/themes/${ blockType }/${ encodeURIComponent( name ) }`,
			'PUT',
			{ values }
		);
		return { type: 'SET_THEME', blockType, theme };
	},
};

const selectors = {
	getThemes: ( state, blockType ) => state[ blockType ] || NONE,
	areThemesLoaded: ( state, blockType ) => Boolean( state[ blockType ] ),
};

register(
	createReduxStore( STORE_NAME, {
		reducer,
		actions,
		selectors,
		controls: { API_FETCH: ( action ) => apiFetch( action.request ) },
	} )
);
