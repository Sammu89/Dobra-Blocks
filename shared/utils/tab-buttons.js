/**
 * Tab buttons, shared by the editor and the page
 *
 * @package
 * @since 1.0.0
 */

import { renderSingleIcon } from './icon-renderer';

/**
 * Render the buttons of a tabs block
 *
 * @param {Object}   props
 * @param {Object[]} props.tabs           Tabs to show: { tabId, title, isDisabled, icon, subtitle, badge }
 * @param {number}   props.currentTab     Index of the open tab
 * @param {string}   props.headingLevel   none or h1 to h6
 * @param {string}   props.iconPosition   left or right
 * @param {Function} props.renderIcon     Returns the icon
 * @param {Function} props.renderText     Editor only: (tab, index) => editable title
 * @param {Function} props.getButtonProps Editor only: (tab, index) => extra button props
 * @param {boolean}  props.isStacked      Editor only: one title under another, each before its panel
 * @return {JSX.Element[]|null} Buttons
 */
export function renderTabButtons( {
	tabs = [],
	currentTab,
	headingLevel = 'none',
	iconPosition = 'right',
	renderIcon,
	renderText,
	getButtonProps,
	isStacked,
} ) {
	if ( tabs.length === 0 ) {
		return null;
	}

	return tabs.map( ( tab, index ) => {
		const isSelected = index === currentTab;
		const tabId = tab.tabId || `tab-${ index }`;
		const content = (
			<>
				{ tab.icon?.value && (
					<span className="tab-own-icon-wrapper" aria-hidden="true">
						{ renderSingleIcon( tab.icon, 'inactive', 'tab-own' ) }
					</span>
				) }
				{ renderText ? (
					renderText( tab, index )
				) : (
					<span className="tab-title tab-button-text">
						{ tab.title || `Tab ${ index + 1 }` }
					</span>
				) }
				{ tab.badge && ' ' }
				{ tab.badge && <span className="tab-badge">{ tab.badge }</span> }
			</>
		);
		const button = (
			<button
				type="button"
				className={ `tab-button${ isSelected ? ' active' : '' }` }
				role="tab"
				id={ `tab-${ tabId }` }
				aria-controls={ `panel-${ tabId }` }
				aria-selected={ isSelected ? 'true' : 'false' }
				tabIndex={ isSelected ? 0 : -1 }
				{ ...getButtonProps?.( tab, index ) }
			>
				{ iconPosition === 'left' && renderIcon() }
				{ tab.subtitle ? (
					// Keeps the subtitle under the title and the icon beside both
					<span className="tab-body">
						{ content }{ ' ' }
						<span className="tab-subtitle">{ tab.subtitle }</span>
					</span>
				) : (
					content
				) }
				{ iconPosition === 'right' && renderIcon() }
			</button>
		);

		const Wrapper = headingLevel === 'none' ? 'span' : headingLevel;
		return (
			<Wrapper
				key={ tabId }
				className={ headingLevel === 'none' ? undefined : 'tab-heading' }
				// Between the panels, which the stylesheet of the editor puts in the odd places
				style={ isStacked ? { order: index * 2 } : undefined }
			>
				{ button }
			</Wrapper>
		);
	} );
}
