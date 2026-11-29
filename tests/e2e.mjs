#!/usr/bin/env node
// Critical path, end to end (milestone N3 "e2e"): home loads in French → English (?lang=en) → the EN button,
// whose choice follows to the approach page → the projects page → the contact link of the home leads to contact.html,
// which offers the email address. Served by a tiny http server from the portfolio folder (so /LancoliStudio/
// links resolve); a console error or a failed request fails the run. Usage: node tests/e2e.mjs (exit 0 = pass).
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { chromium } = createRequire(join(ROOT, 'Hal', 'package.json'))('playwright-core');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg' };

const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = normalize(join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }).end(await readFile(file)); }
  catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/Lancoli/`;

let step = '';
const problems = [];
const browser = await chromium.launch({ channel: 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) problems.push(`${r.status()} ${r.url()}`); });
  const ok = (c, msg) => { if (!c) throw new Error(msg); };
  const text = (sel) => page.locator(sel).first().textContent();

  step = 'home loads in French';
  await page.goto(base, { waitUntil: 'load' });
  ok((await page.title()).includes('Lancoli'), 'title');
  ok(await page.evaluate(() => document.documentElement.lang) === 'fr', 'lang fr');
  ok((await text('[data-i18n="home.tools.title"]')).includes('ateliers'), 'French workshops heading');

  step = 'English (?lang=en)';
  await page.goto(base + '?lang=en', { waitUntil: 'load' });
  ok(await page.evaluate(() => document.documentElement.lang) === 'en', 'lang en');
  ok(/workshops/i.test(await text('[data-i18n="home.tools.title"]')), 'English workshops heading');

  step = 'EN button, kept on the approach page';
  await page.goto(base, { waitUntil: 'load' });
  await Promise.all([page.waitForLoadState('load'), page.click('.lang [data-lang="en"]')]);
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  await page.goto(base + 'demarche.html', { waitUntil: 'load' });
  ok(await page.evaluate(() => document.documentElement.lang) === 'en', 'saved choice not applied');
  await page.goto(base + '?lang=fr', { waitUntil: 'load' });
  await page.evaluate(() => localStorage.removeItem('lancoli-lang'));

  step = 'projects page';
  await page.goto(base + 'projets.html', { waitUntil: 'load' });
  ok((await page.locator('main').count()) === 1, 'projects main');

  step = 'contact';
  await page.goto(base, { waitUntil: 'load' });
  const href = await page.locator('a[data-i18n="home.contact"]').getAttribute('href');
  ok(href === 'contact.html', `contact → ${href}`);
  await page.goto(base + href, { waitUntil: 'load' });
  ok(await page.locator('a[href^="mailto:"]').count() > 0, 'no email on contact page');

  step = 'console clean';
  ok(!problems.length, problems.slice(0, 3).join(' | '));
  console.log('✓ parcours critique : accueil, anglais, démarche, projets, contact (console propre)');
} catch (e) {
  console.log(`✗ ${step} : ${e.message.split('\n')[0]}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
