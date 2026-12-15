#!/usr/bin/env node
/**
 * Data contracts not covered elsewhere: the Horla amplitude envelope (js/horla-envelope.js:
 * length matches duration × rate, every character is a valid level) and the sitemap images
 * (each <image:loc> points at a file that exists).
 * Usage: node tests/data.mjs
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

// 1. Horla envelope
const win = {};
vm.runInNewContext(read('js/horla-envelope.js'), { window: win });
const env = win.HORLA_ENVELOPE;
check(!!env && typeof env.data === 'string', 'envelope: HORLA_ENVELOPE.data is a string');
if (env) {
  check(env.duration > 0 && env.rate > 0, 'envelope: duration and rate are positive');
  const expected = env.duration * env.rate;
  check(Math.abs(env.data.length - expected) <= env.rate, `envelope: length ${env.data.length} matches duration × rate (${Math.round(expected)})`);
  check(/^[A-Za-z0-9_-]+$/.test(env.data), 'envelope: only level characters (A–Z, a–z, 0–9, _ , -)');
}

// 2. Sitemap images exist
const images = [...read('sitemap.xml').matchAll(/<image:loc>https?:\/\/[^/]+\/([^<]+)<\/image:loc>/g)].map((m) => m[1]);
check(images.length > 0, 'sitemap: lists at least one image');
for (const img of images) check(existsSync(join(ROOT, img)), `sitemap: image ${img} exists`);

if (failed) { console.error(`data: ${failed} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`data: OK\n  ${checks} checks`);
