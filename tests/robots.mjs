#!/usr/bin/env node
/**
 * robots.txt rules: every literal Disallow path points at something that exists (a stale rule
 * hides nothing), wildcard rules are well-formed, and the Sitemap host matches the sitemap's URLs.
 * Usage: node tests/robots.mjs
 */
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const check = (ok, msg) => { if (!ok) { failed++; console.error('  ✗ ' + msg); } };

const robots = readFileSync(join(ROOT, 'robots.txt'), 'utf8').split(/\r?\n/);
const rules = robots.filter((l) => /^disallow:/i.test(l)).map((l) => l.replace(/^disallow:\s*/i, '').trim());
check(rules.length > 0, 'robots.txt: no Disallow rule');

for (const rule of rules) {
  check(rule.startsWith('/'), `robots.txt: rule "${rule}" must start with /`);
  if (/[*$]/.test(rule)) continue; // wildcard rule: shape only
  check(existsSync(join(ROOT, rule)), `robots.txt: Disallow "${rule}" matches nothing on disk`);
}

const sm = robots.find((l) => /^sitemap:/i.test(l))?.replace(/^sitemap:\s*/i, '').trim() ?? '';
const host = sm.match(/^https?:\/\/[^/]+/)?.[0];
check(!!host, 'robots.txt: Sitemap must be an absolute URL');
const locs = [...readFileSync(join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check(locs.length > 0, 'sitemap.xml: no <loc>');
for (const loc of locs) check(!host || loc.startsWith(host), `sitemap.xml: ${loc} is not on ${host}`);

if (failed) { console.error(`robots: ${failed} failure(s)`); process.exit(1); }
console.log(`robots: ${rules.length} rule(s), ${locs.length} sitemap URL(s) OK`);
