/**
 * TOC Block - Frontend Functionality
 *
 * Handles client-side functionality:
 * - Heading detection and TOC generation, where the server did not write the list
 * - Smooth scroll to anchors
 * - Active link highlighting (scroll spy)
 * - Collapsible toggle behavior
 * - Compact bar on phones and reading progress
 * - Subheadings that fold, reading time
 * - Auto-add IDs to headings
 *
 * @package
 * @since 1.0.0
 */

import { readBehaviors } from '@shared/utils/behaviors';
import { tocBehaviors } from '@shared/config/behaviors-generated';
import { getHeadingText } from '@shared/utils/heading-text';
import { getIndentLevels } from '@shared/utils/toc-indent';
import { onReady, watchDevice } from '@shared/page/device';
import { followLinks, reveal } from '@shared/page/direct-links';
import { createCompactBar } from '@shared/page/toc-compact';
import { foldSublevels } from '@shared/page/toc-fold';
import { makeAnchor } from '@shared/utils/anchor';
import { getReadingMinutes } from '@shared/utils/reading-time';
import { getEntries } from '@shared/utils/toc-entries';
import { getMotion, isVisible, prefersReducedMotion, togglePanel } from '@shared/page/motion';
import { readOnTap } from '@shared/page/read-text';

/* global history */

// Main content area only, not header, footer or sidebar
const CONTENT =
	'.entry-content, .post-content, .page-content, article .content, main.content, .site-content article';

// Headings in these parts are not of the article
const SKIPPED = 'header, footer, nav, aside, .sidebar, .widget, .dobra-toc';

const getContentArea = ( block ) => block.closest( CONTENT ) || document.querySelector( CONTENT );

/**
 * Options of a block on the page
 *
 * @param {HTMLElement} block Root element
 * @return {Object} Options
 */
const getConfig = ( block ) => ( {
	...readBehaviors( tocBehaviors, block ),
	showIcon: block.getAttribute( 'data-show-icon' ) !== 'false',
} );

/**
 * Initialize all TOC blocks on the page
 */
function initializeTOCBlocks() {
	document.querySelectorAll( '.dobra-toc' ).forEach( ( block ) => {
		try {
			initTOC( block, getConfig( block ) );
		} catch ( error ) {
			// Continue with next block
		}
	} );
}

/**
 * Initialize a single TOC block
 * @param block
 * @param config
 */
function initTOC( block, config ) {
	const list = block.querySelector( '.toc-list' );
	const area = getContentArea( block );
	let headings;
	if ( list?.dataset.ready ) {
		headings = readList( list );
	} else {
		headings = findHeadings( block, area, config );
		if ( list ) {
			renderTOCList( list, headings, config );
		}
		if ( config.showReadingTime && area ) {
			addReadingTime( block, area );
		}
		block.hidden = headings.length < config.minHeadings;
	}
	if ( block.hidden ) {
		return;
	}

	const compact =
		config.compactOnMobile && area && headings.length > 0
			? createCompactBar(
					block,
					area,
					headings.map( ( heading ) => heading.element ).filter( Boolean ),
					config
			  )
			: null;
	const folds = config.foldSublevels ? foldSublevels( block, config.animationType ) : null;

	if ( config.smoothScroll ) {
		setupSmoothScroll( block, config, compact );
	}
	if ( config.isCollapsible ) {
		setupCollapsible( block, config );
	}
	followReading( { block, area, headings, config, compact, folds } );
}

/**
 * Entries of a list the server wrote: server/toc-list.php
 *
 * @param {HTMLElement} list List
 * @return {Object[]} Entries
 */
const readList = ( list ) =>
	[ ...list.querySelectorAll( '.toc-link' ) ].map( ( link ) => ( {
		id: link.dataset.headingId,
		text: link.textContent,
		// Entries of other pages of the article have no id
		element: link.dataset.headingId ? document.getElementById( link.dataset.headingId ) : null,
	} ) );

/**
 * Entries of a list the server could not write: outside the article, in a template or a widget
 *
 * @param {HTMLElement} block  Root element
 * @param {HTMLElement} area   Article
 * @param {Object}      config Options of the block
 * @return {Object[]} Entries
 */
function findHeadings( block, area, config ) {
	nameHeadings( area );
	return getEntries( detectHeadings( block, config ), parseEdits( block ) ).filter(
		( entry ) => ! entry.isHidden
	);
}

/**
 * Give a name to every heading that has none, listed or not, as the server does
 *
 * @param {HTMLElement|null} area Article
 */
function nameHeadings( area ) {
	area?.querySelectorAll( 'h1, h2, h3, h4, h5, h6' ).forEach( ( heading ) => {
		const text = heading.closest( SKIPPED ) ? '' : getHeadingText( heading );
		if ( text && ! heading.id ) {
			heading.id = makeAnchor( text, ( name ) => document.getElementById( name ) );
		}
	} );
}

/**
 * Add the reading time
 *
 * @param {HTMLElement} block Root element
 * @param {HTMLElement} area  Article
 */
function addReadingTime( block, area ) {
	const copy = area.cloneNode( true );
	copy.querySelectorAll( '.dobra-toc, script, style' ).forEach( ( element ) => element.remove() );
	const time = document.createElement( 'span' );
	time.className = 'toc-reading-time';
	// The server adds the translated text
	time.textContent = ( block.dataset.readingText || '%s min read' ).replace(
		'%s',
		getReadingMinutes( copy.innerHTML )
	);
	( block.querySelector( '.toc-title-text' ) || block.querySelector( '.toc-header-wrapper' ) ).append(
		' ',
		time
	);
}

/**
 * Detect headings in the page content
 * @param tocBlock
 * @param config
 */
function detectHeadings( tocBlock, config ) {
	const contentArea = getContentArea( tocBlock );

	if ( ! contentArea ) {
		return [];
	}

	// Build heading selector based on includeH1-H6 attributes
	const selectors = [];
	[ 'h1', 'h2', 'h3', 'h4', 'h5', 'h6' ].forEach( ( level ) => {
		const includeAttr = config[ `include${ level.toUpperCase() }` ];
		if ( includeAttr !== false ) {
			selectors.push( level );
		}
	} );

	// If no headings are selected, return empty
	if ( selectors.length === 0 ) {
		return [];
	}

	const allHeadings = contentArea.querySelectorAll( selectors.join( ', ' ) );
	const detectedHeadings = [];

	allHeadings.forEach( ( heading ) => {
		if ( heading.closest( SKIPPED ) ) {
			return;
		}

		const level = parseInt( heading.tagName.charAt( 1 ), 10 );

		// Detect if this is an accordion or tab heading
		// Accordion structure: <h2 class="accordion-heading"><button class="accordion-title">...</button></h2>
		// Tabs structure: <h2 class="tab-heading"><button class="tab-button">...</button></h2>
		const isAccordionHeading = heading.matches( '.accordion-heading, .wp-block-accordion-heading' );
		const isTabHeading = heading.classList.contains( 'tab-heading' );

		// Skip accordion headings if includeAccordions is false
		if ( isAccordionHeading && ! config.includeAccordions ) {
			return;
		}

		// Skip tab headings if includeTabs is false
		if ( isTabHeading && ! config.includeTabs ) {
			return;
		}

		const text = getHeadingText( heading );
		if ( ! text ) {
			return;
		}

		const id = heading.id || '';
		const classes = Array.from( heading.classList );

		// Apply filter
		if ( ! matchesFilter( { level, classes }, config ) ) {
			return;
		}

		detectedHeadings.push( {
			level,
			text,
			id,
			classes,
			key: getKey( heading ),
			element: heading,
		} );
	} );

	return detectedHeadings;
}

/**
 * Name the editor knows a heading by
 *
 * @param {HTMLElement} heading Heading
 * @return {string} Its id, or the automatic id of its accordion or tab
 */
function getKey( heading ) {
	if ( heading.classList.contains( 'accordion-heading' ) ) {
		return heading.closest( '.dobra-accordion' )?.dataset.accordionId || heading.id;
	}
	if ( heading.classList.contains( 'tab-heading' ) ) {
		const button = heading.querySelector( '.tab-button' );
		if ( button?.id.startsWith( 'tab-' ) ) {
			return button.id.replace( 'tab-', '' );
		}
		// A tab of WordPress: the anchor the person gave it, never an automatic one
		const panelId = button?.getAttribute( 'aria-controls' ) || '';
		return /^(tabs_\d+-tab-\d+)?$/.test( panelId ) ? heading.id : panelId;
	}
	return heading.id;
}

function parseEdits( block ) {
	try {
		return JSON.parse( decodeURIComponent( block.dataset.tocEdits || '' ) ) || {};
	} catch ( error ) {
		return {}; // No changes
	}
}

/**
 * Check if heading matches filter criteria
 * Note: Heading level filtering is now handled by includeH1-H6 attributes in the selector,
 * so this function only needs to check class-based filters.
 * @param heading
 * @param config
 */
function matchesFilter( heading, config ) {
	const { filterMode, includeClasses, excludeClasses } = config;

	// Class-based filtering only applies when filterMode is set
	if ( filterMode === 'Include by class' ) {
		// Must match class
		const classMatches = includeClasses
			? includeClasses.split( ',' ).some( ( cls ) => heading.classes.includes( cls.trim() ) )
			: false;

		return classMatches;
	}

	if ( filterMode === 'Exclude by class' ) {
		// Exclude if class matches
		if ( excludeClasses ) {
			const classMatches = excludeClasses
				.split( ',' )
				.some( ( cls ) => heading.classes.includes( cls.trim() ) );
			if ( classMatches ) {
				return false;
			}
		}

		return true;
	}

	// Include all headings (default mode)
	return true;
}

/**
 * Render TOC list from headings
 * @param listContainer
 * @param headings
 * @param config
 */
function renderTOCList( listContainer, headings, config ) {
	// Clear placeholder
	listContainer.innerHTML = '';

	// Set CSS variables for hierarchical numbering
	listContainer.style.setProperty( '--toc-h1-numbering', config.h1NumberingStyle || 'decimal' );
	listContainer.style.setProperty( '--toc-h2-numbering', config.h2NumberingStyle || 'decimal' );
	listContainer.style.setProperty( '--toc-h3-numbering', config.h3NumberingStyle || 'decimal' );
	listContainer.style.setProperty( '--toc-h4-numbering', config.h4NumberingStyle || 'decimal' );
	listContainer.style.setProperty( '--toc-h5-numbering', config.h5NumberingStyle || 'decimal' );
	listContainer.style.setProperty( '--toc-h6-numbering', config.h6NumberingStyle || 'decimal' );

	// Add hierarchical numbering class and cascade data attributes
	listContainer.classList.add( 'toc-hierarchical-numbering' );
	listContainer.setAttribute( 'data-h1-numbering', config.h1NumberingStyle || 'decimal' );
	listContainer.setAttribute( 'data-h2-numbering', config.h2NumberingStyle || 'decimal' );
	listContainer.setAttribute( 'data-h3-numbering', config.h3NumberingStyle || 'decimal' );
	listContainer.setAttribute( 'data-h4-numbering', config.h4NumberingStyle || 'decimal' );
	listContainer.setAttribute( 'data-h5-numbering', config.h5NumberingStyle || 'decimal' );
	listContainer.setAttribute( 'data-h6-numbering', config.h6NumberingStyle || 'decimal' );

	// Determine base level (lowest heading level present) to avoid leading zeroes
	let baseLevel = headings.length > 0 ? Math.min( ...headings.map( ( h ) => h.level || 6 ) ) : 1;
	if ( ( config.h1NumberingStyle || 'decimal' ) === 'none' && baseLevel <= 1 ) {
		baseLevel = 2;
	}
	listContainer.setAttribute( 'data-base-level', baseLevel );

	if ( headings.length === 0 ) {
		const empty = document.createElement( 'li' );
		empty.className = 'toc-empty';
		// The server adds the translated text
		empty.textContent =
			listContainer.closest( '.dobra-toc' )?.dataset.emptyText || 'No headings found.';
		listContainer.append( empty );
		return;
	}

	// Build nested structure
	const fragment = document.createDocumentFragment();

	// Get indentation settings
	const enableHierarchical = config && config.enableHierarchicalIndent;
	const indentAmount = ( config && config.levelIndent ) || '1.25rem';

	const indentLevels = getIndentLevels(
		headings.map( ( heading ) => heading.level ),
		enableHierarchical
	);

	headings.forEach( ( heading, index ) => {
		const li = document.createElement( 'li' );
		// Use actual heading level (h1-h6) directly without normalization
		li.className = `toc-item toc-h${ heading.level }`;

		const indentLevel = indentLevels[ index ];

		// Apply indentation via inline style
		if ( indentLevel > 0 ) {
			li.style.paddingLeft = `calc(${ indentLevel } * ${ indentAmount })`;
		}

		const link = document.createElement( 'a' );
		link.href = `#${ heading.id }`;
		link.className = 'toc-link';
		link.textContent = heading.text;
		link.setAttribute( 'data-heading-id', heading.id );

		li.appendChild( link );
		fragment.appendChild( li );
	} );

	listContainer.appendChild( fragment );
}

/**
 * Open or close a table of contents
 *
 * @param {HTMLElement} block      Root element
 * @param {boolean}     shouldOpen Whether it opens
 * @param {Object}      config     Options of the block
 */
function setOpen( block, shouldOpen, config ) {
	block.classList.toggle( 'is-open', shouldOpen );
	block.querySelector( '.toc-toggle-button' ).setAttribute( 'aria-expanded', String( shouldOpen ) );
	togglePanel(
		block.querySelector( '.toc-content' ),
		shouldOpen,
		getMotion( block, 'toc', config.animationType )
	);
}

/**
 * Setup smooth scroll behavior
 * @param block
 * @param config
 * @param compact
 */
function setupSmoothScroll( block, config, compact ) {
	if ( ! block || ! config ) {
		return;
	}

	// The others lead to another page of the article
	const links = block.querySelectorAll( '.toc-link[href^="#"]' );

	if ( ! links || links.length === 0 ) {
		return;
	}

	links.forEach( ( link ) => {
		if ( ! link ) {
			return;
		}

		link.addEventListener( 'click', ( e ) => {
			try {
				e.preventDefault();

				const href = link.getAttribute( 'href' );
				if ( ! href || href.length <= 1 ) {
					return;
				}

				const targetId = href.slice( 1 );
				const targetElement = document.getElementById( targetId );

				if ( ! targetElement ) {
					return;
				}

				// Inside accordions or tabs, open them first
				const place = reveal( targetElement ) || targetElement;
				window.scrollTo( {
					top:
						place.getBoundingClientRect().top +
						window.scrollY -
						config.scrollOffset -
						( compact?.getOffset() || 0 ),
					behavior: prefersReducedMotion() ? 'auto' : 'smooth',
				} );

				// Update URL hash without jumping
				if ( history.pushState ) {
					history.pushState( null, null, `#${ targetId }` );
				} else {
					window.location.hash = targetId;
				}

				// Focus target for accessibility
				targetElement.focus( { preventScroll: true } );

				// Handle click behavior - collapse TOC if configured
				if (
					! compact?.isActive() &&
					config.clickBehavior === 'navigate-and-collapse' &&
					config.isCollapsible &&
					config.showIcon
				) {
					// Wait for scroll to complete before collapsing
					setTimeout( () => {
						try {
							if ( block.classList.contains( 'is-open' ) ) {
								setOpen( block, false, config );
							}
						} catch ( error ) {}
					}, 600 ); // Match scroll duration
				}
			} catch ( error ) {}
		} );
	} );
}

/**
 * Follow the reading: current entry, progress line and compact bar
 *
 * @param {Object}      options
 * @param {HTMLElement} options.block    Root element
 * @param {HTMLElement} options.area     Article
 * @param {Object[]}    options.headings Entries of the list
 * @param {Object}      options.config   Options of the block
 * @param {Object|null} options.compact  Result of createCompactBar()
 * @param {Object|null} options.folds    Result of foldSublevels()
 */
function followReading( { block, area, headings, config, compact, folds } ) {
	const progress = config.showProgress && area ? addProgressLine( block ) : null;
	if ( ! config.autoHighlight && ! compact && ! progress && ! folds ) {
		return;
	}

	// The entries can be in another order than the article
	const entries = headings
		.filter( ( heading ) => heading.element )
		.sort( ( a, b ) =>
			// eslint-disable-next-line no-bitwise -- the browser answers with a bit mask
			a.element.compareDocumentPosition( b.element ) & window.Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
		);
	const links = [ ...block.querySelectorAll( '.toc-link' ) ];
	let current;

	const setCurrent = ( entry ) => {
		if ( entry === current ) {
			return;
		}
		current = entry;
		compact?.setCurrent( entry?.text || '' );
		const active = entry && links.find( ( link ) => link.dataset.headingId === entry.id );
		if ( config.autoHighlight ) {
			links.forEach( ( link ) => {
				link.classList.toggle( 'active', link === active );
				if ( link === active ) {
					link.setAttribute( 'aria-current', 'location' );
				} else {
					link.removeAttribute( 'aria-current' );
				}
			} );
		}
		// Only where the list stays in sight: above the text, opening a section would move it
		if ( folds && ( compact?.isActive() || config.positionType !== 'normal' ) ) {
			folds.follow( active );
		}
	};

	const update = () => {
		compact?.update();
		// A heading a link has just gone to counts as reached
		const line = Math.max( 100, config.scrollOffset + ( compact?.getOffset() || 0 ) + 10 );
		setCurrent(
			entries
				.filter(
					// Not the ones in closed accordions or tabs
					( { element } ) =>
						isVisible( element ) && element.getBoundingClientRect().top <= line
				)
				.pop()
		);
		if ( progress ) {
			const { top, height } = area.getBoundingClientRect();
			const distance = height - window.innerHeight;
			const share = distance > 0 ? Math.min( 1, Math.max( 0, -top / distance ) ) : 1;
			progress.style.transform = `scaleX(${ share })`;
		}
	};

	let isWaiting = false;
	const schedule = () => {
		if ( ! isWaiting ) {
			isWaiting = true;
			window.requestAnimationFrame( () => {
				isWaiting = false;
				update();
			} );
		}
	};
	update();
	window.addEventListener( 'scroll', schedule, { passive: true } );
	window.addEventListener( 'resize', schedule );
	// "device.js" changes it a moment after the window changes size
	new window.MutationObserver( schedule ).observe( block, {
		attributeFilter: [ 'data-dobra-device' ],
	} );
}

function addProgressLine( block ) {
	const track = document.createElement( 'div' );
	track.className = 'toc-progress-track';
	track.setAttribute( 'aria-hidden', 'true' );
	const line = document.createElement( 'div' );
	line.className = 'toc-progress';
	track.append( line );
	block.querySelector( '.toc-header-wrapper' ).after( track );
	return line;
}

/**
 * Setup collapsible toggle behavior
 * @param block
 * @param config
 */
function setupCollapsible( block, config ) {
	if ( ! block || ! config ) {
		return;
	}

	const toggleButton = block.querySelector( '.toc-toggle-button' );
	const content = block.querySelector( '.toc-content' );

	if ( ! toggleButton || ! content ) {
		return;
	}

	// Get icon data attributes
	const showIcon = config.showIcon !== false;

	// If showIcon is false, don't allow toggling
	if ( ! showIcon ) {
		// Remove click handlers to prevent collapse/expand
		return;
	}

	// Set initial state
	const isCollapsed = config.initiallyCollapsed;
	if ( isCollapsed ) {
		content.setAttribute( 'hidden', 'true' );
	} else {
		content.removeAttribute( 'hidden' );
		block.classList.add( 'is-open' );
	}
	toggleButton.setAttribute( 'aria-expanded', ! isCollapsed );

	toggleButton.addEventListener( 'click', () =>
		setOpen( block, ! block.classList.contains( 'is-open' ), config )
	);
}

onReady( () => {
	watchDevice( '.dobra-toc' );
	readOnTap();
	initializeTOCBlocks();
	// Headings have their ids now
	followLinks();
} );
