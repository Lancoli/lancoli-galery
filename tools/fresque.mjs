#!/usr/bin/env node
// The mural behind the frames, generated from HTML (non-destructive): the source is assets/mur/fresque.html
// this renders it to a transparent PNG that the Galerie sprays on its wall (js/galerie/galerie.js).
//   node tools/fresque.mjs            → assets/mur/fresque.png, tablet layout (900 × 1150: the coloured bars show)
//   node tools/fresque.mjs 1440 900   another viewport
// Change the source page, run again: the wall follows.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = 'assets/mur/fresque.html';
const OUT = join(ROOT, 'assets/mur/fresque.png');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

const server = createServer((req, res) => {
    const file = join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
}).listen(0);
const { port } = server.address();

const browser = await chromium.launch();
const [width = 900, height = 1150] = process.argv.slice(2).map(Number);
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
await page.goto(`http://localhost:${port}/${SOURCE}`, { waitUntil: 'networkidle' });
// paint only: no background, no chrome, no feedback widget, animations settled
await page.addStyleTag({ content: `
    html, body { background: transparent !important; }

    *, *::before, *::after { animation-delay: 0s !important; animation-duration: 0s !important; transition: none !important; }
    .reveal { opacity: 1 !important; transform: none !important; }
` });
await page.waitForTimeout(800);
mkdirSync(dirname(OUT), { recursive: true });
await page.screenshot({ path: OUT, omitBackground: true });
await browser.close();
server.close();
console.log(`fresque: ${OUT.replace(ROOT, '.')} (from ${SOURCE})`);
