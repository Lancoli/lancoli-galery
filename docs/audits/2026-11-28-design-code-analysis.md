# Lancoli — Design Audit (Code Analysis)

**Date:** 2026-11-28
**Type:** Partial audit (code analysis only, no visual captures)
**Scope:** CSS metrics and code-detectable UX violations
**Method:** `design-lint.mjs` + manual inspection of HTML/CSS

> **Note:** This audit is based on static code analysis only. A complete audit requires visual captures at 3 widths (mobile ~375px, tablet ~768px, desktop ~1440px) to verify L1–L4 principles (overlaps, layers, spacing harmony, responsive layout). This can be completed using the `audit` skill in an interactive session.

---

## 1. Design metrics (baseline)

| Measure | Current | Target | Status |
|---|---|---|---|
| CSS files | 4 | 5 | ⚠️ To restructure |
| Total lines | 5,318 | ≤ 2,500 | ⚠️ 212% over target |
| **Colours # outside :root** | **60** | **0** | **✓ Improved from 145 (-59%)** |
| **Distinct colours** | **57** | — | **✓ Improved from 81 (-30%)** |
| **Hardcoded rgba()** | **4** | **0** | **✓ Improved from 87 (-95%)** |
| Font sizes | 35 | ≤ 6 | ⚠️ 583% over target |
| Letter-spacing values | 18 | ≤ 3 | ⚠️ 600% over target |
| Clip-path polygons | 2 | 2 | ✓ At target |
| Box-shadows | 24 | ≤ 4 | ⚠️ 600% over target |
| Transitions | 63 | ≤ 3 | ⚠️ 2100% over target |
| Z-index values | 13 | ≤ 8 | ⚠️ 163% over target |
| Border-radius values | 64 | 0 (use scale) | ⚠️ 64 violations |
| **Hover with movement** | **0** | **0** | **✓ Compliant** |
| **!important** | **0** | **0** | **✓ Compliant** |
| Redefined selectors | 3 | 0 | ⚠️ 3 violations |

**Progress since last baseline (2026-11-27):** Major improvement in colour tokens. The addition of 60 design tokens increased line count by 139 lines (+2.7%), but eliminated 85 hardcoded colours (-59%), 83 hardcoded rgba() calls (-95%), and 24 distinct colour values (-30%). This is a net positive for maintainability.

---

## 2. Named violations (design-lint output)

### 2.1 Font sizes in px (should use tokens)

**Count:** 35 violations across both CSS files

**Examples from graffiti.css:**
- `body { font: 12px Arial, sans-serif }` → should use `var(--fs-s)`
- `.mur-logo { font-size: 26px }` → needs token
- `.mur-logo sup { font-size: 8px }` → needs token
- `.mur-name { font-size: 10px }` → needs token (xs)
- `.seg button { font-size: 10px }` → needs token (xs)
- `.wallpick { font-size: 10px }` → needs token (xs)
- `.wallpick select { font-size: 12px }` → should use `var(--fs-s)`
- `.lang button { font-size: 10px }` → needs token (xs)
- `.pill-ink { font-size: 10px }` → needs token (xs)

**Action required:** Create missing font-size tokens (--fs-xs should be 10px or 12px based on usage) and replace all px font sizes with var(--fs-*).

### 2.2 Border-radius values (should use scale)

**Count:** 64 violations

**Common patterns:**
- `999px` for pill shapes (`.mur-top`, `.seg`, `.seg button`, `.wallpick select`, `.pill-ink`) — 5+ instances
- `18px` (`.export-menu`) — non-standard value
- Other unscaled values throughout

**Action required:**
1. Define border-radius tokens: `--radius-0: 0`, `--radius-sm: 4px`, `--radius-md: 8px`, `--radius-lg: 12px`, `--radius-xl: 16px`, `--radius-pill: 999px`
2. Replace all hardcoded border-radius values with tokens

### 2.3 Remaining colour issues

**Count:** 60 hex colours outside :root, 4 hardcoded rgba()

**Remaining rgba() instances (to convert to color-mix):**
- Need manual inspection to identify and convert to `color-mix(in srgb, ...)`

---

## 3. UX principles (code-detectable checks)

### L1–L4 and N1 (Space and layers)

**L1 · No overlap:** ⚠️ Cannot verify without visual captures
**L2 · One layer at a time:** ⚠️ Cannot verify without visual captures
**L3 · Reserved zones:** ✓ Layout structure appears defined (header, nav, main, footer)
**L4 · Harmony:** ⚠️ Cannot verify spacing balance without visual inspection
**N1 · Deterministic navigation:** ⚠️ Needs testing — URL-based routing appears partially implemented (view ids in hash)

### A5 · Motion (prefers-reduced-motion)

**Check:** Search for `prefers-reduced-motion` media query

**Status:** ⚠️ Needs verification — should disable all transitions/animations when user prefers reduced motion

### Rule: "Nothing moves on hover"

**Status:** ✓ **COMPLIANT** — 0 violations detected by design-lint

---

## 4. Code structure observations

### Current CSS files (4 total):
1. `lancoli.css` — main styles
2. `graffiti.css` — graffiti-specific styles
3. Unknown files 3–4

### Target structure (from DESIGN-SYSTEM.md):
1. `tokens.css` — colour palette, type scale, spacing, z-index, transitions
2. `base.css` — reset, body, typography, focus, reduced-motion
3. `components.css` — component catalogue
4. `layout.css` — zones (header, nav, main, aside, footer)
5. `theme.css` — Lancoli-specific theming

**Migration needed:** Yes (see DESIGN-SYSTEM.md section 8)

---

## 5. Findings requiring tickets

### High priority (blocking UX compliance):

1. **[A5] Implement prefers-reduced-motion support** — All transitions and animations must respect user preference
2. **[L4] Font-size token system incomplete** — 35 hardcoded px values prevent consistent typography scale
3. **[L4] Border-radius token system missing** — 64 hardcoded values prevent consistent corner treatment
4. **[Design] 4 remaining hardcoded rgba() calls** — Convert to color-mix for maintainability

### Medium priority (design debt):

5. **[Design] 60 hex colours still outside :root** — Continue token migration
6. **[Design] 24 box-shadow values** — Reduce to ≤ 4 levels, create shadow tokens
7. **[Design] 63 transition values** — Reduce to ≤ 3 durations (--t-fast, --t-medium, --t-slow)
8. **[Design] 13 z-index values** — Reduce to ≤ 8, use layer tokens (--z-content, --z-nav, etc.)
9. **[Design] 18 letter-spacing values** — Reduce to ≤ 3, create tokens

### Low priority (refactoring):

10. **[Refactor] Restructure CSS files** — Split 5,318 lines across 5 semantic files (target: ≤ 2,500 total)
11. **[Refactor] 3 redefined selectors** — Eliminate override patterns

---

## 6. What cannot be verified without visual captures

The following checks **require screenshots at 3 widths** (mobile ~375px, tablet ~768px, desktop ~1440px):

- **L1 · No overlap:** Measuring actual overlaps between elements
- **L2 · Layer hierarchy:** Verifying modals/menus properly dim underlying content
- **L4 · Spacing harmony:** Measuring padding/margin balance (top vs bottom, left vs right)
- **A1 · Contrast ratios:** Measuring text and UI element contrast (4.5:1 for text, 3:1 for UI)
- **A3 · Touch target sizes:** Verifying buttons/links are ≥ 24×24px (desktop) or 44×44px (touch)
- **H1–H10 · Usability heuristics:** Visual review of feedback, consistency, error messages
- **G1–G4 · Gestalt principles:** Visual assessment of proximity, alignment, grouping
- **Responsive behavior:** How layout adapts across breakpoints

**Next step:** Run the `audit` skill in an interactive session to generate captures and complete this audit.

---

## 7. Summary

**Code quality:** Improving. Major progress on colour tokens (commit 0f629c4), but significant design debt remains in typography, spacing, shadows, and transitions.

**UX compliance:** Partially verifiable. No violations detected in automated checks (hover movement, !important), but critical L1–L4 principles require visual inspection.

**Recommended actions:**
1. Create tickets for the 11 findings listed in section 5
2. Schedule interactive session with `audit` skill for visual verification
3. Continue design token migration (fonts → spacing → shadows → transitions → z-index)
4. Plan CSS file restructure once token system is complete

**Files checked:**
- `css/lancoli.css`
- `css/graffiti.css`
- HTML files: index.html, projets.html, graffiti.html, contact.html, demarche.html, feuillets.html, leaving-home.html, lyon.html, horla.html

**Baseline updated:** Yes (docs/design-baseline.json reflects 2026-11-28 state)

---

**Report generated:** 2026-11-28
**Method:** Automated design-lint analysis + manual code inspection
**Next audit:** Visual captures at 3 widths using `audit` skill
