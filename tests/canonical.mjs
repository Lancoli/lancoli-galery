#!/usr/bin/env node
/**
 * Canonical links: every indexable page declares exactly one canonical URL on the
 * site origin, pointing at its own file (or the root for index.html), and every
 * canonical URL is listed in sitemap.xml.
 * Usage: node tests/canonical.mjs
 */
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };
const read = (f) => readFileSync(join(ROOT, f), 'utf8');

const ORIGIN = 'https://lancoli.fr/';
const sitemap = new Set([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));

for (const page of readdirSync(ROOT).filter((f) => f.endsWith('.html'))) {
  const html = read(page).replace(/<!--[\s\S]*?-->/g, '');
  const links = [...html.matchAll(/<link[^>]+rel="canonical"[^>]*>/g)].map((m) => m[0]);
  if (/<meta[^>]+name="robots"[^>]+noindex/.test(html) || page === '404.html') {
    check(links.length <= 1, `${page}: at most one canonical on a non-indexable page`);
    continue;
  }
  check(links.length === 1, `${page}: expected exactly one canonical, found ${links.length}`);
  const href = (links[0] || '').match(/href="([^"]+)"/)?.[1];
  if (!href) { check(false, `${page}: canonical has no href`); continue; }
  const expected = page === 'index.html' ? ORIGIN : ORIGIN + page;
  check(href === expected, `${page}: canonical is ${href}, expected ${expected}`);
  check(sitemap.has(href), `${page}: canonical ${href} is missing from sitemap.xml`);
}

if (failed) { console.error(`canonical: ${failed} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`canonical: ${checks} checks OK`);
