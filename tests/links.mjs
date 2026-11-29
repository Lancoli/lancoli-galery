#!/usr/bin/env node
/**
 * Local references: every href/src/poster in an HTML page that points to a
 * file of the site must exist; every script of js/ must parse.
 * Usage: node tests/links.mjs
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const fail = (msg) => { failed++; console.error('  ✗ ' + msg); };

// 1. local references of the pages
const pages = readdirSync(ROOT).filter((f) => f.endsWith('.html'));
let checked = 0;
for (const page of pages) {
  const html = readFileSync(join(ROOT, page), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const m of html.matchAll(/\b(?:href|src|poster)="([^"]+)"/g)) {
    let ref = m[1].split('#')[0].split('?')[0];
    if (!ref || /^(https?:|mailto:|tel:|data:|javascript:|\/\/)/.test(ref)) continue;
    if (ref.startsWith('/LancoliStudio/')) continue; // sibling app, not in this folder
    ref = decodeURIComponent(ref).replace(/^\/Lancoli\//, '/'); // deployment prefix
    const target = ref.startsWith('/') ? join(ROOT, ref) : resolve(ROOT, ref);
    checked++;
    if (!existsSync(target)) fail(`${page}: missing "${ref}"`);
  }
}
console.log(`  ${checked} local references in ${pages.length} pages`);

// 2. every script parses
const scripts = [];
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) scripts.push(p);
  }
};
walk(join(ROOT, 'js'));
for (const s of scripts) {
  try { execFileSync(process.execPath, ['--check', s], { stdio: 'pipe' }); }
  catch (e) { fail(`syntax: ${s.replace(ROOT, '')}`); }
}
console.log(`  ${scripts.length} scripts parsed`);

if (failed) { console.error(`${failed} failure(s)`); process.exit(1); }
console.log('links: OK');
