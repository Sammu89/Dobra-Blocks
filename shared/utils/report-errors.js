/**
 * Errors of our own scripts in the dashboard, for the usage statistics
 *
 * Does nothing until an administrator allows the statistics (server/class-dobra-blocks-usage-statistics.php). Only
 * the kind of error, the script and the line leave the browser, never the message. The first
 * import of each script, to also see the errors of the others.
 *
 * @package
 * @since 1.0.0
 */

import apiFetch from '@wordpress/api-fetch';
import { Component } from '@wordpress/element';
import { addAction, addFilter } from '@wordpress/hooks';
import { getEditorSettings } from '../editor/settings';

// The same as in the server
const TYPES = [ 'TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'URIError', 'InternalError' ];

// Address of this script. Other plugins can join scripts in one file: then its lines say nothing.
const [ SCRIPT, FILE ] =
	document.currentScript?.src.split( '?' )[ 0 ].match( /^.*\/(build\/(?:editor|themes)\/index\.js)$/ ) || [];
const VERSION = getEditorSettings().reportErrors;
const IS_ON = Boolean( VERSION && SCRIPT );

const FRAME = /((?:https?|blob):[^\s()]+?):(\d+):\d+\)?$/;

/**
 * Line of our script where an error happened
 *
 * What WordPress does with something of ours counts, what another plugin does does not.
 *
 * @param {*} error What was thrown
 * @return {number|undefined} Line
 */
function findLine( error ) {
	const frames = typeof error?.stack === 'string' ? error.stack.split( '\n' ) : [];
	for ( const frame of frames ) {
		const [ , address, line ] = frame.trim().match( FRAME ) || [];
		if ( address?.split( '?' )[ 0 ] === SCRIPT ) {
			return Number( line );
		}
		if ( address && ! /\/wp-(?:includes|admin)\//.test( address ) ) {
			return undefined;
		}
	}
	return undefined;
}

// A block that breaks is drawn again and again: once per page is enough
const sent = new Set();

function report( error ) {
	const line = findLine( error );
	const type = TYPES.includes( error?.name ) ? error.name : 'Error';
	const id = `${ type } ${ line }`;
	if ( ! line || sent.has( id ) ) {
		return;
	}
	sent.add( id );
	apiFetch( {
		path: '/dobra-blocks/v1/errors',
		method: 'POST',
		data: { version: VERSION, type, file: FILE, line },
	} ).catch( () => {} );
}

/**
 * Sees the error of a component and lets it go on, so WordPress shows its own warning
 *
 * React does not tell the window about errors that a component above will handle.
 */
class Watcher extends Component {
	state = { error: null };

	static getDerivedStateFromError( error ) {
		report( error );
		return { error: { thrown: error } };
	}

	render() {
		if ( this.state.error ) {
			throw this.state.error.thrown;
		}
		return this.props.children;
	}
}

/**
 * Watch a component
 *
 * @param {Function} Watched Component
 * @return {Function} The same component when statistics are off
 */
export const withErrorReport = ( Watched ) =>
	IS_ON
		? ( props ) => (
				<Watcher>
					<Watched { ...props } />
				</Watcher>
		  )
		: Watched;

if ( IS_ON ) {
	window.addEventListener( 'error', ( event ) => report( event.error ) );
	window.addEventListener( 'unhandledrejection', ( event ) => report( event.reason ) );
	// Errors that take the whole editor down
	addAction( 'editor.ErrorBoundary.errorLogged', 'dobra-blocks/errors', report );
	// After every other filter, to be around all we add
	addFilter(
		'blocks.registerBlockType',
		'dobra-blocks/errors',
		( settings, name ) =>
			settings.edit && /^(?:dobra-blocks\/|core\/(?:accordion|tab))/.test( name )
				? { ...settings, edit: withErrorReport( settings.edit ) }
				: settings,
		1000
	);
}
