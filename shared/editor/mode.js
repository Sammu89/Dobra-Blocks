/**
 * Simple or advanced options, a choice of each person that applies to every block
 *
 * WordPress keeps it with the person's other editor preferences.
 *
 * @package
 * @since 1.0.0
 */

import { useDispatch, useSelect } from '@wordpress/data';
import { store as preferencesStore } from '@wordpress/preferences';

const SCOPE = 'dobra-blocks';

/**
 * @return {Array} Whether only the simple options show, and a function to change it
 */
export function useSimpleMode() {
	const isSimple = useSelect(
		( select ) => select( preferencesStore ).get( SCOPE, 'mode' ) !== 'advanced',
		[]
	);
	const { set } = useDispatch( preferencesStore );
	return [ isSimple, ( simple ) => set( SCOPE, 'mode', simple ? 'simple' : 'advanced' ) ];
}
