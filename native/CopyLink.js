/**
 * Copy the address that opens an accordion or a tab
 *
 * Its name is the "HTML anchor" WordPress has in Advanced. One without a name gets one from
 * its title.
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { Button } from '@wordpress/components';
import { useCopyToClipboard } from '@wordpress/compose';
import { useDispatch, useSelect } from '@wordpress/data';
import { store as noticesStore } from '@wordpress/notices';
import { makeAnchor } from '@shared/utils/anchor';

const toText = ( html ) =>
	new window.DOMParser().parseFromString( String( html ?? '' ), 'text/html' ).body.textContent;

/**
 * @param {Object}   props
 * @param {string}   props.anchor   Name it has
 * @param {string}   props.title    Title, as HTML
 * @param {Function} props.onChange Receives a new name
 */
export function CopyLink( { anchor, title, onChange } ) {
	// There is no post in the widgets screen
	const permalink = useSelect( ( select ) => select( 'core/editor' )?.getPermalink?.() || '', [] );
	const { getBlockAttributes, getClientIdsWithDescendants } = useSelect( blockEditorStore );
	const { createSuccessNotice } = useDispatch( noticesStore );
	const getName = () => {
		if ( anchor ) {
			return anchor;
		}
		const taken = getClientIdsWithDescendants().map( ( id ) => getBlockAttributes( id )?.anchor );
		return makeAnchor( toText( title ), ( name ) => taken.includes( name ) );
	};
	const ref = useCopyToClipboard(
		() => `${ permalink }#${ getName() }`,
		() => {
			if ( ! anchor ) {
				onChange( getName() );
			}
			createSuccessNotice( __( 'Link copied.', 'dobra-blocks' ), { type: 'snackbar' } );
		}
	);
	return (
		<div className="dobra-blocks-item">
			<Button ref={ ref } variant="secondary" size="compact">
				{ __( 'Copy link', 'dobra-blocks' ) }
			</Button>
			<p className="dobra-blocks-help">
				{ __( 'A link that opens it and scrolls to it. Its name is in Advanced, HTML anchor.', 'dobra-blocks' ) }
			</p>
		</div>
	);
}
