#!/usr/bin/env node
/**
 * Book of tales contract (js/book.js ↔ projets.html): the book is built from the project cards,
 * so the markup it reads must exist: a .worlds section with a .projects list of at least two cards,
 * each live card linking to an existing page with a cover image on disk, and the importmap that
 * resolves `import('three')`. The page loads the script, and the i18n keys it uses exist in both languages.
 * Usage: node tests/book.mjs
 */
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };
const read = (f) => readFileSync(join(ROOT, f), 'utf8');

const html = read('projets.html').replace(/<!--[\s\S]*?-->/g, '');
const js = read('js/book.js');

check(/<script[^>]+src="js\/book\.js"/.test(html), 'projets.html loads js/book.js');

// 1. The selectors the book relies on
const worlds = html.match(/<section[^>]*class="[^"]*\bworlds\b[^"]*"[\s\S]*?<\/section>/);
check(!!worlds, 'projets.html has a .worlds section');
const section = worlds ? worlds[0] : '';
check(/<div class="projects"/.test(section), '.worlds contains a .projects list');

// 2. The cards
const opens = [...section.matchAll(/class="project-card[\s"]/g)].length;
check(opens >= 2, `at least two cards (found ${opens}); the book needs them`);
for (const m of section.matchAll(/<a\s+class="project-card[^"]*"[^>]*href="([^"]+)"/g)) {
  const href = m[1].split(/[?#]/)[0];
  check(existsSync(join(ROOT, href)), `card href ${href} exists`);
}
for (const m of section.matchAll(/class="project-cover"[\s\S]*?<img[^>]*\ssrc="([^"]+)"/g)) {
  check(existsSync(join(ROOT, m[1])), `card cover ${m[1]} exists`);
}

// 3. three.js comes from the importmap
const map = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
let imports = {};
try { imports = JSON.parse(map ? map[1] : '{}').imports || {}; } catch { /* reported below */ }
check(!!imports.three && /^https:\/\//.test(imports.three), 'importmap resolves "three" to an https URL');
check(/import\('three'\)/.test(js), "book.js imports 'three' (the importmap name)");

// 4. i18n keys used by the book exist in both languages
const keys = [...new Set([...js.matchAll(/\bt\('([\w.]+)'\)/g)].map((m) => m[1]))];
for (const lang of ['fr', 'en']) {
  const ctx = { window: {} };
  vm.runInNewContext(read(`js/i18n/${lang}.js`), ctx);
  const dict = (ctx.window.LANCOLI_I18N || {})[lang] || {};
  for (const k of keys) check(typeof dict[k] === 'string', `${lang}: key ${k} used by book.js exists`);
}

if (failed) { console.error(`book: ${failed} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`book: OK\n  ${checks} checks`);
