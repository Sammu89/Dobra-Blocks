/**
 * Play the animation of a block in the editor after a change to it
 *
 * @package
 * @since 1.0.0
 */

import { useEffect, useRef } from '@wordpress/element';
import { getMotion, showPanel, togglePanel } from '../page/motion';

/**
 * @param {Object}  props
 * @param {string}  props.blockType  Block type
 * @param {Object}  props.attributes Block attributes
 * @param {boolean} props.isSelected Whether the person is working on this block
 * @param {string}  props.panel      Selector of the panel that moves
 * @return {Object} Ref for the root element of the block
 */
export function useMotionPreview( { blockType, attributes, isSelected, panel: selector } ) {
	const ref = useRef();
	const { animationType, animationDuration, animationCurve, orientation } = attributes;
	const previous = useRef( null );

	useEffect( () => {
		const current = [ animationType, animationDuration, animationCurve ].join();
		const hasChanged = previous.current !== null && previous.current !== current;
		previous.current = current;
		const panel = ref.current?.querySelector( selector );
		if ( ! hasChanged || ! isSelected || ! panel ) {
			return;
		}
		// Dragging the slider: only the last value counts
		const timer = setTimeout( () => {
			const motion = getMotion( ref.current, blockType, animationType );
			if ( blockType === 'tabs' ) {
				showPanel( panel, motion, orientation );
			} else if ( motion ) {
				panel.hidden = true;
				togglePanel( panel, true, motion );
			}
		}, 150 );
		return () => clearTimeout( timer );
		// eslint-disable-next-line react-hooks/exhaustive-deps -- only the animation starts it
	}, [ animationType, animationDuration, animationCurve ] );

	return ref;
}
