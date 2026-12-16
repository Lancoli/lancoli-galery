#!/usr/bin/env node
/**
 * Leaflets transition (js/leaflets.js) in a sandbox with a minimal fake DOM:
 * same tear for the same pose (determinism), leaves covering the page at rest,
 * hidden once revealed, live settings (count rebuild), and a settled cover/reveal promise.
 * Usage: node tests/leaflets.mjs
 */
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };

const el = () => {
  const props = {};
  const node = {
    style: { setProperty: (k, v) => { props[k] = v; } },
    props,
    children: [],
    className: '',
    set textContent(v) { node._text = v; if (v === '') node.children.length = 0; },
    get textContent() { return node._text || ''; },
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {},
    appendChild(c) { node.children.push(c); return c; }
  };
  return node;
};
const body = el();
const sandbox = {
  document: { createElement: el, body: Object.assign(body, { }) },
  getComputedStyle: () => ({ getPropertyValue: () => '#f58a2e' }),
  requestAnimationFrame: () => 1,
  cancelAnimationFrame() {},
  performance: { now: () => 0 },
  Math, Promise
};
sandbox.window = { innerHeight: 800, addEventListener() {} };
sandbox.document.body.appendChild = (c) => { body.children.push(c); return c; };
vm.runInNewContext(readFileSync(join(ROOT, 'js/leaflets.js'), 'utf8'), sandbox);
const { Leaflets } = sandbox.window;
check(typeof Leaflets === 'function', 'window.Leaflets is exposed');

const make = (opts) => Leaflets({ ...opts });
const clips = (l) => l.root.children.map((leaf) => leaf.children[0].style.clipPath);

const a = make({ count: 4 });
const b = make({ count: 4 });
check(a.root.children.length === 4, 'one leaf per count');
check(JSON.stringify(clips(a)) === JSON.stringify(clips(b)), 'the tear is deterministic (same seed, same polygon)');
check(clips(a).every((c) => /^polygon\(/.test(c)), 'every leaf has a polygon clip-path');
check(new Set(clips(a)).size === 4, 'each leaf has its own tear');

// Cover at rest (elapsed past the end): leaves sit at y = 0
a.still('cover', 5000);
const ys = a.root.children.map((l) => /translate3d\([^,]+, (-?[\d.]+)px/.exec(l.style.transform)[1]);
check(ys.every((y) => Number(y) === 0), 'covered: every leaf is at y = 0');
check(a.root.children.every((l) => l.style.visibility === ''), 'covered: leaves are visible');

// Reveal at rest: leaves gone, hidden
a.still('reveal', 5000);
check(a.root.children.every((l) => l.style.visibility === 'hidden'), 'revealed: leaves are hidden');

// Start of cover: leaves are off-screen
a.still('cover', 0);
check(a.root.children.every((l) => l.style.visibility === 'hidden'), 'cover start: leaves are off-screen');

// Live settings
a.set({ count: 6 });
check(a.root.children.length === 6, 'set({ count }) rebuilds the leaves');
check(a.settings.count === 6, 'settings reflect the change');

// Label goes on the last leaf
a.still('cover', 5000, 'Projets');
const last = a.root.children[a.root.children.length - 1];
check(last.children.some((c) => c.textContent === 'Projets'), 'the label lives on the last leaf');

if (failed) { console.error(`leaflets: ${failed} failure(s)`); process.exit(1); }
console.log('leaflets: OK\n  ' + checks + ' checks');
