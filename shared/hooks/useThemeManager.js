/**
 * Theme logic of a block in the editor
 *
 * Block values are always defaults, then theme, then the block's own customizations. This
 * hook loads the themes, keeps that order true when any of the three changes, and gives the
 * sidebar the actions of the theme buttons.
 *
 * @package
 * @since 1.0.0
 */

import { useEffect, useState, useMemo, useCallback, useRef } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { useSelect, useDispatch, dispatch } from '@wordpress/data';
import { flushSync } from 'react-dom';
import { STORE_NAME } from '../data';
import { calculateDeltas, applyDeltas, getThemeableSnapshot } from '../utils/delta-calculator';
import { getDefaults, getUnthemedNames, isSame } from '../utils/schema';

const showError = ( error ) =>
	dispatch( 'core/notices' ).createErrorNotice(
		error?.message || __( 'The theme could not be saved.', 'dobra-blocks' ),
		{ type: 'snackbar' }
	);

const without = ( cache, ...keys ) =>
	Object.fromEntries( Object.entries( cache ).filter( ( [ key ] ) => ! keys.includes( key ) ) );

/**
 * Options of the block that differ from its theme
 *
 * @param {Object}   attributes     Block attributes
 * @param {Object}   expectedValues Defaults and theme
 * @param {string[]} unthemed       Names a theme never stores
 * @return {Object} Values of the block
 */
function getCustomizations( attributes, expectedValues, unthemed ) {
	return Object.fromEntries(
		Object.entries( attributes ).filter(
			( [ name, value ] ) =>
				value !== undefined &&
				value !== null &&
				expectedValues[ name ] !== undefined &&
				! isSame( value, expectedValues[ name ] ) &&
				! unthemed.includes( name )
		)
	);
}

/**
 * Main hook
 *
 * @param {Object}   config
 * @param {string}   config.blockType     Block type ('accordion', 'tabs', 'toc')
 * @param {Object}   config.schema        Editor schema of the block
 * @param {Object}   config.attributes    Block attributes
 * @param {Function} config.setAttributes WordPress setAttributes function
 * @return {Object} Themes, state and actions
 */
export function useThemeManager( { blockType, schema, attributes, setAttributes } ) {
	const allDefaults = getDefaults( schema );
	const excludeFromCustomizationCheck = getUnthemedNames( schema );

	const { themes, themesLoaded } = useSelect(
		( select ) => {
			const { getThemes, areThemesLoaded } = select( STORE_NAME );
			return {
				themes: getThemes( blockType ),
				themesLoaded: areThemesLoaded( blockType ),
			};
		},
		[ blockType ]
	);
	const { loadThemes, createTheme, updateTheme } = useDispatch( STORE_NAME );

	useEffect( () => {
		if ( ! themesLoaded ) {
			loadThemes( blockType );
		}
	}, [ themesLoaded, loadThemes, blockType ] );

	const currentTheme = themes[ attributes.currentTheme ];
	const expectedValues = useMemo(
		() => ( currentTheme ? applyDeltas( allDefaults, currentTheme.values || {} ) : allDefaults ),
		[ currentTheme, allDefaults ]
	);
	const customizations = useMemo(
		() => getCustomizations( attributes, expectedValues, excludeFromCustomizationCheck ),
		[ attributes, expectedValues, excludeFromCustomizationCheck ]
	);
	const isCustomized =
		themesLoaded &&
		Boolean( ! attributes.currentTheme || currentTheme ) &&
		Object.keys( customizations ).length > 0;

	// Customized look of each theme, for this session only
	const [ sessionCache, setSessionCache ] = useState( {} );

	useEffect( () => {
		if ( ! themesLoaded || Object.keys( attributes.customizations || {} ).length === 0 ) {
			return;
		}
		const snapshot = getThemeableSnapshot( attributes, excludeFromCustomizationCheck );
		const themeKey = attributes.currentTheme || '';
		setSessionCache( ( previous ) =>
			isSame( snapshot, previous[ themeKey ] )
				? previous
				: { ...previous, [ themeKey ]: snapshot }
		);
	}, [ attributes, excludeFromCustomizationCheck, themesLoaded ] );

	const syncedValues = useRef( null );

	// Keep attributes = defaults + theme + customizations, and record customizations
	// (used by save.js for inline CSS)
	useEffect( () => {
		const themeName = attributes.currentTheme;
		const applyValues = ( values, extra = {} ) => {
			const target = { ...values, ...( attributes.customizations || {} ) };
			const updates = { ...extra };
			Object.keys( target ).forEach( ( key ) => {
				if (
					! excludeFromCustomizationCheck.includes( key ) &&
					! isSame( attributes[ key ], target[ key ] )
				) {
					updates[ key ] = target[ key ];
				}
			} );
			if ( Object.keys( updates ).length > 0 ) {
				setAttributes( updates );
				return true;
			}
			return false;
		};

		if ( themeName && ! themesLoaded ) {
			return; // Comparing with defaults now would record the theme as customizations
		}

		// Theme renamed or deleted elsewhere: follow the new name, or go back to Default
		if ( themeName && ! themes[ themeName ] ) {
			const renamed = Object.values( themes ).find( ( theme ) =>
				theme.aliases?.includes( themeName )
			);
			applyValues( applyDeltas( allDefaults, renamed?.values || {} ), {
				currentTheme: renamed?.name || '',
			} );
			return;
		}

		// The theme itself changed (loaded, switched or updated, here or in another post).
		// The block's own customizations stay on top; everything else follows the theme.
		const themeChanged = syncedValues.current !== expectedValues;
		syncedValues.current = expectedValues;
		if ( themeName && themeChanged && applyValues( expectedValues ) ) {
			return;
		}

		// Only update if changed
		if ( ! isSame( customizations, attributes.customizations || {} ) ) {
			setAttributes( { customizations } );
		}
	}, [
		attributes,
		customizations,
		expectedValues,
		excludeFromCustomizationCheck,
		themes,
		themesLoaded,
		allDefaults,
		setAttributes,
	] );

	/**
	 * Give every themeable option the value it has without customizations
	 */
	const applyCleanValues = useCallback(
		( values, extra ) => {
			const updates = { ...extra, customizations: {} };
			new Set( [ ...Object.keys( attributes ), ...Object.keys( values ) ] ).forEach( ( name ) => {
				if (
					! excludeFromCustomizationCheck.includes( name ) &&
					! isSame( attributes[ name ], values[ name ] )
				) {
					updates[ name ] = values[ name ];
				}
			} );
			flushSync( () => setAttributes( updates ) );
		},
		[ attributes, excludeFromCustomizationCheck, setAttributes ]
	);
	const getThemeValues = useCallback(
		() =>
			calculateDeltas(
				getThemeableSnapshot( attributes, excludeFromCustomizationCheck ),
				allDefaults,
				excludeFromCustomizationCheck
			),
		[ attributes, excludeFromCustomizationCheck, allDefaults ]
	);

	/**
	 * Save new theme from current customizations. The window shows the error, if any.
	 */
	const handleSaveNewTheme = useCallback(
		async ( themeName ) => {
			// Without values when the block was brought back to the default look by hand
			const values = getThemeValues();
			await createTheme( blockType, themeName, values );

			// Wait for the store to update
			await new Promise( ( resolve ) => setTimeout( resolve, 50 ) );

			applyCleanValues( applyDeltas( allDefaults, values ), { currentTheme: themeName } );
			setSessionCache( ( previous ) =>
				without( previous, attributes.currentTheme || '', themeName )
			);
		},
		[
			attributes.currentTheme,
			getThemeValues,
			applyCleanValues,
			allDefaults,
			createTheme,
			blockType,
		]
	);

	/**
	 * Update existing theme with current customizations, with one step back
	 */
	const handleUpdateTheme = useCallback( async () => {
		const themeName = attributes.currentTheme;
		const values = getThemeValues();
		const valuesBefore = themes[ themeName ].values;
		const blockBefore = {
			...getThemeableSnapshot( attributes, excludeFromCustomizationCheck ),
			customizations: attributes.customizations,
		};
		try {
			await updateTheme( blockType, themeName, values );
		} catch ( error ) {
			if ( error?.code === 'theme_not_found' ) {
				setAttributes( { currentTheme: '' } );
			}
			throw error;
		}

		// Other blocks using the theme follow it through their own sync effect
		applyCleanValues( applyDeltas( allDefaults, values ) );
		setSessionCache( ( previous ) => without( previous, themeName ) );

		dispatch( 'core/notices' ).createSuccessNotice(
			/* translators: %s: Theme name */
			sprintf( __( 'Theme “%s” updated.', 'dobra-blocks' ), themeName ),
			{
				type: 'snackbar',
				actions: [
					{
						label: __( 'Undo', 'dobra-blocks' ),
						onClick: async () => {
							try {
								await updateTheme( blockType, themeName, valuesBefore );
								setAttributes( blockBefore );
							} catch ( error ) {
								showError( error );
							}
						},
					},
				],
			}
		);
	}, [
		attributes,
		themes,
		excludeFromCustomizationCheck,
		getThemeValues,
		applyCleanValues,
		allDefaults,
		updateTheme,
		blockType,
		setAttributes,
	] );

	/**
	 * Reset customizations to clean theme
	 */
	const handleResetCustomizations = useCallback( () => {
		applyCleanValues( expectedValues );
		setSessionCache( ( previous ) => without( previous, attributes.currentTheme || '' ) );
	}, [ applyCleanValues, expectedValues, attributes.currentTheme ] );

	/**
	 * Change theme (with optional customized variant)
	 */
	const handleThemeChange = useCallback(
		( newThemeName, useCustomized = false ) => {
			if ( newThemeName && ! themes[ newThemeName ] ) {
				setAttributes( { currentTheme: '' } );
				return;
			}

			const cleanValues = applyDeltas( allDefaults, themes[ newThemeName ]?.values || {} );
			const values = ( useCustomized && sessionCache[ newThemeName || '' ] ) || cleanValues;
			const updates = {
				currentTheme: newThemeName,
				customizations: calculateDeltas( values, cleanValues, excludeFromCustomizationCheck ),
			};
			new Set( [ ...Object.keys( attributes ), ...Object.keys( values ) ] ).forEach( ( name ) => {
				if (
					! excludeFromCustomizationCheck.includes( name ) &&
					attributes[ name ] !== values[ name ]
				) {
					updates[ name ] = values[ name ];
				}
			} );
			setAttributes( updates );
		},
		[
			themes,
			sessionCache,
			allDefaults,
			attributes,
			excludeFromCustomizationCheck,
			setAttributes,
		]
	);

	return {
		themes,
		themesLoaded,
		expectedValues,
		isCustomized,
		sessionCache,
		handlers: {
			handleSaveNewTheme,
			handleUpdateTheme,
			handleResetCustomizations,
			handleThemeChange,
		},
	};
}
