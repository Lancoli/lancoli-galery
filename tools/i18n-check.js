// Checks the site's translation. Run from the Lancoli folder: node tools/i18n-check.js
//   1. fr.js and en.js carry exactly the same keys;
//   2. every key used in a page exists in the dictionaries;
//   3. the French text written in the HTML is the dictionary's;
//   4. no key lingers unused;
//   5. i18n/fr.json and en.json match the dictionaries (node tools/i18n-export.js).
// Exits with code 1 on any error (handy in continuous integration).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const sandbox = { window: {} };
for (const file of ['js/i18n/fr.js', 'js/i18n/en.js']) vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox);
const { fr, en } = sandbox.window.LANCOLI_I18N;

const errors = [];
const warnings = [];
const flat = (text) => text.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// 1. same keys on both sides
for (const key of Object.keys(fr)) if (!(key in en)) errors.push(`en.js: missing key "${key}"`);
for (const key of Object.keys(en)) if (!(key in fr)) errors.push(`fr.js: missing key "${key}"`);

// 2 and 3. the pages
const used = new Set();
const pages = fs.readdirSync(root).filter((name) => name.endsWith('.html'));
for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const need = (key, where) => {
        used.add(key);
        if (!(key in fr)) errors.push(`${page}: unknown key "${key}" (${where})`);
    };
    // text or content: <tag … data-i18n="key" …>text</tag>
    for (const match of html.matchAll(/<(\w+)\b[^>]*\bdata-i18n(-html)?="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) {
        const [, , isHtml, key, inner] = match;
        need(key, isHtml ? 'data-i18n-html' : 'data-i18n');
        if (key in fr && flat(inner) !== flat(fr[key])) {
            errors.push(`${page}: the text of "${key}" differs from the dictionary\n      page : ${flat(inner)}\n      fr.js: ${flat(fr[key])}`);
        }
    }
    // page title: data-i18n-title="key", on <html> or any tag, counts as a use of the key
    for (const match of html.matchAll(/<[^>]*\bdata-i18n-title="([^"]+)"[^>]*>/g)) need(match[1], 'data-i18n-title');
    // attributes: data-i18n-attr="aria-label:key; title:key"
    for (const match of html.matchAll(/<[^>]*\bdata-i18n-attr="([^"]+)"[^>]*>/g)) {
        for (const pair of match[1].split(';')) {
            const [attribute, key] = pair.split(':').map((part) => part.trim());
            if (!attribute || !key) continue;
            need(key, `attribut ${attribute}`);
            const value = new RegExp(`\\s${attribute}="([^"]*)"`).exec(match[0]);
            if (key in fr && value && flat(value[1]) !== flat(fr[key])) {
                errors.push(`${page}: attribute ${attribute} of "${key}" differs from the dictionary`);
            }
        }
    }
}

// 3b. keys used from the scripts (js/*.js and inline scripts of the pages): t('key')
//     A key built dynamically, t('lab.range.' + n), declares a prefix: every key that starts with it counts as used.
//     It must match at least one key, otherwise the prefix itself is reported.
const prefixes = new Map();
const scan = (source, label) => {
    for (const match of source.matchAll(/\bt\(\s*(['"`])([\w.]+)\1\s*(\+)?/g)) {
        if (match[3]) { prefixes.set(match[2], label); continue; }
        used.add(match[2]);
        if (!(match[2] in fr)) errors.push(`${label}: unknown key "${match[2]}"`);
    }
};
const jsDir = path.join(root, 'js');
for (const name of fs.readdirSync(jsDir).filter((file) => file.endsWith('.js'))) {
    scan(fs.readFileSync(path.join(jsDir, name), 'utf8'), `js/${name}`);
}
for (const page of pages) scan(fs.readFileSync(path.join(root, page), 'utf8'), page);
for (const [prefix, label] of prefixes) {
    const hits = Object.keys(fr).filter((key) => key.startsWith(prefix));
    if (!hits.length) errors.push(`${label}: no key starts with the dynamic prefix "${prefix}"`);
    hits.forEach((key) => used.add(key));
}

// 5. i18n/*.json, exported from the dictionaries, are up to date
const { json } = require('./i18n-export.js');
for (const lang of ['fr', 'en']) {
    let current = null; try { current = fs.readFileSync(path.join(root, 'i18n', `${lang}.json`), 'utf8'); } catch { /* absent */ }
    if (current !== json(lang)) errors.push(`i18n/${lang}.json out of date: run node tools/i18n-export.js`);
}

// 4. orphan keys
for (const key of Object.keys(fr)) if (!used.has(key)) warnings.push(`key never used: "${key}"`);

warnings.forEach((line) => console.log('  ! ' + line));
errors.forEach((line) => console.log('  ✗ ' + line));
console.log(`${Object.keys(fr).length} keys, ${pages.length} pages, ${errors.length} error(s), ${warnings.length} warning(s).`);
process.exit(errors.length ? 1 : 0);
