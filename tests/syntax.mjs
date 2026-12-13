#!/usr/bin/env node
/**
 * Syntax of every script: each .js/.mjs file of js/, tests/ and tools/ parses
 * (compiled in-process), and inline <script> blocks without src of every page parse too.
 * Usage: node tests/syntax.mjs
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };

const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
// In-process (no child process: spawning node is slow on some machines). ES module syntax is
// neutralised, then the body is compiled as an async function so top-level await is accepted.
const parses = (source) => {
  const body = source
    .replace(/^\s*import\s[^;]*?from\s*['"][^'"]+['"];?/gm, '')
    .replace(/^\s*import\s*['"][^'"]+['"];?/gm, '')
    .replace(/^(\s*)export\s+default\s+/gm, '$1')
    .replace(/^(\s*)export\s+(?=(?:async\s+)?(?:function|class|const|let|var)\b)/gm, '$1')
    .replace(/^\s*export\s*\{[^}]*\}[^;\n]*;?/gm, '')
    .replace(/import.meta/g, '({})')
    .replace(/^#!.*/, '');
  try { new vm.Script('(async function(){' + body + '\n})'); return { ok: true }; }
  catch (e) { return { ok: false, err: e.message }; }
};

// 1. Script files
for (const dir of ['js', 'tests', 'tools']) {
  for (const f of walk(join(ROOT, dir)).filter((p) => /\.(m?js)$/.test(p))) {
    const r = parses(readFileSync(f, 'utf8'));
    check(r.ok, `${f.slice(ROOT.length + 1)} does not parse: ${r.err}`);
  }
}

// 2. Inline scripts of the pages (JSON-LD and other data blocks are skipped)
{
  for (const page of readdirSync(ROOT).filter((n) => n.endsWith('.html'))) {
    const html = readFileSync(join(ROOT, page), 'utf8');
    let i = 0;
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/type="(?!module)[^"]*"/.test(m[1]) || !m[2].trim()) continue;
      const r = parses(m[2]);
      check(r.ok, `${page}: inline script #${++i} does not parse: ${r.err}`);
    }
  }
}

if (failed) { console.error(`syntax: ${failed} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`syntax: OK\n  ${checks} checks`);
