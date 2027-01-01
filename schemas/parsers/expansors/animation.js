/**
 * Animations: the one list all blocks share
 *
 * An "animation-panel" in a schema becomes three options: type, duration and curve. The page
 * plays them with shared/page/motion.js. The curves reach the styles through
 * styles/shared/motion-generated.scss, so the icon turns in step with the panel.
 */

const TYPES = [
	{ value: 'none', label: 'No animation' },
	{ value: 'fade', label: 'Fade' },
	{ value: 'slide', label: 'Slide' },
	{ value: 'slideFade', label: 'Slide + Fade' },
];

const CURVES = [
	{ value: 'smooth', label: 'Smooth', css: 'ease-in-out' },
	{ value: 'fast-start', label: 'Fast start', css: 'ease-out' },
	{ value: 'linear', label: 'Constant speed', css: 'linear' },
	{ value: 'bounce', label: 'Bounce', css: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
];

/**
 * @param {string} macroName Name in the schema
 * @param {Object} macro     Definition: "appliesTo", "description", "default" with type,
 *                           duration and curve, and "typeAlwaysSaved" for blocks whose saved
 *                           posts already have the type
 * @param {string} blockType Block type
 * @return {Object} Options by name
 */
function expandAnimationPanelMacro( macroName, macro, blockType ) {
	const { type, duration, curve } = macro.default;
	const shared = { themeable: true };
	const whenAnimated = {
		...macro.showWhen,
		animationType: TYPES.map( ( { value } ) => value ).filter( ( value ) => value !== 'none' ),
	};
	return {
		animationType: {
			...shared,
			type: 'string',
			default: type,
			label: 'Animation',
			description: macro.description,
			order: 1,
			control: 'ToggleGroupControl',
			options: TYPES,
			outputsCSS: false,
			dataAttr: 'animation-type',
			...( macro.showWhen && { showWhen: macro.showWhen } ),
			...( macro.typeAlwaysSaved && { alwaysSaved: true } ),
		},
		animationDuration: {
			...shared,
			type: 'string',
			default: duration,
			label: 'Duration',
			description: 'Animation duration in milliseconds',
			order: 2,
			control: 'SizeControl',
			min: 0,
			max: 2000,
			step: 50,
			element: macro.element || macro.appliesTo,
			cssVar: `${ blockType }-animation-duration`,
			cssProperty: 'transition-duration',
			showWhen: whenAnimated,
		},
		animationCurve: {
			...shared,
			type: 'string',
			default: curve,
			label: 'Speed curve',
			description: 'How the speed changes during the animation',
			order: 3,
			control: 'SelectControl',
			options: CURVES.map( ( { value, label } ) => ( { value, label } ) ),
			outputsCSS: false,
			dataAttr: 'animation-curve',
			showWhen: whenAnimated,
		},
	};
}

/**
 * Styles that turn the curve of a block into CSS
 *
 * @param {Object[]} schemas Comprehensive schemas
 * @return {string} SCSS
 */
function getCurveStyles( schemas ) {
	const rules = schemas
		.filter( ( { attributes } ) => attributes.animationCurve )
		.flatMap( ( { blockType, attributes } ) => [
			`.dobra-${ blockType } {\n\t--gp-curve: ${
				CURVES.find( ( { value } ) => value === attributes.animationCurve.default ).css
			};\n}\n`,
			...CURVES.map(
				( { value, css } ) =>
					`.dobra-${ blockType }[data-animation-curve="${ value }"] {\n\t--gp-curve: ${ css };\n}\n`
			),
		] );
	return rules.join( '\n' );
}

module.exports = { expandAnimationPanelMacro, getCurveStyles };
