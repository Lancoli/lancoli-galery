# GDPR — personal data

Lancoli is a static site: no account, no form, no cookie, no payment. Contact is by email only
(`hello@lancoli.fr`, `contact.html`).

| Data | Where | Why | Kept |
|---|---|---|---|
| Language choice (`lancoli-lang`) | browser `localStorage`, never sent | remember fr / en | until the visitor clears it |
| Works view (`lancoli-works-view`) | browser `localStorage`, never sent | remember the covers layout | until the visitor clears it |
| Anonymous visit statistics | self-hosted Umami (`js/analytics.js`, `/u` on the same server) | know which pages are read and played | as long as the Umami database |
| "Dire à Claude" feedback | Supabase (`retours/`) | the owner's notes on his own site | only in a browser the owner activated, never for a visitor |
| Emails sent to `hello@lancoli.fr` | the owner's mailbox | answer the visitor | as long as the conversation needs |
| Server logs (IP, requested address) | nginx | operation and security | server log rotation |

- **Umami**: no cookie, nothing stored in the browser, anonymous session computed server side. Do Not Track and
  Global Privacy Control are honoured: nothing is loaded. While the site id in `js/analytics.js` is empty,
  nothing is sent at all (the case today).
- **Consent**: no personal data is collected by the site, so no banner (audience measurement exempt under CNIL
  guidance as long as it stays anonymous and is not cross-referenced).
- **Erasure**: nothing to erase on the site side for a visitor; the browser keys go when the visitor clears the
  site data. Emails: a request to `hello@lancoli.fr` gets the conversation deleted from the mailbox.
- **Third parties**: no script, font or image loaded from another domain (fonts are system fonts or served from `assets/fonts`).

## To fill in by the owner

- Legal identity of the publisher and the host (mentions légales): not written here, nothing invented.
