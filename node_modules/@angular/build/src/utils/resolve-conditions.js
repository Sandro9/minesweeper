"use strict";
/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.dev/license
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPackageConditions = getPackageConditions;
/**
 * Returns the package export conditions used to resolve packages for a build.
 *
 * The esbuild build, the dev server prebundling, and the Vitest runner use these conditions
 * so that packages resolve the same way in each of them.
 */
function getPackageConditions(options) {
    const conditions = [
        // Required to support rxjs 7.x which will use es5 code if this condition is not present
        'es2015',
        'es2020',
    ];
    if (options.frameworkVersion) {
        // The pre-linked package condition is based on the framework version.
        // Currently this is specific to each patch version of the framework.
        conditions.push('angular:linked-' + options.frameworkVersion);
    }
    if (options.platform) {
        conditions.push(options.platform);
    }
    if (options.customConditions) {
        conditions.push(...options.customConditions);
    }
    else {
        conditions.push('module', options.optimization ? 'production' : 'development');
    }
    return conditions;
}
//# sourceMappingURL=resolve-conditions.js.map