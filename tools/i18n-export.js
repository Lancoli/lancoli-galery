// Writes i18n/fr.json and i18n/en.json from the dictionaries js/i18n/fr.js and en.js (the source of truth).
// Run from the Lancoli folder after any dictionary change: node tools/i18n-export.js
// node tools/i18n-check.js fails when the JSON files are out of date.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const sandbox = { window: {} };
for (const lang of ['fr', 'en']) vm.runInNewContext(fs.readFileSync(path.join(root, 'js/i18n', `${lang}.js`), 'utf8'), sandbox);
const json = (lang) => JSON.stringify(sandbox.window.LANCOLI_I18N[lang], null, 2) + '\n';
module.exports = { json };
if (require.main === module) {
    fs.mkdirSync(path.join(root, 'i18n'), { recursive: true });
    for (const lang of ['fr', 'en']) fs.writeFileSync(path.join(root, 'i18n', `${lang}.json`), json(lang));
    console.log('i18n/fr.json and i18n/en.json written');
}
