/**
 * Title text and icon, shared by the accordion and the table of contents, in the
 * editor and on the page
 *
 * @package
 * @since 1.0.0
 */

/**
 * Class for the title alignment
 *
 * @param {string} alignment left, center or right
 * @return {string} Class name
 */
export const getTitleAlignClass = ( alignment ) => `title-align-${ alignment || 'left' }`;

/**
 * Content of the title button
 *
 * @param {Object}           props
 * @param {string}           props.prefix       Class prefix: accordion or toc
 * @param {string}           props.iconPosition left, right, box-left or box-right
 * @param {JSX.Element|null} props.icon         Icon, or null when hidden
 * @param {JSX.Element}      props.text         Title text (editable in the editor)
 * @return {JSX.Element} Title content
 */
export function renderTitleContent( { prefix, iconPosition, icon, text } ) {
	// Icon at the edge of the box, text fills the rest
	if ( iconPosition === 'box-left' || iconPosition === 'box-right' ) {
		const slot = icon && <span className={ `${ prefix }-icon-slot` }>{ icon }</span>;
		return (
			<>
				{ iconPosition === 'box-left' && slot }
				<div className={ `${ prefix }-title-text-wrapper` }>{ text }</div>
				{ iconPosition === 'box-right' && slot }
			</>
		);
	}

	// Icon next to the text; both are aligned as one group
	return (
		<div className={ `${ prefix }-title-inline` }>
			{ iconPosition === 'left' && icon }
			{ text }
			{ iconPosition !== 'left' && icon }
		</div>
	);
}

/**
 * Title of an accordion with its badge and subtitle
 *
 * Alone, the title keeps the HTML it always had. server/theme-markup.php moves the whole.
 *
 * @param {Object}      props
 * @param {JSX.Element} props.text     Title text (editable in the editor)
 * @param {string}      props.badge    Badge
 * @param {string}      props.subtitle Subtitle
 * @return {JSX.Element} Title
 */
export function renderTitleBody( { text, badge, subtitle } ) {
	if ( ! badge && ! subtitle ) {
		return text;
	}
	// The spaces separate the texts for screen readers
	return (
		<span className="accordion-title-body">
			{ text }
			{ badge && ' ' }
			{ badge && <span className="accordion-badge">{ badge }</span> }
			{ subtitle && ' ' }
			{ subtitle && <span className="accordion-subtitle">{ subtitle }</span> }
		</span>
	);
}
