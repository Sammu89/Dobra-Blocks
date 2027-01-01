/**
 * Address that opens an accordion or tab, with a name the person can choose
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { Button, TextControl } from '@wordpress/components';
import { useCopyToClipboard } from '@wordpress/compose';
import { useDispatch, useSelect } from '@wordpress/data';
import { VStack } from './native';

// Same rule as the "HTML anchor" of WordPress, which the accordion shares
const toName = ( text ) => text.replace( /[\s#]/g, '-' );

/**
 * @param {Object}   props
 * @param {string}   props.name     Name chosen by the person
 * @param {string}   props.id       Automatic id, used while there is no name
 * @param {Function} props.onChange Receives the new name
 */
export function DirectLink( { name = '', id, onChange } ) {
	// There is no post in the widgets screen
	const permalink = useSelect( ( select ) => select( 'core/editor' )?.getPermalink?.() || '', [] );
	const { createSuccessNotice } = useDispatch( 'core/notices' );
	const hash = `#${ name || id }`;
	const copyRef = useCopyToClipboard( `${ permalink }${ hash }`, () =>
		createSuccessNotice( __( 'Link copied.', 'dobra-blocks' ), { type: 'snackbar' } )
	);
	return (
		<VStack className="dobra-blocks-direct-link" spacing={ 2 } alignment="left">
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Name in the link', 'dobra-blocks' ) }
				help={ sprintf(
					/* translators: %s: End of an address, such as #prices */
					__( 'A link that ends in %s opens it and scrolls to it.', 'dobra-blocks' ),
					hash
				) }
				placeholder={ id }
				value={ name }
				onChange={ ( text ) => onChange( toName( text ) || undefined ) }
			/>
			<Button ref={ copyRef } variant="secondary" size="small">
				{ __( 'Copy link', 'dobra-blocks' ) }
			</Button>
		</VStack>
	);
}
