/**
 * Runs Vitest from this folder as Windows itself spells it. Started from `x:\` rather than `X:\`,
 * as VS Code's terminal often is, Vitest loads itself twice, once by each spelling, and every test
 * file fails with "Cannot read properties of undefined (reading 'config')".
 */
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

process.chdir(realpathSync.native('.'));
await import(pathToFileURL(resolve('node_modules/vitest/vitest.mjs')).href);
