#!/usr/bin/env node
/**
 * JSON files: every versioned .json parses (a broken file fails silently at runtime), and
 * jalons.json keeps its shape (project, goal, targets, milestones with level + horizon + status).
 * Usage: node tests/json.mjs
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, dirname, sep } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const check = (ok, msg) => { if (!ok) { failed++; console.error('  ✗ ' + msg); } };
const SKIP = new Set(['node_modules', 'captures', '_archive', '.git']);

const walk = (dir) => readdirSync(dir).flatMap((n) => {
  if (SKIP.has(n)) return [];
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

const docs = {};
for (const f of walk(ROOT).filter((p) => p.endsWith('.json'))) {
  const rel = f.slice(ROOT.length + 1).split(sep).join('/');
  try { docs[rel] = JSON.parse(readFileSync(f, 'utf8')); }
  catch (e) { check(false, `${rel} does not parse: ${e.message}`); }
}

const j = docs['jalons.json'];
check(!!j, 'jalons.json missing or invalid');
if (j) {
  check(typeof j.projet === 'string' && j.projet, 'jalons.json: "projet" must be a non-empty string');
  check(typeof j.but === 'string' && j.but, 'jalons.json: "but" must be a non-empty string');
  check(Array.isArray(j.jalons) && j.jalons.length > 0, 'jalons.json: "jalons" must be a non-empty array');
  const seen = new Set();
  for (const m of j.jalons || []) {
    check(/^N\d+$/.test(m.niveau), `jalons.json: bad level "${m.niveau}"`);
    check(!seen.has(m.niveau), `jalons.json: level ${m.niveau} appears twice`);
    seen.add(m.niveau);
    check(/^\d{4}-\d{2}-\d{2}$/.test(m.horizon || ''), `jalons.json: ${m.niveau} horizon must be YYYY-MM-DD`);
    check(typeof m.ouvert === 'boolean', `jalons.json: ${m.niveau} "ouvert" must be a boolean`);
  }
  for (const c of j.cibles || []) {
    check(c.id && c.texte && /^N\d+$/.test(c.niveau), `jalons.json: incomplete target ${JSON.stringify(c.id)}`);
  }
}

const n = Object.keys(docs).length;
if (failed) { console.error(`json: ${failed} error(s)`); process.exit(1); }
console.log(`json: ${n} files parse, jalons.json shape OK`);
