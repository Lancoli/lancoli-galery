// Test of tools/i18n-check.js: data-i18n-title (on <html>) must count as a use of the key.
// Run from the Lancoli folder: node tools/i18n-check.test.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-check-'));
const write = (file, content) => { fs.mkdirSync(path.dirname(path.join(tmp, file)), { recursive: true }); fs.writeFileSync(path.join(tmp, file), content); };
for (const tool of ['i18n-check.js', 'i18n-export.js']) write(`tools/${tool}`, fs.readFileSync(path.join(__dirname, tool)));
for (const lang of ['fr', 'en']) write(`js/i18n/${lang}.js`, `window.LANCOLI_I18N = window.LANCOLI_I18N || {}; window.LANCOLI_I18N.${lang} = { 'page.title': 'Titre' };\n`);
write('page.html', '<html lang="fr" data-i18n-title="page.title"><head><title>Titre</title></head><body></body></html>');
spawnSync('node', [path.join(tmp, 'tools/i18n-export.js')]);
const run = spawnSync('node', [path.join(tmp, 'tools/i18n-check.js')], { encoding: 'utf8' });
fs.rmSync(tmp, { recursive: true, force: true });

if (run.status !== 0 || /never used|unknown key/.test(run.stdout)) {
    console.error('FAIL: data-i18n-title not recognised\n' + run.stdout);
    process.exit(1);
}
console.log('OK: data-i18n-title counts as a use of the key');
