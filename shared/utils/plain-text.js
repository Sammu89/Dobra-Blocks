/**
 * Plain text in the data of a block
 *
 * In the posts of people who cannot save any HTML, WordPress takes what looks like a tag from
 * the data of the block but not from its HTML, and the block becomes invalid. Written as an
 * entity it is kept. Everything that reads these texts decodes them already.
 *
 * @package
 * @since 1.0.0
 */

/**
 * @param {string|undefined} text Text as the person wrote it
 * @return {string|undefined} Text to store
 */
export const toStoredText = ( text ) => text?.replace( /</g, '&lt;' );
