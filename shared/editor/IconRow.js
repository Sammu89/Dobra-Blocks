/**
 * An icon as a row that opens its choices, as WordPress does with colours
 *
 * @package
 * @since 1.0.0
 */

import { Button, Dropdown } from '@wordpress/components';
import { IconControl } from './IconControl';
import { HStack } from './native';
import { renderSingleIcon } from '../utils/icon-renderer';

/**
 * @param {Object} props Props of IconControl
 */
export function IconRow( props ) {
	const {
		label,
		values,
		options: [ { name } ],
	} = props;
	return (
		<Dropdown
			style={ { width: '100%' } }
			popoverProps={ { placement: 'left-start', offset: 36, shift: true } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Button className="dobra-blocks-icon-row" aria-expanded={ isOpen } onClick={ onToggle }>
					<HStack justify="flex-start">
						<span className="dobra-blocks-icon-row__icon">
							{ renderSingleIcon( values[ name ], 'inactive', 'dobra-row' ) }
						</span>
						<span>{ label }</span>
					</HStack>
				</Button>
			) }
			renderContent={ () => (
				<div className="dobra-blocks-icon-popover">
					<IconControl { ...props } />
				</div>
			) }
		/>
	);
}
