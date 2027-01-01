/**
 * Photo from the media library, stored as CSS: url(address), or "none"
 *
 * @package
 * @since 1.0.0
 */

import { __ } from '@wordpress/i18n';
import { MediaUpload, MediaUploadCheck } from '@wordpress/block-editor';
import { BaseControl, Button } from '@wordpress/components';
import { HStack } from './native';

const readAddress = ( value ) => /^url\((.+)\)$/.exec( value || '' )?.[ 1 ].replace( /^["']|["']$/g, '' );

// Nothing in the address may end the value or its declaration
const toCss = ( address ) =>
	`url(${ encodeURI( decodeURI( address ) ).replace( /[()'";]/g, ( letter ) => `%${ letter.charCodeAt( 0 ).toString( 16 ) }` ) })`;

export function ImageControl( { options: [ { name } ], values, save, label } ) {
	const address = readAddress( values[ name ] );
	return (
		<div className="dobra-blocks-field">
			<BaseControl.VisualLabel>{ label }</BaseControl.VisualLabel>
			{ address && <img className="dobra-blocks-photo" src={ address } alt="" /> }
			<HStack justify="flex-start">
				<MediaUploadCheck>
					<MediaUpload
						allowedTypes={ [ 'image' ] }
						onSelect={ ( { url } ) => save( { [ name ]: toCss( url ) } ) }
						render={ ( { open } ) => (
							<Button variant="secondary" size="compact" onClick={ open }>
								{ address ? __( 'Replace', 'dobra-blocks' ) : __( 'Choose a photo', 'dobra-blocks' ) }
							</Button>
						) }
					/>
				</MediaUploadCheck>
				{ address && (
					<Button variant="tertiary" size="compact" onClick={ () => save( { [ name ]: 'none' } ) }>
						{ __( 'Remove', 'dobra-blocks' ) }
					</Button>
				) }
			</HStack>
		</div>
	);
}
