/**
 * What JSX becomes when it is compiled, made with the React of WordPress
 *
 * The usual "react/jsx-runtime" would put a part of one React version in the build, which stops
 * working when WordPress changes to another. createElement() exists in all of them.
 *
 * @package
 * @since 1.0.0
 */

import { createElement, Fragment } from 'react';

const jsx = ( type, props, key ) =>
	createElement( type, key === undefined ? props : { ...props, key } );

export { Fragment, jsx, jsx as jsxs, jsx as jsxDEV };
