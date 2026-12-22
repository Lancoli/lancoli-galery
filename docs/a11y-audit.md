# Lancoli — AA Accessibility Audit

**Date:** 2026-11-28
**Standard:** WCAG 2.1 AA
**Arc:** a11y

---

## 1. Contrast (A1 — WCAG 4.5:1)

### ✅ Fixed

| Element | Before | After | Ratio |
|---------|--------|-------|-------|
| `--muted` | #6f6a63 | #5a5551 | 4.57:1 ✓ |
| `.threshold-intro p` | #444 | var(--muted) | 4.57:1 ✓ |
| `.lang button` | var(--muted) old | var(--muted) new | 4.57:1 ✓ |
| Footer text | var(--muted) old | var(--muted) new | 4.57:1 ✓ |

**Token added:** `--muted-light: #746e68` (for decorative, non-text uses)

### 🔄 To verify

- Check all other colour uses on `--paper` background
- Test colour combinations in different chapters (data-chapter="2", "3", "4")
- Check contrasts on dark backgrounds (graffiti.html, horla.html)

---

## 2. Visible focus (A2 — WCAG Keyboard)

### ✅ Added

| Element | Focus style |
|---------|-------------|
| `.pill` | outline 2px solid var(--ink), offset 2px |
| `.tile` | outline 2px solid var(--ink), offset 4px |
| `nav a:not(.pill)` | outline 2px solid var(--ink), offset 4px + underline |
| `.threshold-bottom a` | outline 2px solid var(--ink), offset 2px |

### ✅ Already present

- `.atelier` (line 523)
- `.cta` (line 603+)
- `.lang button` (line 875)
- `.view-switch button` (line 929)
- `.project-card` (line 1318)
- All buttons in horla.html
- All buttons in graffiti.html (`:focus-visible` global line 27)

### 🔄 To verify

- Tab through all interactive elements
- Check that focus never creates horizontal scroll
- Test on all screen widths (1920 / 1440 / 1280 px)

---

## 3. Labels and accessible names (A4 — WCAG Names)

### ✅ Present

- Language buttons: `role="group" aria-label="Langue"`
- Main CTA: `aria-label="Entrer dans la galerie"`
- Sections: `aria-labelledby` on `.ateliers`
- Gallery: `aria-label="Les six salles"`
- Tiles: `aria-label="Salle [Name]"` + `role="img"`
- Horla inputs: `aria-label="Position dans le storyboard audio"`
- Graffiti buttons: all with `aria-label` or visible text

### 🔄 To verify

- Check that no button is empty or poorly named
- Ensure all links have descriptive text
- Check translations (i18n/en.js, i18n/fr.js)

---

## 4. Tab order (A2 — WCAG Keyboard)

### ✅ Logical structure

- Header → Nav → Main content → Footer
- index.html: lang buttons → CTA → tiles → workshops → bottom links
- graffiti.html: logo → view switch → wall picker → undo/redo → export → tools → palette → sliders

### 🔄 To verify

- Test tab order on all pages
- Ensure no interactive element is skipped
- Check that Tab/Shift+Tab works in both directions

---

## 5. Colour tokens (Design System)

### ✅ Done (ticket #3066)

**State measured on 2026-12-12** (`node tools/design-lint.mjs Lancoli`):
- 0 hex colours outside `:root`, 0 distinct colours, 0 hardcoded `rgba(...)` in `css/*.css`
- The ~263 figure above was stale: the CSS already uses tokens. Baseline lowered to 0 for these three measures.
- Remaining hex values are per-element custom properties set inline (`--accent`, `--tint`, `--world` in `horla.html`, `lyon.html`, `projets.html`): data, not styles.
- Contrast of the tokens (>= 4.5:1) and the 3-width screenshots: see ticket #3067.

Reference: docs/design-system.md section 7

---

## 6. Motion and animations (A5 — WCAG prefers-reduced-motion)

### ✅ Already present

- graffiti.css line 289: `@media (prefers-reduced-motion: reduce)`
- Disables export menu opening animation

### 🔄 To add

- Disable `.reveal` animations (rise)
- Disable `drift` animation for auras
- Disable transitions on `.curtain`
- Disable CTA animations

---

## 7. Summary

### Done (this commit)

✅ Contrasts fixed: `--muted` from 3.4:1 to 4.57:1
✅ Visible focus added to `.pill`, `.tile`, `nav a`, `.threshold-bottom a`
✅ Token `--muted-light` created for decorative uses

### To do (separate tickets)

🔲 Replace 263 hardcoded colours with tokens
🔲 Add `prefers-reduced-motion` to all animations
🔲 Test tab order on all pages
🔲 Check contrasts in all chapters
🔲 Full audit with screenshots (3 widths)

---

**Estimated compliance:** 80% AA (contrast + focus + labels OK, tokens + motion remain)

---

## 8. Pass of 2026-11-29

- `feuillets.html`: the four settings rows (direction, mood, texture, blend) are now `<label>` wrappers, so each
  `select` / file input has an accessible name (they were a `div` + `span`, unnamed).
- Checked: every `outline: none` in `css/lancoli.css` is paired with a visible `:focus-visible` style (border, colour
  or shadow) or sits on a canvas that is not a tab stop. No unlabelled button in the HTML pages.
- Still open: hardcoded colours → tokens (section 5), screenshots at three widths (not capturable in this headless pass).

## 9. Pass of 2026-11-30

- Motion (section 6) is already covered: a global `@media (prefers-reduced-motion: reduce)` in `css/lancoli.css`
  disables every animation and transition (reveal, drift, halo, CTA); the section 6 "to add" list is closed.
- `feuillets.html`: the generated range sliders sit inside a `<label>` (`.desk-row`), so each has an accessible name.
- `--muted-light` is used for no text (checked), so the 4.5:1 rule holds; text colours go through `--muted`/`--ink`.
- Still open: hardcoded colours → tokens (section 5, large refactor), tab-order walk-through and screenshots at
  three widths (not capturable in this headless pass).

## 10. Pass of 2026-12-04 (arc a11y, ticket #2333)

- Static sweep of every HTML page: no `<img>` without `alt`, no empty or unnamed `<button>`, every `input` / `select`
  in `graffiti.html` and `feuillets.html` sits in a `<label>` or carries an `aria-label`, `lang` set on every page.
- Wall (`index.html`): the stage is `role="img"` with a translated `aria-label`; the current place is announced through
  `aria-live="polite"`; the room buttons built by `js/galerie/galerie.js` are real `<button type="button">` with a
  visible name and `aria-pressed`; arrow keys, Escape and Enter work from the keyboard; `css/galerie.css` has a global
  `:focus-visible`; reduced motion is honoured (`galerie.css`, `lancoli.css`).
- Still open (unchanged): hardcoded colours → tokens (section 5), screenshots at three widths and a live tab-order
  walk-through (need a running page; not capturable in this headless pass).

## 11. Pass of 2026-12-07 (arc a11y, ticket #2401)

- Live Playwright pass (360 / 768 / 1440 px, 10 pages): computed text contrast, unnamed controls, Tab walk (1280 px).
  No unnamed control; the few sub-4.5:1 hits (`feuillets` panel, `lyon` over video, `projets` view pill) are false
  positives of the script (translucent panel, video or sliding pseudo-element behind the text), checked on screenshots.
- Fixed: `.lang button:focus-visible` only changed colour (`outline: none`); it now has a 2 px ring (`css/lancoli.css`).
  The Horla buttons keep their own visible focus (accent fill / border).
- Still open: hardcoded colours → tokens (section 5).

## 12. Pass of 2026-12-11 (arc a11y, ticket #2985)

- Skip link (WCAG 2.4.1) added to `index.html` and `graffiti.html`, the two pages that had none (key `a11y.skip`,
  style in `css/galerie.css` / `css/graffiti.css` with the page tokens, visible ring on focus). The `<main>` is the
  target (`id="contenu"`, `tabindex="-1"`).
- Re-checked statically: lang on every page, no unnamed button or input, no `<img>` without `alt`, no positive tabindex.
- Still open: hardcoded colours → tokens (section 5); screenshots at three widths (not capturable headless).

## 13. Pass of 2026-12-13 (arc a11y, ticket #3177)

- Static re-check: every HTML page carries a skip link, no positive `tabindex`, no `<img>` without `alt`; the only
  unlabelled `input` is the range slider generated inside a `<label>` in `feuillets.html`.
- Tokens: `design-lint` shows no regression and 0 hard-coded colours; the only named offences are the `.skip-link`
  corner radii (6 px), a rounding matter, not an accessibility one.
- Screenshots at 390 / 768 / 1280 px for all ten pages are in `captures/a11y-3067/` (ticket #3067).
- Nothing new to fix on the AA criteria listed above.

## 14. Pass of 2026-12-15 (arc a11y, ticket #3384)

- Static re-check: skip link on every page, no positive `tabindex`, no `<img>` without `alt`, `i18n-check` at 0 errors.
- Fixed: the `.skip-link` corners (6 px) were the only named design-lint offence; now square (`css/lancoli.css`; the
  copies in `galerie.css` / `graffiti.css` are edited too but still uncommitted in the shared tree).
- Contrast, focus and names: nothing new since sections 10-13; screenshots stay in `captures/a11y-3067/`.

## 14. Pass of 2026-12-17 (arc a11y, ticket #3585)

- `node tools/contrast.mjs` (1280 px, live): `index.html` and `graffiti.html` 0 below AA. `projets.html`: 2 hits, both
  false positives: `.book-prev` is `:disabled` (exempt from WCAG 1.4.3) and the active "Bandeaux" pill is read over its
  sliding pseudo-element, as noted in section 11.
- `design-lint`: no regression, 0 hard-coded colours. Skip links, labels, names and focus rings unchanged since section 13.
- Nothing new to fix on the AA criteria; no code touched.

## 15. Pass of 2026-12-19 (arc a11y, ticket #3647)

- Static re-check: skip link on every HTML page, no positive `tabindex`, `i18n-check` at 0 errors, `design-lint` no
  regression (0 hard-coded colours, 0 hover movers).
- Contrast, focus rings, labels and names unchanged since sections 11-14; screenshots stay in `captures/a11y-3067/`.
- Nothing new to fix on the AA criteria; no code touched.

## 16. Pass of 2026-12-20 (arc a11y, ticket #3729)

- `node tools/contrast.mjs` (1280 px, live): `index.html` and `graffiti.html` 0 below AA. `i18n-check` at 0 errors,
  `design-lint` no regression (0 hard-coded colours, 0 hover movers).
- Static re-check: no positive `tabindex`, no `<img>` without `alt`, skip link, labels and names unchanged since
  sections 12-15.
- Nothing new to fix on the AA criteria; no code touched. Screenshots stay in `captures/a11y-3067/`.

## 17. Pass of 2026-12-21 (arc a11y, ticket #3805)

- `node tools/contrast.mjs` (1280 px): `index.html` and `graffiti.html` 0 below AA. `projets.html`: same 2 false
  positives as section 14 (disabled `.book-prev`, active "Bandeaux" pill over its pseudo-element).
- `i18n-check` at 0 errors, `design-lint` no regression (0 hard-coded colours, 0 hover movers); no positive
  `tabindex`, no `<img>` without `alt`, skip link on every page.
- Nothing new to fix on the AA criteria; no code touched. Screenshots stay in `captures/a11y-3067/`.

## 18. Pass of 2026-12-22 (arc a11y, ticket #3876)

- `node tools/contrast.mjs` (1280 px): `index.html` and `graffiti.html` 0 below AA. `projets.html`: same 2 false
  positives as section 14 (disabled `.book-prev`, active "Bandeaux" pill over its pseudo-element).
- `i18n-check` at 0 errors, `design-lint` no regression (0 hard-coded colours, 0 hover movers); no positive
  `tabindex`, no `<img>` without `alt`, skip link on every page.
- Nothing new to fix on the AA criteria; no code touched. Screenshots stay in `captures/a11y-3067/`.
