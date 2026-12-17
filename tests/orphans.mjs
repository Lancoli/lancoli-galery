#!/usr/bin/env node
/**
 * No orphan script: every file of js/ is loaded by a page (<script src>), imported by another
 * script, or listed as a dynamic import; and every <script src> of a page points to a file that
 * exists locally (remote URLs are skipped).
 * Usage: node tests/orphans.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'fs';
import { join, dirname, resolve, relative, sep } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };

const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const rel = (p) => relative(ROOT, p).split(sep).join('/');

const used = new Set();
const pages = readdirSync(ROOT).filter((f) => f.endsWith('.html'));
for (const page of pages) {
  const html = readFileSync(join(ROOT, page), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const m of html.matchAll(/<script[^>]*\ssrc=["']([^"']+)["']/g)) {
    const src = m[1].split(/[?#]/)[0];
    if (/^(https?:)?\/\//.test(src)) continue;
    // 404.html uses absolute URLs carrying the deployment base: /Lancoli/js/x.js
    const file = resolve(ROOT, src.replace(/^\/Lancoli\//, ''));
    check(existsSync(file), `${page}: <script src="${src}"> exists`);
    used.add(rel(file));
  }
}

const scripts = walk(join(ROOT, 'js')).filter((f) => f.endsWith('.js'));
// static and dynamic imports between scripts, resolved from the importing file
for (const f of scripts) {
  const code = readFileSync(f, 'utf8');
  for (const m of code.matchAll(/(?:from\s*|import\s*\(\s*|import\s+)['"](\.[^'"]+)['"]/g)) {
    used.add(rel(resolve(dirname(f), m[1])));
  }
}
// scripts that name another script by path (workers, loaders)
const names = scripts.map(rel);
for (const f of scripts) {
  const code = readFileSync(f, 'utf8');
  for (const n of names) if (n !== rel(f) && code.includes(n.replace(/^js\//, ''))) used.add(n);
}
for (const n of names) check(used.has(n), `${n} is loaded by a page or imported (no orphan)`);

console.log(failed ? `orphans: ${failed} failure(s) / ${checks}` : `orphans: OK\n  ${checks} checks`);
process.exit(failed ? 1 : 0);
