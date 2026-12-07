#!/usr/bin/env node
/**
 * Asset contract: every file a stylesheet (url("…")) or a script (a literal 'assets/…' path)
 * points to exists on disk. HTML references are covered by tests/links.mjs; this closes the
 * gap for CSS and JS, where a renamed image fails silently in the browser.
 * Usage: node tests/assets.mjs
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };
const filesIn = (dir, ext) => readdirSync(join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? filesIn(join(dir, e.name), ext) : e.name.endsWith(ext) ? [join(dir, e.name)] : []));
const isFile = (p) => existsSync(p) && statSync(p).isFile();

// 1. CSS: url("…") relative to the stylesheet (data:, http(s):, # and comments are skipped)
for (const css of filesIn('css', '.css')) {
  const text = readFileSync(join(ROOT, css), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, ref] of text.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/g)) {
    if (/^(data:|https?:|#|%23|\/\/)/.test(ref)) continue;
    check(isFile(resolve(ROOT, dirname(css), ref.split(/[?#]/)[0])), `${css}: url(${ref}) exists`);
  }
}

// 2. JS: literal paths 'assets/…ext' (template strings with ${…} are dynamic: skipped)
for (const js of filesIn('js', '.js')) {
  const text = readFileSync(join(ROOT, js), 'utf8');
  for (const [, ref] of text.matchAll(/['"`]((?:\.\/)?assets\/[^'"`$]+\.[a-z0-9]+)['"`]/gi)) {
    check(isFile(resolve(ROOT, ref)), `${js}: '${ref}' exists`);
  }
}

if (failed) { console.error(`assets: ${failed} failure(s)`); process.exit(1); }
console.log(`assets: OK\n  ${checks} checks`);
