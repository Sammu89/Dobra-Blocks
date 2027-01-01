/**
 * Panel to hide, rename and move the entries of a table of contents
 *
 * @package
 * @since 1.0.0
 */

import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { Button, PanelBody, TextControl } from '@wordpress/components';
import { chevronDown, chevronUp, pencil, seen, unseen } from '@wordpress/icons';
import { HStack } from './native';
import { getEntries, moveEntry } from '../utils/toc-entries';
import { isSame } from '../utils/schema';

// Without the changes that change nothing; undefined when none is left
const clean = ( { order = [], texts = {}, hidden = [] }, headings ) => {
	const named = Object.entries( texts ).filter( ( [ , text ] ) => text );
	const result = {
		...( order.length > 0 && ! isSame( order, headings.map( ( { key } ) => key ) ) && { order } ),
		...( named.length > 0 && { texts: Object.fromEntries( named ) } ),
		...( hidden.length > 0 && { hidden } ),
	};
	return Object.keys( result ).length > 0 ? result : undefined;
};

function Entry( { entry, original, renamed, canMoveUp, canMoveDown, onMove, onToggle, onRename } ) {
	const [ isEditing, setIsEditing ] = useState( false );
	const { level, text, isHidden, isParentHidden } = entry;
	return (
		<li className={ isHidden ? 'is-hidden' : undefined }>
			<HStack spacing={ 0 }>
				<span
					className="dobra-blocks-entries__text"
					style={ { paddingLeft: `${ ( level - 1 ) * 8 }px` } }
					title={ text }
				>
					{ text }
				</span>
				<Button
					size="small"
					icon={ chevronUp }
					/* translators: %s: Entry of the table of contents */
					label={ sprintf( __( 'Move “%s” up', 'dobra-blocks' ), text ) }
					disabled={ ! canMoveUp }
					onClick={ () => onMove( -1 ) }
				/>
				<Button
					size="small"
					icon={ chevronDown }
					/* translators: %s: Entry of the table of contents */
					label={ sprintf( __( 'Move “%s” down', 'dobra-blocks' ), text ) }
					disabled={ ! canMoveDown }
					onClick={ () => onMove( 1 ) }
				/>
				<Button
					size="small"
					icon={ pencil }
					/* translators: %s: Entry of the table of contents */
					label={ sprintf( __( 'Rename “%s”', 'dobra-blocks' ), text ) }
					isPressed={ isEditing }
					onClick={ () => setIsEditing( ! isEditing ) }
				/>
				<Button
					size="small"
					icon={ isHidden ? unseen : seen }
					label={ sprintf(
						isHidden
							? /* translators: %s: Entry of the table of contents */
							  __( 'Show “%s”', 'dobra-blocks' )
							: /* translators: %s: Entry of the table of contents */
							  __( 'Hide “%s”', 'dobra-blocks' ),
						text
					) }
					disabled={ isParentHidden }
					onClick={ onToggle }
				/>
			</HStack>
			{ isEditing && (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Text in the table of contents', 'dobra-blocks' ) }
					help={ __( 'The heading in the article stays the same. Leave empty to use its text.', 'dobra-blocks' ) }
					placeholder={ original }
					value={ renamed }
					onChange={ onRename }
				/>
			) }
		</li>
	);
}

/**
 * @param {Object}   props
 * @param {Object[]} props.headings   Headings in the order of the article: { key, level, text }
 * @param {Object}   props.changes    What the person changed (utils/toc-entries.js)
 * @param {Function} props.onChange   Receives the new changes, or undefined for none
 * @param {Function} props.giveKeys   Makes sure that every heading has a key of its own, and
 *                                    returns the headings with them
 */
export function TocEntries( { headings, changes, onChange, giveKeys } ) {
	const withPositions = ( list ) => list.map( ( heading, position ) => ( { ...heading, position } ) );
	const entries = getEntries( withPositions( headings ), changes );
	const { texts = {}, hidden = [] } = changes;

	// "change" receives the entries with their keys, and returns what is different
	const update = ( change ) => {
		const named = giveKeys();
		onChange( clean( { ...changes, ...change( getEntries( withPositions( named ), changes ) ) }, named ) );
	};

	return (
		<PanelBody title={ __( 'Entries', 'dobra-blocks' ) } initialOpen={ false }>
			{ entries.length === 0 && (
				<p className="dobra-blocks-help">{ __( 'No headings found.', 'dobra-blocks' ) }</p>
			) }
			{ entries.length > 0 && (
				<>
					<p className="dobra-blocks-help">
						{ __( 'An entry moves and hides together with the ones below it. The article does not change.', 'dobra-blocks' ) }
					</p>
					<ul className="dobra-blocks-entries">
						{ entries.map( ( entry, index ) => (
							<Entry
								key={ entry.sourceId }
								entry={ entry }
								original={ headings[ entry.position ].text }
								renamed={ texts[ entry.key ] || '' }
								canMoveUp={ Boolean( moveEntry( entries, index, -1 ) ) }
								canMoveDown={ Boolean( moveEntry( entries, index, 1 ) ) }
								onMove={ ( step ) =>
									update( ( list ) => ( {
										order: moveEntry( list, index, step ).map( ( { key } ) => key ),
									} ) )
								}
								onToggle={ () =>
									update( ( list ) => {
										const { key, isHidden } = list[ index ];
										return {
											hidden: isHidden
												? hidden.filter( ( other ) => other !== key )
												: [ ...hidden, key ],
										};
									} )
								}
								onRename={ ( text ) =>
									update( ( list ) => ( { texts: { ...texts, [ list[ index ].key ]: text } } ) )
								}
							/>
						) ) }
					</ul>
					{ Object.keys( changes ).length > 0 && (
						<Button variant="tertiary" onClick={ () => onChange( undefined ) }>
							{ __( 'Undo all changes to the entries', 'dobra-blocks' ) }
						</Button>
					) }
				</>
			) }
		</PanelBody>
	);
}
