#!/usr/bin/env node
/**
 * Page hygiene: every page declares lang, viewport, description and a title;
 * DOM ids are unique per page; every data-i18n key used by a page exists in
 * fr.js and en.js; every sitemap URL maps to a real page; robots.txt points at
 * the sitemap.
 * Usage: node tests/pages.mjs
 */
import { readFileSync, readdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };

const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const keysOf = (f) => new Set([...read(f).matchAll(/['"]([\w.-]+)['"]\s*:/g)].map((m) => m[1]));
const fr = keysOf('js/i18n/fr.js');
const en = keysOf('js/i18n/en.js');

const seenTitles = new Map();
const seenDescs = new Map();
const pages = readdirSync(ROOT).filter((f) => f.endsWith('.html'));
for (const page of pages) {
  const html = read(page).replace(/<!--[\s\S]*?-->/g, '');
  check(/<html[^>]*\blang="[a-z]{2}"/.test(html), `${page}: <html lang> missing`);
  check(/<meta[^>]+name="viewport"/.test(html), `${page}: viewport meta missing`);
  check(/<title>[^<]+<\/title>/.test(html), `${page}: empty or missing <title>`);
  check(/<meta[^>]+name="description"[^>]+content="[^"]+"/.test(html), `${page}: meta description missing`);

  // SEO: indexable pages only (noindex pages are exempt)
  if (!/name="robots"[^>]+noindex/.test(html)) {
    const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    const desc = (html.match(/name="description"[^>]*content="([^"]*)"/) || [])[1] || '';
    check(!seenTitles.has(title), `${page}: title duplicates ${seenTitles.get(title)}`);
    check(!seenDescs.has(desc), `${page}: description duplicates ${seenDescs.get(desc)}`);
    seenTitles.set(title, page);
    seenDescs.set(desc, page);
    check([...title].length <= 60, `${page}: title over 60 chars (${[...title].length})`);
    check([...desc].length <= 155, `${page}: description over 155 chars (${[...desc].length})`);
    for (const p of ['og:title', 'og:description', 'og:image']) {
      check(new RegExp(`property="${p}"`).test(html), `${page}: ${p} missing`);
    }
    check((html.match(/<h1[\s>]/g) || []).length === 1, `${page}: expected exactly one h1`);
    check(!/<img(?![^>]*\balt=)[^>]*>/.test(html), `${page}: <img> without alt`);
  }

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  check(dup.length === 0, `${page}: duplicate ids ${[...new Set(dup)].join(', ')}`);

  for (const m of html.matchAll(/data-i18n(?:-[a-z]+)?="([\w.-]+)"/g)) {
    check(fr.has(m[1]), `${page}: key "${m[1]}" missing in fr.js`);
    check(en.has(m[1]), `${page}: key "${m[1]}" missing in en.js`);
  }
}
console.log(`  ${pages.length} pages, ${checks} checks`);

// sitemap ↔ pages
const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const u of urls) {
  const file = new URL(u).pathname.replace(/^\//, '') || 'index.html';
  check(existsSync(join(ROOT, file)), `sitemap: ${u} has no file`);
}
check(new Set(urls).size === urls.length, 'sitemap: duplicate URLs');
check(/Sitemap:\s*\S+sitemap\.xml/i.test(read('robots.txt')), 'robots.txt: no Sitemap line');
// sitemap images must exist locally; every indexable page must be listed
const sitemapFiles = new Set(urls.map((u) => new URL(u).pathname.replace(/^\//, '') || 'index.html'));
for (const m of read('sitemap.xml').matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
  const f = new URL(m[1]).pathname.replace(/^\//, '');
  check(existsSync(join(ROOT, f)), `sitemap: image ${m[1]} has no file`);
}
for (const page of pages) {
  const html = read(page);
  if (/name="robots"[^>]+noindex/.test(html)) continue;
  check(sitemapFiles.has(page), `sitemap: indexable page ${page} is not listed`);
}
console.log(`  ${urls.length} sitemap URLs`);

if (failed) { console.error(`${failed} failure(s)`); process.exit(1); }
console.log('pages: OK');
