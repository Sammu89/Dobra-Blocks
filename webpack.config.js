const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const path = require( 'path' );

// Quiet Sass deprecation noise (legacy JS API, @import) in build output
function silenceSassDeprecations( rules = [] ) {
	return rules.map( ( rule ) => {
		const clonedRule = { ...rule };

		// Recurse into nested rule sets (oneOf, rules)
		if ( Array.isArray( clonedRule.oneOf ) ) {
			clonedRule.oneOf = silenceSassDeprecations( clonedRule.oneOf );
		}
		if ( Array.isArray( clonedRule.rules ) ) {
			clonedRule.rules = silenceSassDeprecations( clonedRule.rules );
		}

		// Normalize use into an array of loader entries
		const uses = Array.isArray( clonedRule.use )
			? clonedRule.use
			: clonedRule.use
			? [ clonedRule.use ]
			: [];
		clonedRule.use = uses.map( ( useEntry ) => {
			if ( typeof useEntry === 'string' ) {
				// String form can't carry options; leave as-is
				return useEntry;
			}

			if ( useEntry?.loader && useEntry.loader.includes( 'sass-loader' ) ) {
				const existingOptions = useEntry.options || {};
				const existingSassOptions = existingOptions.sassOptions || {};

				return {
					...useEntry,
					options: {
						...existingOptions,
						sassOptions: {
							...existingSassOptions,
							quietDeps: true,
							silenceDeprecations: [ 'legacy-js-api', 'import' ],
						},
					},
				};
			}

			return useEntry;
		} );

		return clonedRule;
	} );
}

// Shared configuration
const sharedConfig = {
	stats: 'errors-warnings',
	output: {
		filename: '[name].js',
		path: path.resolve( __dirname, 'build' ),
	},
	resolve: {
		alias: {
			'@shared': path.resolve( __dirname, 'shared' ),
			'@blocks': path.resolve( __dirname, 'blocks' ),
			'@assets': path.resolve( __dirname, 'assets' ),
			// Also for the packages: WordPress only has this script since 6.6
			'react/jsx-runtime$': path.resolve( __dirname, 'shared/utils/jsx-runtime.js' ),
			'react/jsx-dev-runtime$': path.resolve( __dirname, 'shared/utils/jsx-runtime.js' ),
		},
	},
	module: {
		rules: silenceSassDeprecations( defaultConfig.module.rules ),
	},
};

const BLOCKS = [ 'accordion', 'tabs', 'toc' ];
const styles = {};
BLOCKS.forEach( ( block ) => {
	// The page, and the page with the changes the editor needs
	styles[ `blocks/${ block }/${ block }` ] = path.resolve( __dirname, `styles/blocks/${ block }/frontend.scss` );
	styles[ `blocks/${ block }/index` ] = path.resolve( __dirname, `styles/blocks/${ block }/editor.scss` );
} );

// The two WordPress has blocks of its own for
[ 'accordion', 'tabs' ].forEach( ( block ) => {
	styles[ `native/${ block }` ] = path.resolve( __dirname, `styles/native/${ block }.scss` );
	styles[ `native/${ block }-editor` ] = path.resolve( __dirname, `styles/native/${ block }-editor.scss` );
} );

/**
 * One script for the editor, with everything the three blocks share loaded once, and one
 * small script per block for the page.
 */
// The usage statistics only have the line of an error: short lines, and maps that lead from them to
// the source (tools/find-error.js). The maps are not part of the plugin.
defaultConfig.optimization.minimizer.forEach( ( { options } ) => {
	if ( options.minimizer?.options?.output ) {
		options.minimizer.options.output.max_line_len = 200;
	}
} );

module.exports = {
	...defaultConfig,
	...sharedConfig,
	devtool: defaultConfig.mode === 'production' ? 'hidden-source-map' : defaultConfig.devtool,
	entry: {
		'editor/index': path.resolve( __dirname, 'blocks/index.js' ),
		'themes/index': path.resolve( __dirname, 'shared/themes-screen/index.js' ),
		...Object.fromEntries(
			BLOCKS.map( ( block ) => [
				`blocks/${ block }/frontend`,
				path.resolve( __dirname, `blocks/${ block }/frontend.js` ),
			] )
		),
		...styles,
	},
};
