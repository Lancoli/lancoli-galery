#!/usr/bin/env node
/**
 * Galerie contract: the GALERIE_FLAGS switches (js/galerie/config.js) are all
 * booleans and off by default (never a door that leads nowhere); the JSON data
 * files parse; every JSON-LD block of every page is valid JSON; the "coming"
 * sentence exists in both languages.
 * Usage: node tests/galerie.mjs
 */
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };
const read = (f) => readFileSync(join(ROOT, f), 'utf8');

// 1. Flags
const sandbox = { window: {} };
vm.runInNewContext(read('js/galerie/config.js'), sandbox);
const flags = sandbox.window.GALERIE_FLAGS;
check(flags && typeof flags === 'object', 'GALERIE_FLAGS is defined');
for (const [name, value] of Object.entries(flags || {})) {
  check(typeof value === 'boolean', `flag ${name} is a boolean`);
  check(value === false, `flag ${name} is off by default`);
}
check(Object.keys(flags || {}).length > 0, 'at least one flag is declared');

// 2. JSON files parse
for (const f of ['i18n/fr.json', 'i18n/en.json', 'jalons.json', 'package.json']) {
  try { JSON.parse(read(f)); check(true, f); } catch (e) { check(false, `${f} is valid JSON (${e.message})`); }
}

// 3. JSON-LD blocks are valid
for (const page of readdirSync(ROOT).filter((f) => f.endsWith('.html'))) {
  const html = read(page);
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); check(true, page); } catch (e) { check(false, `${page}: JSON-LD is valid (${e.message})`); }
  }
}

// 4. "coming" sentence in both languages
for (const lang of ['fr', 'en']) {
  const ctx = { window: {} };
  vm.runInNewContext(read(`js/i18n/${lang}.js`), ctx);
  const dict = ctx.window.LANCOLI_I18N && ctx.window.LANCOLI_I18N[lang];
  check(dict && typeof dict['galerie.soon'] === 'string' && dict['galerie.soon'].length > 0, `galerie.soon exists in ${lang}`);
}

if (failed) { console.error(`galerie: ${failed} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`galerie: OK\n  ${checks} checks`);
