#!/usr/bin/env node
/**
 * Pure functions and data contracts not covered elsewhere: the paint engine helpers
 * (clamp, rgba, gauss, extracted from the module source, since they are not exported),
 * jalons.json structure, robots.txt pointing at an existing sitemap.
 * Usage: node tests/pure.mjs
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

// 1. Paint engine helpers: take the source above the class and run it in a sandbox
const src = read('js/graffiti/engine.js');
const head = src.slice(0, src.indexOf('export class PaintEngine')).replace(/^export /gm, '');
const h = vm.runInNewContext(`${head}; ({ clamp, rgba, gauss, rand })`, { Math, parseInt });
check(h.clamp(5, 0, 10) === 5, 'clamp keeps a value inside the range');
check(h.clamp(-3, 0, 10) === 0, 'clamp raises to the lower bound');
check(h.clamp(99, 0, 10) === 10, 'clamp lowers to the upper bound');
check(h.rgba('#f58a2e', 0.5) === 'rgba(245,138,46,0.5)', 'rgba converts the sunset colour');
check(h.rgba('#000000', 1) === 'rgba(0,0,0,1)', 'rgba converts black');
check(h.rgba('#ffffff', 0) === 'rgba(255,255,255,0)', 'rgba converts white');
let allFinite = true; let inRange = true;
for (let i = 0; i < 2000; i++) {
  const g = h.gauss(); if (!Number.isFinite(g)) allFinite = false;
  const r = h.rand(2, 4); if (r < 2 || r >= 4) inRange = false;
}
check(allFinite, 'gauss always returns a finite number');
check(inRange, 'rand stays within [a, b)');

// 2. jalons.json structure
const milestones = JSON.parse(read('jalons.json'));
check(typeof milestones.projet === 'string' && milestones.projet.length > 0, 'jalons: project name is set');
check(existsSync(join(ROOT, milestones.test)), `jalons: test file ${milestones.test} exists`);
check(Array.isArray(milestones.jalons) && milestones.jalons.length > 0, 'jalons: at least one milestone entry');
const seen = new Set();
for (const j of milestones.jalons) {
  check(/^N\d$/.test(j.niveau), `jalons: level ${j.niveau} looks like N<digit>`);
  check(!seen.has(j.niveau), `jalons: level ${j.niveau} is unique`); seen.add(j.niveau);
  check(!j.horizon || /^\d{4}-\d{2}-\d{2}$/.test(j.horizon), `jalons: ${j.niveau} horizon is an ISO date`);
  check(typeof j.ouvert === 'boolean', `jalons: ${j.niveau} open flag is a boolean`);
}

// 3. robots.txt and sitemap
const robots = read('robots.txt');
check(/^User-agent:/mi.test(robots), 'robots.txt declares a User-agent');
const sm = robots.match(/^Sitemap:\s*\S+\/(\S+)$/mi);
check(!sm || existsSync(join(ROOT, sm[1])), 'robots.txt Sitemap points at an existing file');

// 4. i18n/fr.json and i18n/en.json: valid JSON, same keys, no empty value
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) =>
  v && typeof v === 'object' ? flat(v, p + k + '.') : [[p + k, v]]);
const dicts = {};
for (const lang of ['fr', 'en']) {
  let parsed = null;
  try { parsed = JSON.parse(read(`i18n/${lang}.json`)); } catch { /* reported below */ }
  check(parsed && typeof parsed === 'object', `i18n/${lang}.json is valid JSON`);
  dicts[lang] = new Map(parsed ? flat(parsed) : []);
}
for (const [a, b] of [['fr', 'en'], ['en', 'fr']]) {
  for (const k of dicts[a].keys()) check(dicts[b].has(k), `i18n: key "${k}" of ${a}.json exists in ${b}.json`);
}
for (const lang of ['fr', 'en']) {
  for (const [k, v] of dicts[lang]) check(typeof v !== 'string' || v.trim() !== '', `i18n/${lang}.json: "${k}" is not empty`);
}

if (failed) { console.error(`pure: ${failed} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`pure: OK\n  ${checks} checks`);
