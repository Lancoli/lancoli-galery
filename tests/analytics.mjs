#!/usr/bin/env node
/**
 * Audience measurement contract (js/analytics.js): no cookie, nothing loaded while ANALYTICS.id is
 * empty, nothing loaded locally or when Do Not Track / Global Privacy Control is on, and the single
 * entry point lancoliTrack never throws. The script runs in a sandbox with a minimal fake DOM.
 * Usage: node tests/analytics.mjs
 */
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(ROOT, 'js/analytics.js'), 'utf8');
let failed = 0; let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };

// 1. Static: no cookie, ids are empty in the repo (nothing leaves)
check(!/document\.cookie|localStorage|sessionStorage/.test(src), 'analytics: no cookie or storage');
check(/provider:\s*''/.test(src) && /id:\s*''/.test(src), 'analytics: provider and id are empty by default');
check(/doNotTrack/.test(src) && /globalPrivacyControl/.test(src), 'analytics: honours DNT and GPC');

// 2. Run it: returns the scripts appended to <head> and the debug calls
function run({ source = src, hostname = 'lancoli.fr', protocol = 'https:', dnt = '0', gpc = false } = {}) {
  const appended = []; const debug = [];
  const sandbox = {
    location: { protocol, hostname, pathname: '/index.html' },
    navigator: { doNotTrack: dnt, globalPrivacyControl: gpc },
    document: {
      createElement: () => ({ dataset: {} }),
      head: { appendChild: (n) => appended.push(n) },
      addEventListener() {},
      querySelector: () => null
    },
    console: { debug: (...a) => debug.push(a) }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(source, sandbox);
  return { appended, debug, track: sandbox.lancoliTrack };
}

const off = run();
check(off.appended.length === 0, 'empty id: no script is loaded');
check(typeof off.track === 'function', 'lancoliTrack is exposed');
let threw = false;
try { off.track('Test'); off.track('Test', { a: 1 }); } catch { threw = true; }
check(!threw, 'lancoliTrack never throws while off');

const local = run({ hostname: 'localhost' });
local.track('Test');
check(local.debug.length === 1 && local.debug[0][0] === '[mesure]', 'local: events are only logged to the console');

// With an id set: loads in production, never locally, never when refused
const on = (o) => run({ ...o, source: src.replace("provider: ''", "provider: 'umami'").replace("id: ''", "id: 'abc'") });
check(on({}).appended.length === 1, 'id set, production: one script loaded');
check(on({}).appended[0].src === '/u/script.js' && on({}).appended[0].dataset.websiteId === 'abc', 'umami: self-hosted source and website id');
check(on({ hostname: 'localhost' }).appended.length === 0, 'id set, local: nothing loaded');
check(on({ protocol: 'file:', hostname: '' }).appended.length === 0, 'id set, file://: nothing loaded');
check(on({ dnt: '1' }).appended.length === 0, 'Do Not Track: nothing loaded');
check(on({ gpc: true }).appended.length === 0, 'Global Privacy Control: nothing loaded');

if (failed) { console.error(`analytics: ${failed} failure(s) of ${checks}`); process.exit(1); }
console.log(`analytics: OK\n  ${checks} checks`);
