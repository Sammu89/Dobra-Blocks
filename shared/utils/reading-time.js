/**
 * Reading time of an article
 *
 * The server counts it the same way: dobra_blocks_get_reading_minutes() in server/toc-list.php.
 *
 * @package
 * @since 1.0.0
 */

const WORDS_PER_MINUTE = 200;
// In languages written without spaces
const CHARACTERS_PER_MINUTE = 500;

const CHARACTERS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
const WORDS = /[\p{L}\p{M}\p{N}]+(?:['’.,-][\p{L}\p{M}\p{N}]+)*/gu;

/**
 * @param {string} html HTML of the article
 * @return {number} Minutes
 */
export function getReadingMinutes( html ) {
	// Tags become spaces, or the words of two paragraphs would count as one
	const text = html.replace( /<!--[\s\S]*?-->|<[^>]*>/g, ' ' ).replace( /&nbsp;/g, ' ' );
	const words = text.replace( CHARACTERS, ' ' ).match( WORDS )?.length || 0;
	const characters = text.match( CHARACTERS )?.length || 0;
	return Math.max( 1, Math.round( words / WORDS_PER_MINUTE + characters / CHARACTERS_PER_MINUTE ) );
}
