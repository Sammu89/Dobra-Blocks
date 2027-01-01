/**
 * Texts about themes that the sidebar and the themes screen share
 *
 * @package
 * @since 1.0.0
 */

import { __, _n, sprintf } from '@wordpress/i18n';

/**
 * Where a theme is used
 *
 * @param {number} pages  Number of pages and posts
 * @param {number} shared Number of patterns, templates and widgets
 * @return {string} Such as "3 pages and 1 pattern or template", empty when there are none
 */
export function getUsageText( pages, shared ) {
	const texts = [
		/* translators: %d: Number of pages and posts */
		pages > 0 && sprintf( _n( '%d page', '%d pages', pages, 'dobra-blocks' ), pages ),
		shared > 0 &&
			sprintf(
				/* translators: %d: Number of patterns, templates and widgets */
				_n( '%d pattern or template', '%d patterns or templates', shared, 'dobra-blocks' ),
				shared
			),
	].filter( Boolean );
	return texts.length === 2
		? /* translators: 1: Such as "3 pages", 2: Such as "1 pattern or template" */
		  sprintf( __( '%1$s and %2$s', 'dobra-blocks' ), ...texts )
		: texts[ 0 ] || '';
}
