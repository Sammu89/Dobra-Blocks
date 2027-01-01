/**
 * Option names and descriptions in the user's language
 *
 * The schemas are written in English. The build lists every text in them in
 * config/labels-generated.js, where translation tools can find them.
 *
 * @package
 * @since 1.0.0
 */

import { __ as translate } from '@wordpress/i18n';
import { getLabels } from '../config/labels-generated';

let labels = null;

/**
 * Translate a text that comes from a schema
 *
 * @param {string} text English text
 * @return {string} Translation, or the same text when there is none
 */
export function translateLabel( text ) {
	labels = labels || getLabels();
	return labels[ text ] ?? translate( text, 'dobra-blocks' );
}
