#!/usr/bin/env node
/**
 * Runtime contract of js/i18n.js, run in a bare sandbox (no browser): language choice
 * (?lang=, saved choice, French default), key fallback (other language → French → the key),
 * and the data-i18n / data-i18n-attr replacement on a stub DOM.
 * Usage: node tests/i18n-runtime.mjs
 */
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(ROOT, 'js/i18n.js'), 'utf8');
let failed = 0;
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { failed++; console.error('  ✗ ' + msg); } };

const run = ({ search = '', saved = null } = {}) => {
  const node = { dataset: { i18n: 'a' }, textContent: 'orig', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const attrNode = { dataset: { i18nAttr: 'aria-label: a; title: only.fr' }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const warnings = [];
  const document = {
    documentElement: { lang: '', dataset: {} },
    title: '',
    querySelectorAll: (sel) => (sel === '[data-i18n]' ? [node] : sel === '[data-i18n-attr]' ? [attrNode] : []),
  };
  const sandbox = {
    window: { LANCOLI_I18N: { fr: { a: 'Bonjour', 'only.fr': 'Seul' }, en: { a: 'Hello' } } },
    document,
    location: { search, href: 'http://x/?' + search },
    localStorage: { getItem: () => saved, setItem() {} },
    URLSearchParams,
    console: { warn: (m) => warnings.push(m) },
  };
  vm.runInNewContext(source, sandbox);
  return { w: sandbox.window, node, attrNode, document, warnings };
};

let r = run();
check(r.w.lancoliLang === 'fr', 'default language is French');
check(r.node.textContent === 'orig', 'French leaves the HTML text untouched');

r = run({ search: '?lang=en' });
check(r.w.lancoliLang === 'en', '?lang=en picks English');
check(r.node.textContent === 'Hello', 'English replaces data-i18n text');
check(r.attrNode.attrs['aria-label'] === 'Hello', 'data-i18n-attr sets the attribute');
check(r.attrNode.attrs.title === 'Seul', 'a key missing in English falls back to French');
check(r.document.documentElement.lang === 'en', '<html lang> follows the language');
check(r.w.lancoliT('nope') === 'nope' && r.warnings.length === 1, 'unknown key returns the key and warns');

r = run({ saved: 'en' });
check(r.w.lancoliLang === 'en', 'saved choice is used without ?lang');
r = run({ search: '?lang=de', saved: 'xx' });
check(r.w.lancoliLang === 'fr', 'unsupported language falls back to French');
r = run({ search: '?lang=fr', saved: 'en' });
check(r.w.lancoliLang === 'fr', '?lang= wins over the saved choice');

if (failed) { console.error(`i18n-runtime: ${failed} failed`); process.exit(1); }
console.log(`i18n-runtime: OK\n  ${checks} checks`);
