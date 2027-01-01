/**
 * Offer to turn our older blocks into the ones of WordPress
 *
 * Only when the person asks. The server does the work (server/native/convert.php), so an
 * article gets the same result here and in the screen of the plugin. One step back undoes it.
 *
 * @package
 * @since 1.0.0
 */

import apiFetch from '@wordpress/api-fetch';
import { __, _n, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { InspectorControls, store as blockEditorStore } from '@wordpress/block-editor';
import { parse, serialize } from '@wordpress/blocks';
import { Button, PanelBody } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { store as noticesStore } from '@wordpress/notices';
import { VStack } from '@shared/editor/native';

const OLDER = [ 'dobra-blocks/accordion', 'dobra-blocks/accordion-group', 'dobra-blocks/tabs' ];
export const isOlder = ( name ) => OLDER.includes( name );

function Convert( { clientId } ) {
	const [ isBusy, setIsBusy ] = useState( false );
	const { getBlock, getBlockName, getBlockOrder, getBlockRootClientId, getBlocks } = useSelect( blockEditorStore );
	const { replaceBlocks } = useDispatch( blockEditorStore );
	const { createErrorNotice, createSuccessNotice, createWarningNotice } = useDispatch( noticesStore );

	const convert = async ( ids, blocks ) => {
		setIsBusy( true );
		try {
			const { content, left } = await apiFetch( {
				path: '/dobra-blocks/v1/convert',
				method: 'POST',
				data: { content: serialize( blocks ) },
			} );
			if ( left > 0 ) {
				createWarningNotice(
					sprintf(
						/* translators: %d: Number of blocks */
						_n(
							'%d block stayed as it was: its group mixes themes or heading levels.',
							'%d blocks stayed as they were: their group mixes themes or heading levels.',
							left,
							'dobra-blocks'
						),
						left
					),
					{ type: 'snackbar' }
				);
			} else {
				createSuccessNotice( __( 'Converted. Undo brings the older blocks back.', 'dobra-blocks' ), {
					type: 'snackbar',
				} );
			}
			replaceBlocks( ids, parse( content ) );
		} catch ( { message } ) {
			createErrorNotice( message, { type: 'snackbar' } );
			setIsBusy( false );
		}
	};

	return (
		<InspectorControls>
			<PanelBody title={ __( 'Older block', 'dobra-blocks' ) }>
				<VStack spacing={ 3 }>
					<p className="dobra-blocks-modal__text">
						{ __(
							'WordPress has this block now. Converting keeps the text, theme, options and links, and the article stays readable without this plugin.',
							'dobra-blocks'
						) }
					</p>
					<Button
						variant="primary"
						isBusy={ isBusy }
						disabled={ isBusy }
						onClick={ () => {
							// An accordion goes with its group
							const parentId = getBlockRootClientId( clientId );
							const id = isOlder( getBlockName( parentId ) ) ? parentId : clientId;
							convert( [ id ], [ getBlock( id ) ] );
						} }
					>
						{ __( 'Convert this block', 'dobra-blocks' ) }
					</Button>
					<Button
						variant="secondary"
						disabled={ isBusy }
						onClick={ () => convert( getBlockOrder(), getBlocks() ) }
					>
						{ __( 'Convert the whole article', 'dobra-blocks' ) }
					</Button>
				</VStack>
			</PanelBody>
		</InspectorControls>
	);
}

/**
 * @param {Function} Edit Edit function of one of our older blocks
 * @return {Function} The same, with the offer in the sidebar
 */
export const withConvert = ( Edit ) =>
	function EditWithConvert( props ) {
		return (
			<>
				{ props.isSelected && <Convert clientId={ props.clientId } /> }
				<Edit { ...props } />
			</>
		);
	};
