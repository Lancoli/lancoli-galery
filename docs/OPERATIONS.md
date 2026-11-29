# Operations — monitoring, analytics, backup

## Monitoring

What exists today: the site has no public address yet (N2 criterion `en-ligne`), so no external probe runs.
It is checked from the portfolio folder:
- `node tools/jalons.mjs Lancoli`: every page opened in a browser (0 JS error, 0 resource in 4xx/5xx), links,
  375 px width, Lighthouse;
- `node tests/e2e.mjs`: the critical path (home, English, approach, projects, contact).

Probe to set at go-live: an external HTTP check (self-hosted Uptime Kuma or equivalent) on the public
`/Lancoli/` address and `/Lancoli/contact.html`, every 5 min, expecting 200 and the text "Lancoli";
email alert to the owner after 2 consecutive failures.

## Analytics
- `js/analytics.js` loads the self-hosted Umami from `/u`. Its site id is empty: create the site in Umami,
  then fill `provider: 'umami'` and `id` (and the `/u` proxy in the root `docker/nginx.conf`).

## Backup
- The site holds no data: everything is in the git repository (GitHub, private). Restore = clone and serve.
