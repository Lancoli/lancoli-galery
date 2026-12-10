#!/usr/bin/env node
/**
 * Wall contract (js/galerie/galerie.js, secours.js): every image of every room exists on disk,
 * rooms have unique keys, their i18n label key exists in fr.js and en.js, the frame slots only
 * use known A formats, and the fallback script reveals the list only when the canvas is missing.
 * The module needs WebGL, so its data block is cut out of the source and run in a sandbox.
 * Usage: node tests/wall.mjs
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

// 1. Rooms and slots: the source between the LH constant and the PLACEHOLDERS list
const src = read('js/galerie/galerie.js');
const start = src.indexOf('const LH =');
const end = src.indexOf('const PLACEHOLDERS');
check(start >= 0 && end > start, 'galerie.js: data block (LH … PLACEHOLDERS) found');
const data = vm.runInNewContext(`${src.slice(start, end)}; ({ GALLERIES, SLOTS, A })`, { window: {}, t: (k, f) => f });

check(data.GALLERIES.length > 0, 'at least one room is declared');
const keys = new Set();
for (const g of data.GALLERIES) {
  check(!keys.has(g.key), `room ${g.key} has a unique key`); keys.add(g.key);
  check(g.images.length > 0, `room ${g.key} has images`);
  check(new Set(g.images).size === g.images.length, `room ${g.key} lists no image twice`);
  for (const img of g.images) check(existsSync(join(ROOT, img)), `room ${g.key}: ${img} exists`);
}
check(data.GALLERIES.every((g, i) => g.index === i && g.x === -4.6 * i), 'rooms are indexed and spaced along x');

// 2. The room label keys exist in both visitor dictionaries
for (const lang of ['fr', 'en']) {
  const dict = read(`js/i18n/${lang}.js`);
  for (const g of data.GALLERIES) check(dict.includes(`'galerie.col.${g.key}'`) || dict.includes(`"galerie.col.${g.key}"`), `${lang}.js: galerie.col.${g.key} exists`);
}

// 3. Slots use known formats, never overlap exactly
for (const s of data.SLOTS) check(s.format in data.A, `slot at ${s.x},${s.y} uses a known A format`);
check(new Set(data.SLOTS.map((s) => `${s.x},${s.y}`)).size === data.SLOTS.length, 'no two slots share a position');

// 4. Fallback: canvas present → nothing shown; canvas absent → list shown, loading and bar hidden
const run = (hasCanvas) => {
  const el = { fallback: { hidden: true }, loading: { hidden: false }, bar: { hidden: false } };
  let onLoad;
  const stage = { querySelector: () => (hasCanvas ? {} : null) };
  const document = { querySelector: (s) => ({ '.galerie-stage': stage, '.galerie-fallback': el.fallback, '.galerie-loading': el.loading, '.galerie-bar': el.bar })[s] };
  vm.runInNewContext(read('js/galerie/secours.js'), { document, window: { addEventListener: (_, f) => { onLoad = f; } } });
  onLoad();
  return el;
};
let el = run(true);
check(el.fallback.hidden === true && el.loading.hidden === false && el.bar.hidden === false, 'fallback: canvas present, nothing changes');
el = run(false);
check(el.fallback.hidden === false && el.loading.hidden === true && el.bar.hidden === true, 'fallback: canvas missing, list shown, loading and bar hidden');

if (failed) { console.error(`wall: ${failed} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`wall: OK\n  ${checks} checks`);
