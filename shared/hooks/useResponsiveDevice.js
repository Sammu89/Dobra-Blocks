/**
 * useResponsiveDevice
 *
 * Tracks the current responsive state for editor preview.
 * Returns 'global' (base state), 'tablet', or 'mobile'.
 * Follows the switch in the sidebar and, without it, the preview of WordPress.
 * Global is the base state that applies to all devices unless overridden.
 *
 * @package
 * @since 1.0.0
 */

import { useSelect } from '@wordpress/data';
import { useEffect, useState } from '@wordpress/element';
import { getGlobalResponsiveDevice, onResponsiveDeviceChange } from '../utils/responsive-device';

// Its place in WordPress 6.5 and later, and before
const getPreview = ( select ) =>
	( select( 'core/editor' )?.getDeviceType?.() ||
		select( 'core/edit-post' )?.__experimentalGetPreviewDeviceType?.() ||
		'Desktop' ).toLowerCase();

/**
 * @return {string} What the switch in the sidebar says
 */
export function useChosenDevice() {
	const [ device, setDevice ] = useState( getGlobalResponsiveDevice() );

	useEffect( () => {
		return onResponsiveDeviceChange( setDevice );
	}, [] );

	return device;
}

/**
 * @return {string} What to draw
 */
export function useResponsiveDevice() {
	const device = useChosenDevice();
	const preview = useSelect( getPreview, [] );
	return device === 'global' && [ 'tablet', 'mobile' ].includes( preview ) ? preview : device;
}
