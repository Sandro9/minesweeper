/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.dev/license
 */
import { type PlatformPath } from 'node:path';
import type { BrowserConfigOptions, Vite } from 'vitest/node';
import type { NormalizedCachedOptions } from '../../../../utils/normalize-cache';
import type { ResultFile } from '../../../application/results';
import type { NormalizedUnitTestBuilderOptions } from '../../options';
interface PluginOptions {
    workspaceRoot: string;
    projectSourceRoot: string;
    projectName: string;
    buildResultFiles: ReadonlyMap<string, ResultFile>;
    testFileToEntryPoint: ReadonlyMap<string, string>;
    setupFiles: readonly string[];
}
interface VitestConfigPluginOptions {
    browser: BrowserConfigOptions | undefined;
    cacheOptions: NormalizedCachedOptions;
    coverage: NormalizedUnitTestBuilderOptions['coverage'];
    projectName: string;
    projectSourceRoot: string;
    reporters?: string[] | [string, object][];
    setupFiles: string[];
    projectPlugins: Vite.PluginOption[];
    include: string[];
    optimizeDepsInclude: string[];
    watch: boolean;
    isolate: boolean | undefined;
    preserveSymlinks?: boolean;
    /** The `conditions` option of the build target. */
    conditions?: string[];
}
export declare function createVitestConfigPlugin(options: VitestConfigPluginOptions): Promise<Vite.Plugin>;
/**
 * Creates a plugin that resolves packages with the same conditions as the test build.
 *
 * Vitest adds its own default conditions (`node` and `development|production`) in a `pre` plugin,
 * and Vite concatenates the conditions of each configuration. The conditions are replaced in a
 * `post` hook instead, so that the `conditions` build option, including an empty list, applies
 * as it does in the build.
 *
 * @param customConditions The `conditions` option of the build target.
 * @param browser Whether the tests run in a browser.
 */
export declare function createPackageConditionsPlugin(customConditions: string[] | undefined, browser: boolean): Vite.Plugin;
/**
 * Rebases a file path from `fromRoot` to `toRoot` in POSIX format.
 *
 * The path is rebased using its location relative to `fromRoot`. This includes a path outside of
 * `fromRoot` (reached through `..` segments), which matches how Vitest resolves the root relative
 * test `include` entries. Only a path that cannot be expressed relative to `fromRoot`, such as a
 * file on a different Windows drive, is left unchanged (as POSIX).
 *
 * @param filePath The absolute file path to rebase.
 * @param fromRoot The root that `filePath` is currently based on.
 * @param toRoot The root to rebase `filePath` onto.
 * @param pathImpl The path implementation to use. Defaults to that of the host platform.
 * @returns The rebased file path in POSIX format.
 */
export declare function rebasePath(filePath: string, fromRoot: string, toRoot: string, pathImpl?: PlatformPath): string;
export declare function createVitestPlugins(pluginOptions: PluginOptions): Vite.Plugin[];
export {};
