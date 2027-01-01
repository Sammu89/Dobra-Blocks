/**
 * WordPress's own Accordion and Tabs, with the themes and options of the plugin
 *
 * Only on WordPress 7.1 and later, which has the two blocks. The choices are attributes in the
 * comment of each block (server/native/attributes.php): the saved HTML is the one of WordPress.
 *
 * @package
 * @since 1.0.0
 */

import { addFilter } from '@wordpress/hooks';
import { getEditorSettings } from '@shared/editor/settings';
import { withTitle, withTools } from './accordion';
import { isOlder, withConvert } from './convert';
import { hideControls } from './hide-controls';
import { withSidebar } from './Sidebar';
import { withTitles } from './tabs';
import { withLook } from './wrapper';

const EDITS = {
	'core/accordion': [ withTools ],
	'core/accordion-item': [],
	'core/accordion-heading': [ withTitle ],
	'core/accordion-panel': [],
	'core/tabs': [],
	'core/tab-list': [ withTitles ],
	'core/tab-panels': [],
	'core/tab-panel': [],
};

// The same as in server/native/attributes.php. When a new WordPress changes the HTML of a block,
// articles are read with its older definition, which would lose what it does not know.
const TEXTS = { dobraSubtitle: { type: 'string' }, dobraBadge: { type: 'string' } };
const LOOK = { dobraTheme: { type: 'string' }, dobraOptions: { type: 'object' } };
const ATTRIBUTES = {
	'core/accordion': LOOK,
	// Differences of one item from the others
	'core/accordion-item': { dobraOptions: { type: 'object' } },
	'core/accordion-heading': TEXTS,
	'core/tabs': LOOK,
	'core/tab-panel': { ...TEXTS, dobraIcon: { type: 'object' }, dobraHidden: { type: 'boolean' } },
};

if ( getEditorSettings().edition === 'native' ) {
	addFilter( 'blocks.registerBlockType', 'dobra-blocks/older', ( settings, name ) =>
		// Nobody makes more of them
		isOlder( name ) && settings.edit
			? { ...settings, edit: withConvert( settings.edit ), transforms: {} }
			: settings
	);
	// This script runs before WordPress registers its blocks
	addFilter( 'blocks.registerBlockType', 'dobra-blocks/native', ( settings, name ) =>
		EDITS[ name ]
			? {
					...settings,
					attributes: { ...settings.attributes, ...ATTRIBUTES[ name ] },
					// Our "Alignment" of the row shows the one of the theme
					...( name === 'core/tab-list' && {
						supports: {
							...settings.supports,
							layout: { ...settings.supports?.layout, allowEditing: false },
						},
					} ),
					edit: withSidebar( EDITS[ name ].reduce( ( edit, wrap ) => wrap( edit ), settings.edit ) ),
			  }
			: settings
	);
	addFilter( 'blockEditor.useSetting.before', 'dobra-blocks/native', hideControls );
	addFilter( 'editor.BlockListBlock', 'dobra-blocks/native', withLook );
}
