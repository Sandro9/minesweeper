/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.dev/license
 */
export interface PackageConditionsOptions {
    /**
     * The platform condition to include. Omit it for a platform-neutral build, or when the bundler
     * adds the platform condition itself (as esbuild does).
     */
    platform?: 'browser' | 'node';
    /**
     * The Angular framework version. When set, the `angular:linked-<version>` condition is included
     * so that pre-linked package code is used.
     */
    frameworkVersion?: string;
    /**
     * The `conditions` build option. When set, including an empty array, it replaces the default
     * `module` and `development`/`production` conditions.
     */
    customConditions: readonly string[] | undefined;
    /** Whether scripts are optimized, which selects the `production` or `development` condition. */
    optimization: boolean;
}
/**
 * Returns the package export conditions used to resolve packages for a build.
 *
 * The esbuild build, the dev server prebundling, and the Vitest runner use these conditions
 * so that packages resolve the same way in each of them.
 */
export declare function getPackageConditions(options: PackageConditionsOptions): string[];
