#!/usr/bin/env node
/**
 * Static markup contract, every page: exactly one <h1>; every <img> has an alt;
 * links opening a new tab carry rel="noopener"; no unnamed <a> / <button>;
 * no inline event handlers.
 * Usage: node tests/markup.mjs
 */
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };

const pages = readdirSync(ROOT).filter((f) => f.endsWith('.html'));
for (const page of pages) {
  const html = readFileSync(join(ROOT, page), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '');

  const h1 = (html.match(/<h1[\s>]/gi) || []).length;
  check(h1 === 1, `${page}: expected exactly one <h1>, found ${h1}`);

  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    check(/\salt=/.test(m[0]), `${page}: <img> without alt: ${m[0].slice(0, 80)}`);
  }
  for (const m of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gi)) {
    check(/rel="[^"]*noopener/.test(m[0]), `${page}: target=_blank without rel=noopener: ${m[0].slice(0, 80)}`);
  }
  for (const m of html.matchAll(/<(a|button)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const named = m[2].replace(/<[^>]+>/g, '').trim() || /aria-label=|aria-labelledby=|\stitle=|data-i18n|<img[^>]+alt="[^"]+"/.test(m[0]);
    check(named, `${page}: <${m[1]}> without accessible name: ${m[0].slice(0, 80)}`);
  }
  for (const m of html.matchAll(/\son(click|load|error|mouseover)=/gi)) {
    check(false, `${page}: inline handler on${m[1]}`);
  }
}

if (failed) { console.error(`markup: ${failed} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`markup: OK\n  ${pages.length} pages, ${checks} checks`);
