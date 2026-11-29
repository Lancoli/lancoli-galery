# Offer — online digital workshops (scoping note)

> Status: **draft to validate by David**. Nothing here is published: no price, theme, duration or date was supplied,
> so every such item is an open question or a labelled hypothesis. Source: ticket #1268 (follow-up of #1263 / #1260).

## What is given (David's words)

- Workshops held **online** (dematerialised): people practise remotely.
- Participants **leave with prints** (physical prints of what they made).

That is all. Everything below is to validate.

## Where it would live

- Page: **Démarche** (`demarche.html`, the artist page: sections Terrains · Fait main · Repères). There is **no
  "prestations" block yet** on it or elsewhere on the site: it would be a new section, added only once the offer is defined.
- Wording: visitor text in both `js/i18n/fr.js` and `js/i18n/en.js` (same keys), checked by `node tools/i18n-check.js`.
- Not to be confused with the existing "Ateliers" of the home page (`#ateliers`: Mur libre, Stories), which are
  interactive tools, not a paid or scheduled offer. Open question: rename one of the two to avoid confusion?

## Questions for David (facts that cannot be invented)

1. **Theme(s)**: which practice(s) (graffiti, drawing, collage, digital print-making…)?
2. **Audience**: schools, associations, companies, individuals, kids/adults?
3. **Duration and rhythm**: one session or a cycle? How long? Group size?
4. **Price / quote**: public price, or "on quote" only? Who pays for the prints and the shipping?
5. **Prints**: which format and quality, printed by whom, how delivered (post), delivery area and delay?
6. **Tools**: which platform for the video session, what do participants need at home?
7. **Booking**: through the contact page, or a dedicated form? Calendar of dates?
8. **Credits / links**: any partner, venue or reference to name?

## Hypotheses (to confirm or drop)

- H1: one-off online session (live video), a digital creation step, then a **print sent by post** afterwards.
- H2: sold **on quote** through `contact.html` at first (no public price), to avoid committing to figures.
- H3: the tone stays that of Démarche: committed, hand-made, care.

## Done when

- [x] Offer framed in this note.
- [ ] David answers the questions above → add a "Prestations" section on `demarche.html` (fr/en, i18n keys).
- [ ] Sheet in LancoliCode (ticket raised from this one).
