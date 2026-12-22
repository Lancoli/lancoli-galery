#!/usr/bin/env node
/**
 * Performance contract, every page: each <img> has width + height and is either
 * lazy-loaded or flagged fetchpriority="high" (LCP); every local <script src> is
 * defer / async / module; every local image referenced is a web-sized file
 * (≤ 600 KB). Prints the weight of the HTML + local images per page.
 * Usage: node tests/perf.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_IMAGE = 600 * 1024;
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };

const pages = readdirSync(ROOT).filter((f) => f.endsWith('.html'));
for (const page of pages) {
  const html = readFileSync(join(ROOT, page), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script(?![^>]*\ssrc=)[\s\S]*?<\/script>/gi, '');
  let weight = Buffer.byteLength(html);
  const seen = new Set();

  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    check(/\swidth="\d+"/.test(tag) && /\sheight="\d+"/.test(tag), `${page}: <img> without width/height: ${tag.slice(0, 90)}`);
    check(/loading="lazy"/.test(tag) || /fetchpriority="high"/.test(tag), `${page}: <img> neither lazy nor fetchpriority=high: ${tag.slice(0, 90)}`);
    const src = (tag.match(/\ssrc="([^"]+)"/) || [])[1];
    if (src && !/^(https?:|data:)/.test(src) && !seen.has(src)) {
      seen.add(src);
      const file = join(ROOT, src);
      if (existsSync(file)) {
        const size = statSync(file).size;
        weight += size;
        check(size <= MAX_IMAGE, `${page}: ${src} weighs ${Math.round(size / 1024)} KB (max ${MAX_IMAGE / 1024})`);
      }
    }
  }
  for (const m of html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"[^>]*>/gi)) {
    if (/^https?:/.test(m[1])) continue;
    check(/\s(defer|async)\b|type="module"/.test(m[0]), `${page}: blocking <script src="${m[1]}">`);
  }
  console.log(`  ${page.padEnd(18)} ${(weight / 1024).toFixed(0).padStart(6)} KB (HTML + images listed)`);
}

if (failed) { console.error(`perf: ${failed} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`perf: OK\n  ${pages.length} pages, ${checks} checks`);
