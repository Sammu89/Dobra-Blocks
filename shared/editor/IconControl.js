/**
 * Icon: a character, an image from the media library, or an icon from a library
 *
 * Saved as { kind: 'char' | 'image' | 'library', value }.
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { MediaUpload, MediaUploadCheck } from '@wordpress/block-editor';
import { Button, Dashicon, SearchControl, Spinner, TextControl } from '@wordpress/components';
import { HStack, ToggleGroupControl, ToggleGroupControlOption, VStack } from './native';
import { loadLucide, LucideIcon } from '../utils/lucide';

const CHARACTERS = [ '▾', '▸', '►', '▼', '→', '↓', '★', '☰' ];
const DEFAULT_ICON = { kind: 'char', value: '▾' };
const MAX_ICONS = 200;

// Useful for accordions, tabs and navigation
const DASHICONS = [
	'arrow-down-alt2',
	'arrow-right-alt2',
	'arrow-up-alt2',
	'arrow-left-alt2',
	'arrow-down',
	'arrow-right',
	'arrow-up',
	'arrow-left',
	'plus',
	'plus-alt2',
	'minus',
	'no-alt',
	'menu',
	'menu-alt',
	'menu-alt2',
	'menu-alt3',
	'admin-collapse',
	'arrow-down-alt',
	'arrow-right-alt',
	'arrow-up-alt',
	'arrow-left-alt',
	'controls-play',
	'controls-pause',
	'controls-forward',
	'controls-back',
	'controls-skipforward',
	'controls-skipback',
	'star-filled',
	'star-empty',
	'flag',
	'info',
	'warning',
	'share',
	'check',
	'dismiss',
	'yes',
	'yes-alt',
	'no',
	'thumbs-up',
	'thumbs-down',
	'sort',
	'leftright',
	'randomize',
	'list-view',
	'grid-view',
	'tag',
	'category',
	'admin-page',
	'admin-post',
	'admin-links',
	'admin-appearance',
	'admin-plugins',
	'admin-users',
	'admin-tools',
	'admin-settings',
	'admin-network',
	'admin-home',
	'admin-generic',
	'admin-comments',
	'admin-media',
	'dashboard',
	'format-aside',
	'format-image',
	'format-gallery',
	'format-video',
	'format-audio',
	'format-quote',
	'format-chat',
	'welcome-write-blog',
	'welcome-add-page',
	'welcome-view-site',
	'welcome-widgets-menus',
	'welcome-comments',
	'welcome-learn-more',
	'image-crop',
	'image-rotate',
	'image-flip-vertical',
	'image-flip-horizontal',
	'image-filter',
	'undo',
	'redo',
	'editor-bold',
	'editor-italic',
	'editor-ul',
	'editor-ol',
	'editor-quote',
	'editor-alignleft',
	'editor-aligncenter',
	'editor-alignright',
	'editor-insertmore',
	'editor-spellcheck',
	'editor-expand',
	'editor-contract',
	'editor-kitchensink',
	'editor-underline',
	'editor-justify',
	'editor-textcolor',
	'editor-paste-word',
	'editor-paste-text',
	'editor-removeformatting',
	'editor-video',
	'editor-customchar',
	'editor-outdent',
	'editor-indent',
	'editor-help',
	'editor-strikethrough',
	'editor-unlink',
	'editor-rtl',
	'editor-break',
	'editor-code',
	'editor-paragraph',
	'editor-table',
];

function Character( { value, onChange, characters = CHARACTERS } ) {
	const change = ( character ) => onChange( { kind: 'char', value: character } );
	return (
		<VStack spacing={ 2 }>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Character or Emoji', 'dobra-blocks' ) }
				value={ value }
				onChange={ change }
			/>
			<HStack wrap justify="flex-start" spacing={ 1 }>
				{ characters.map( ( character ) => (
					<Button
						key={ character }
						size="compact"
						isPressed={ character === value }
						onClick={ () => change( character ) }
					>
						{ character }
					</Button>
				) ) }
			</HStack>
		</VStack>
	);
}

function Picture( { value, onChange, fallback } ) {
	return (
		<VStack spacing={ 2 }>
			{ value && <img className="dobra-blocks-icon__image" src={ value } alt="" /> }
			<MediaUploadCheck>
				<MediaUpload
					onSelect={ ( media ) => onChange( { kind: 'image', value: media.url } ) }
					allowedTypes={ [ 'image' ] }
					render={ ( { open } ) => (
						<HStack justify="flex-start">
							<Button __next40pxDefaultSize variant="secondary" onClick={ open }>
								{ value
									? __( 'Replace Image', 'dobra-blocks' )
									: __( 'Upload Image', 'dobra-blocks' ) }
							</Button>
							{ value && (
								<Button
									__next40pxDefaultSize
									variant="tertiary"
									isDestructive
									onClick={ () => onChange( fallback ) }
								>
									{ __( 'Remove', 'dobra-blocks' ) }
								</Button>
							) }
						</HStack>
					) }
				/>
			</MediaUploadCheck>
			<p className="dobra-blocks-help">
				{ __( 'Recommended: SVG or PNG with a transparent background, up to 100 × 100 px.', 'dobra-blocks' ) }
			</p>
		</VStack>
	);
}

function Library( { value, onChange } ) {
	const [ search, setSearch ] = useState( '' );
	const [ library, setLibrary ] = useState( value.startsWith( 'lucide:' ) ? 'lucide' : 'dashicons' );
	const [ lucideNames, setLucideNames ] = useState( null );
	const [ hasFailed, setHasFailed ] = useState( false );

	useEffect( () => {
		if ( library === 'lucide' && ! lucideNames ) {
			setHasFailed( false );
			loadLucide()
				.then( ( { icons } ) => setLucideNames( Object.keys( icons ) ) )
				.catch( () => setHasFailed( true ) );
		}
	}, [ library, lucideNames ] );

	const names = library === 'dashicons' ? DASHICONS : lucideNames;
	const found = names?.filter( ( name ) => name.toLowerCase().includes( search.toLowerCase() ) );
	return (
		<VStack spacing={ 2 }>
			<ToggleGroupControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				isBlock
				hideLabelFromVision
				label={ __( 'Library', 'dobra-blocks' ) }
				value={ library }
				onChange={ setLibrary }
			>
				<ToggleGroupControlOption value="dashicons" label="Dashicons" />
				<ToggleGroupControlOption value="lucide" label="Lucide" />
			</ToggleGroupControl>
			<SearchControl
				__nextHasNoMarginBottom
				label={ __( 'Search icons...', 'dobra-blocks' ) }
				placeholder={ __( 'Search icons...', 'dobra-blocks' ) }
				value={ search }
				onChange={ setSearch }
			/>
			{ hasFailed && (
				<p className="dobra-blocks-help">
					{ __( 'The icons could not be loaded. Check your connection and open this list again.', 'dobra-blocks' ) }
				</p>
			) }
			{ ! names && ! hasFailed && <Spinner /> }
			{ found && (
				<div className="dobra-blocks-icon__grid">
					{ found.slice( 0, MAX_ICONS ).map( ( name ) => (
						<Button
							key={ name }
							size="compact"
							label={ name }
							isPressed={ value === `${ library }:${ name }` }
							onClick={ () => onChange( { kind: 'library', value: `${ library }:${ name }` } ) }
						>
							{ library === 'dashicons' ? (
								<Dashicon icon={ name } size={ 20 } />
							) : (
								<LucideIcon name={ name } size={ 20 } />
							) }
						</Button>
					) ) }
				</div>
			) }
			{ found?.length === 0 && (
				<p className="dobra-blocks-help">
					{ sprintf(
						/* translators: %s: Search text */
						__( 'No icons found matching "%s"', 'dobra-blocks' ),
						search
					) }
				</p>
			) }
			{ found?.length > MAX_ICONS && (
				<p className="dobra-blocks-help">
					{ sprintf(
						/* translators: %d: Number of icons */
						__( 'Showing first 200 of %d icons. Use search to narrow results.', 'dobra-blocks' ),
						found.length
					) }
				</p>
			) }
		</VStack>
	);
}

const KINDS = { char: Character, image: Picture, library: Library };

export function IconControl( {
	options: [ { name } ],
	values,
	save,
	label,
	fallback = DEFAULT_ICON,
	characters,
} ) {
	const icon = values[ name ] || fallback;
	const [ kind, setKind ] = useState( icon.kind );
	const Kind = KINDS[ kind ] || Character;
	return (
		<VStack spacing={ 2 }>
			<ToggleGroupControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				isBlock
				label={ label }
				value={ kind }
				onChange={ setKind }
			>
				<ToggleGroupControlOption value="char" label={ __( 'Character', 'dobra-blocks' ) } />
				<ToggleGroupControlOption value="image" label={ __( 'Image', 'dobra-blocks' ) } />
				<ToggleGroupControlOption value="library" label={ __( 'Library', 'dobra-blocks' ) } />
			</ToggleGroupControl>
			<Kind
				value={ icon.kind === kind ? icon.value : '' }
				fallback={ fallback }
				characters={ characters }
				onChange={ ( value ) => {
					setKind( value.kind );
					save( { [ name ]: value } );
				} }
			/>
		</VStack>
	);
}
