/**
 * ARIA Helpers
 *
 * Utility functions for generating accessible ARIA attributes.
 * Ensures proper relationships between interactive elements and their content.
 *
 * @package
 * @since 1.0.0
 */

/**
 * Generate ARIA attributes for accordion button (title)
 *
 * @param {string}  id     - Unique accordion ID
 * @param {boolean} isOpen - Whether accordion is currently open
 * @return {Object} ARIA attributes object
 *
 * @example
 * getAccordionButtonAria('acc-a7b3', true)
 * // Returns: {
 * //   'aria-expanded': 'true',
 * //   'aria-controls': 'acc-a7b3-content',
 * //   id: 'acc-a7b3-header'
 * // }
 */
export function getAccordionButtonAria( id, isOpen ) {
	return {
		'aria-expanded': isOpen ? 'true' : 'false',
		'aria-controls': `${ id }-content`,
		id: `${ id }-header`,
	};
}

/**
 * Generate ARIA attributes for accordion content panel
 *
 * @param {string} id - Unique accordion ID
 * @return {Object} ARIA attributes object
 *
 * @example
 * getAccordionPanelAria('acc-a7b3')
 * // Returns: {
 * //   role: 'region',
 * //   'aria-labelledby': 'acc-a7b3-header',
 * //   id: 'acc-a7b3-content'
 * // }
 */
export function getAccordionPanelAria( id ) {
	return {
		role: 'region',
		'aria-labelledby': `${ id }-header`,
		id: `${ id }-content`,
	};
}
