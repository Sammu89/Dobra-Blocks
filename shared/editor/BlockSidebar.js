/**
 * Sidebar of a block: theme, simple or advanced mode, and the options of its schema
 *
 * The same for our own blocks and for the ones of WordPress (native/Sidebar.js).
 *
 * @package
 * @since 1.0.0
 */

import { __, _n, sprintf } from '@wordpress/i18n';
import { useCallback, useMemo, useState } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import {
	ContrastChecker,
	InspectorControls,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import { Button, Disabled, Notice, PanelBody } from '@wordpress/components';
import { rotateLeft } from '@wordpress/icons';
import {
	HStack,
	ToggleGroupControl,
	ToggleGroupControlOption,
	ToolsPanel,
	ToolsPanelItem,
} from './native';
import { isGradient, usePalette } from './colors';
import { ColorRow } from './ColorRow';
import { CONTROLS } from './controls';
import { useSimpleMode } from './mode';
import { getPanels } from './panels';
import { getFollowedValues, keepChosenDefaults } from '../utils/followed-options';
import { getDefaults, isSame } from '../utils/schema';
import { getThemeLabel, ThemeSelector } from '../components/ThemeSelector';
import './sidebar.scss';

const isColor = ( { type, options } ) =>
	type === 'ColorControl' ||
	( type === 'BorderControl' && options.every( ( { cssProperty } ) => /color$/.test( cssProperty ) ) );

// The same option has the same name in several sections: "Text" of the panel, of the open tab…
const getFullName = ( { label }, section ) => ( section ? `${ section }: ${ label }` : label );

function Changed( { name, onReset } ) {
	return (
		<span className="dobra-blocks-changed">
			{ __( 'Changed', 'dobra-blocks' ) }
			<Button
				size="small"
				icon={ rotateLeft }
				/* translators: %s: Name of an option */
				label={ sprintf( __( 'Undo the change: %s', 'dobra-blocks' ), name ) }
				onClick={ onReset }
			/>
		</span>
	);
}

function Control( { control, section, context } ) {
	const { attributes, expected, isSimple, clientId, save, reset, onFocusOption, customControls } = context;
	const { type, label, options, isChanged } = control;
	const fullName = getFullName( control, section );
	const props = {
		options,
		values: attributes,
		expected,
		isSimple,
		label,
		save,
		reset: () => reset( options ),
	};
	// Same function until the answer changes: WordPress 6.3 registers the item again with each
	// new one, without end
	const hasValue = useCallback( () => isChanged, [ isChanged ] );
	const isRow = isColor( control );
	const Component = isRow ? ColorRow : customControls?.[ options[ 0 ].name ] ?? CONTROLS[ type ];
	const element = isRow ? (
		<ColorRow { ...props } fullName={ fullName } clientId={ clientId } />
	) : (
		<Component { ...props } />
	);
	return (
		<ToolsPanelItem
			className={ `dobra-blocks-option${ isRow ? ' is-color' : '' }` }
			label={ fullName }
			panelId={ clientId }
			isShownByDefault
			hasValue={ hasValue }
			onDeselect={ props.reset }
			onFocusCapture={ () => onFocusOption?.( options[ 0 ] ) }
		>
			{ control.isDisabled ? <Disabled>{ element }</Disabled> : element }
			{ isChanged && options.some( ( option ) => option.themeable ) && (
				<Changed name={ fullName } onReset={ props.reset } />
			) }
		</ToolsPanelItem>
	);
}

// Text and background of the same element, when both are plain colors
function Contrast( { controls, values } ) {
	const { resolve } = usePalette();
	const pairs = {};
	controls.forEach( ( { type, options: [ { name, controlId, cssProperty } ] } ) => {
		if ( type === 'ColorControl' && controlId ) {
			pairs[ controlId ] = pairs[ controlId ] || {};
			pairs[ controlId ][ cssProperty === 'color' ? 'textColor' : 'backgroundColor' ] = resolve(
				values[ name ]
			);
		}
	} );
	return Object.entries( pairs )
		.filter(
			( [ , { textColor, backgroundColor } ] ) =>
				/^(#|rgb)/.test( textColor ) &&
				/^(#|rgb)/.test( backgroundColor ) &&
				! isGradient( backgroundColor )
		)
		.map( ( [ id, colors ] ) => <ContrastChecker key={ id } { ...colors } /> );
}

// Colours one after the other are one list, as WordPress draws them
function groupColors( controls ) {
	const groups = [];
	controls.forEach( ( control ) => {
		const last = groups[ groups.length - 1 ];
		if ( isColor( control ) && last && isColor( last[ 0 ] ) ) {
			last.push( control );
		} else {
			groups.push( [ control ] );
		}
	} );
	return groups;
}

function Section( { title, controls, context } ) {
	return (
		<>
			{ title && <h3 className="dobra-blocks-section">{ title }</h3> }
			{ groupColors( controls ).map( ( group ) => {
				const items = group.map( ( control ) => (
					<Control key={ control.id } control={ control } section={ title } context={ context } />
				) );
				return isColor( group[ 0 ] ) ? (
					<div key={ group[ 0 ].id } className="dobra-blocks-colors">
						{ items }
					</div>
				) : (
					items
				);
			} ) }
			<div className="dobra-blocks-option">
				<Contrast controls={ controls } values={ context.attributes } />
			</div>
		</>
	);
}

function Panel( { panel, note, context } ) {
	const { clientId, reset } = context;
	const named = panel.subgroups.filter( ( { name } ) => name );
	const [ selected, setSelected ] = useState(
		() =>
			( named.find( ( { controls } ) => controls.some( ( control ) => control.isChanged ) ) || named[ 0 ] )
				?.name
	);
	const isTabbed = panel.isTabbed && named.length > 1;
	const isAlone = named.length === 1 && panel.subgroups.length === 1;
	return (
		<ToolsPanel
			className="dobra-blocks-tools"
			label={ panel.title }
			panelId={ clientId }
			resetAll={ () => reset( panel.controls.flatMap( ( { options } ) => options ) ) }
		>
			{ note && <p className="dobra-blocks-help dobra-blocks-option">{ note }</p> }
			{ panel.subgroups
				.filter( ( { name } ) => ! isTabbed || ! name )
				.map( ( { name, title, controls } ) => (
					<Section
						key={ name }
						title={ isAlone && title === panel.title ? '' : title }
						controls={ controls }
						context={ context }
					/>
				) ) }
			{ isTabbed && (
				<ToggleGroupControl
					className="dobra-blocks-option"
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					isBlock
					hideLabelFromVision
					label={ panel.title }
					value={ selected }
					onChange={ setSelected }
				>
					{ named.map( ( { name, title } ) => (
						<ToggleGroupControlOption key={ name } value={ name } label={ title } />
					) ) }
				</ToggleGroupControl>
			) }
			{ isTabbed &&
				named
					.filter( ( { name } ) => name === selected )
					.map( ( { name, controls } ) => (
						<Section key={ name } controls={ controls } context={ context } />
					) ) }
		</ToolsPanel>
	);
}

/**
 * Theme, mode and panels, without the place in the editor where they go
 *
 * @param {Object}   props
 * @param {Object}   props.schema         Editor schema
 * @param {string}   props.clientId       Selected block
 * @param {Object}   props.attributes     Value of every option
 * @param {Object}   props.expected       Values without changes of the block
 * @param {Function} props.save           Stores a value per option name
 * @param {Object}   props.selector       Props of ThemeSelector, for blocks with themes
 * @param {string}   props.note           Where the colours come from, when no theme says it
 * @param {Element}  props.intro          Shown in place of the theme
 * @param {string[]} props.uses           What the titles have: subtitle, badge, icon
 * @param {Object}   props.customControls Controls that replace the usual ones, by option
 * @param {Function} props.onFocusOption  Called with the option the person is editing
 * @param {Element}  props.children       Panels of the block itself, shown first
 */
export function Sidebar( {
	schema,
	clientId,
	attributes,
	expected,
	save,
	selector,
	note,
	intro,
	uses,
	customControls,
	onFocusOption,
	children,
} ) {
	const [ prefersSimple, setIsSimple ] = useSimpleMode();
	const hasModes = Object.values( schema.attributes ).some(
		( { control, simple } ) => control && ! simple
	);
	const isSimple = prefersSimple && hasModes;
	const mode = isSimple ? 'simple' : 'advanced';
	// Only the panels the person opened or closed; the others follow the mode
	const [ toggled, setToggled ] = useState( {} );
	const isOpen = ( panel ) => toggled[ `${ mode }/${ panel.id }` ] ?? panel.isOpen;

	const panels = getPanels( schema, attributes, expected, isSimple, uses );
	const hidden = panels.flatMap( ( panel ) => panel.hidden );
	const reset = ( options ) =>
		save( Object.fromEntries( options.map( ( { name } ) => [ name, expected[ name ] ] ) ) );
	// An option nobody chose shows the value of the option it follows
	const followed = getFollowedValues( schema.attributes, attributes );
	const context = {
		attributes: { ...attributes, ...followed },
		expected: { ...expected, ...followed },
		isSimple,
		clientId,
		save: ( updates ) => save( keepChosenDefaults( schema.attributes, updates ) ),
		reset,
		onFocusOption,
		customControls,
	};

	const showHidden = () => {
		setToggled( {
			...toggled,
			...Object.fromEntries(
				panels
					.filter( ( panel ) => panel.hidden.length > 0 )
					.map( ( { id } ) => [ `advanced/${ id }`, true ] )
			),
		} );
		setIsSimple( false );
	};

	// Said while it is true for every colour
	const getNote = ( { id, controls } ) => {
		if ( id !== 'colors' || controls.some( ( { isChanged } ) => isChanged ) ) {
			return undefined;
		}
		return (
			note ??
			( selector &&
				sprintf(
					/* translators: %s: Theme name */
					__( 'The colors come from the theme %s.', 'dobra-blocks' ),
					getThemeLabel( selector.themes, selector.currentTheme )
				) )
		);
	};

	return (
		<>
			<div className="dobra-blocks-sidebar">
				{ intro }
				{ selector && <ThemeSelector { ...selector } /> }
				{ hasModes && <ToggleGroupControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					isBlock
					label={ __( 'Options', 'dobra-blocks' ) }
					hideLabelFromVision
					value={ mode }
					onChange={ ( next ) => setIsSimple( next === 'simple' ) }
				>
					<ToggleGroupControlOption value="simple" label={ __( 'Simple', 'dobra-blocks' ) } />
					<ToggleGroupControlOption value="advanced" label={ __( 'Advanced', 'dobra-blocks' ) } />
				</ToggleGroupControl> }
				{ hidden.length > 0 && (
					<Notice status="info" isDismissible={ false } className="dobra-blocks-hidden-options">
						<p>
							{ sprintf(
								/* translators: %d: Number of options */
								_n(
									'%d advanced option changed, still active.',
									'%d advanced options changed, still active.',
									hidden.length,
									'dobra-blocks'
								),
								hidden.length
							) }
						</p>
						<HStack justify="flex-start">
							<Button size="small" variant="secondary" onClick={ showHidden }>
								{ __( 'View', 'dobra-blocks' ) }
							</Button>
							<Button size="small" variant="tertiary" onClick={ () => reset( hidden.flat() ) }>
								{ __( 'Restore', 'dobra-blocks' ) }
							</Button>
						</HStack>
					</Notice>
				) }
			</div>

			{ children }

			{ panels
				.filter( ( panel ) => panel.controls.length > 0 )
				.map( ( panel ) => (
					<PanelBody
						key={ panel.id }
						className="dobra-blocks-panel"
						title={ panel.title }
						opened={ isOpen( panel ) }
						scrollAfterOpen={ false }
						onToggle={ () =>
							setToggled( { ...toggled, [ `${ mode }/${ panel.id }` ]: ! isOpen( panel ) } )
						}
					>
						<Panel key={ mode } panel={ panel } note={ getNote( panel ) } context={ context } />
					</PanelBody>
				) ) }
		</>
	);
}

/**
 * Sidebar of one of our own blocks
 *
 * @param {Object}   props
 * @param {Object}   props.schema        Editor schema
 * @param {string}   props.clientId      Block in the editor
 * @param {Object}   props.attributes    Block attributes
 * @param {Function} props.setAttributes Changes them
 * @param {Object}   props.themeManager  Result of useThemeManager, for blocks with themes
 * @param {Object}   props.startValues   Translated texts of new blocks, which count as unchanged
 * @param {string[]} props.uses          What the titles have: subtitle, badge, icon
 * @param {Function} props.onFocusOption Called with the option the person is editing
 * @param {Element}  props.children      Panels of the block itself, shown first
 */
export function BlockSidebar( {
	schema,
	clientId,
	attributes,
	setAttributes,
	themeManager,
	startValues,
	...props
} ) {
	const { expectedValues = getDefaults( schema ), handlers } = themeManager || {};
	const { getBlockAttributes } = useSelect( blockEditorStore );
	const expected = useMemo( () => {
		const values = { ...expectedValues };
		// A new block starts with these texts in the person's language
		Object.entries( startValues || {} ).forEach( ( [ name, value ] ) => {
			if ( attributes[ name ] !== expectedValues[ name ] ) {
				values[ name ] = value;
			}
		} );
		return values;
		// eslint-disable-next-line react-hooks/exhaustive-deps -- startValues never change
	}, [ expectedValues, attributes ] );
	// Some lists of WordPress 6.3 repeat the last choice each time they are drawn: storing equal
	// values again would draw them again, without end
	const save = ( updates ) => {
		const current = getBlockAttributes( clientId ) || attributes;
		const changed = Object.entries( updates ).filter(
			( [ name, value ] ) => ! isSame( value, current[ name ] )
		);
		if ( changed.length > 0 ) {
			setAttributes( Object.fromEntries( changed ) );
		}
	};
	const selector = themeManager && {
		blockType: schema.blockType,
		currentTheme: attributes.currentTheme,
		isCustomized: themeManager.isCustomized,
		themes: themeManager.themes,
		themesLoaded: themeManager.themesLoaded,
		sessionCache: themeManager.sessionCache,
		onThemeChange: handlers.handleThemeChange,
		onSaveNew: handlers.handleSaveNewTheme,
		onUpdate: handlers.handleUpdateTheme,
		onReset: handlers.handleResetCustomizations,
	};
	return (
		<InspectorControls>
			<Sidebar
				schema={ schema }
				clientId={ clientId }
				attributes={ attributes }
				expected={ expected }
				save={ save }
				selector={ selector }
				{ ...props }
			/>
		</InspectorControls>
	);
}
