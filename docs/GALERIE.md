# Lancoli Galerie — the wall

> Owner's brief, 2026-11-30. Everything here comes from David; nothing is invented. Open questions are marked **?**.

## The idea

The visual-arts site is no longer a set of pages: it is **one large wall** you travel across. The current pages
become **places on that wall**. Moving between them is a camera move, which opens up depth of field, grain and
light effects, and lets each place be displayed exactly as it deserves.

- **Sober, elegant, impressive.** Quiet luxury, but the first look must stop you.
- **A real environment carries it**: not a flat background, a space (3D when it serves; Blender for the assets).
- **Naturalist art direction**: plants, organic forms, living forms; artistic entomology is welcome.

## The big boxes

| Box | What it is | First cut |
|---|---|---|
| **Wall / scene** | the canvas, camera paths between places | one wall, fixed camera stops, smooth travel |
| **Lighting** | gallery light: spots on frames, ambient falloff | baked look, one key light per frame |
| **Frames** | elegant frames, A formats: A4, A2, small A (**?** exact list) | one frame component, ratio from the format |
| **Collections** | several photo collections, switchable on the wall | data file per collection, owner supplies photos |
| **Set dressing** | plants, organic shapes, insects behind the frames | Blender assets, low poly + textures |
| **Doors (objects)** | objects in the scene lead elsewhere | boombox → Orlando Blast; poster / kit → products |
| **Post-effects** | depth of field, grain, vignette | light, must hold 60 fps |
| **Toolbox** | mur libre, stories, pochette: tools, not exhibited pages | moved behind a toolbox entry, maybe a 3D object |

Constraints already in force: hover moves nothing, 60 fps measured, every visitor sentence in fr + en.

## Products: the Scavenger kit

A belt-pouch kit: when you go out with it, you carry the essential.
**Drink · make fire · cut · collect (forage) · carry · food.** One pouch per function, well made.
It appears in the scene (poster or object) and is a door to the products. Derived products possible.

**?** price, materials, pouch list per kit, made by hand or produced.

## Milestones: a product track

Beside N0–N3 (presentability), the Galerie needs a **product track**: a product exists, is photographed,
priced, orderable, delivered. To be added as its own milestone tab in HAL (ticket), not mixed into N0–N3.
The whole infrastructure exists to serve the product side.

## The place to be (2026-11-30, second part)

The Galerie must **help sell value**: very clean, every interaction puts the content forward.
It is the place you would like to know in real life: style, animation, dubstep sets, a lot going on.

- **Bridges to the other sites, without leaving the Galerie**: gold records on the walls lead back to the Studio;
  a Studio simulator inside the Galerie (as HAL does), Lancoli radio, turntables.
  What HAL provides can later be transcribed here through gateways and interfaces.
- **Leaving Home** gets a place on the wall; its form is still open (**?** a piece with bones, with motherboards).

## Start slow

1. Frames on a wall, the toolbox, the boombox. Nothing else.
2. **Reuse, never twice**: the boombox already exists in Three.js (`js/horla.js`, `MODELS.boombox`); extract it
   into a shared module rather than rebuilding it.
3. Everything else is a **placeholder box** on the wall, behind a feature flag that is off by default, the way
   LancoliStudio does it (`FEATURE_*` in `.env`, `js/config.template.js`): off means hidden, or a sober
   "coming" box, never a broken door. First flags: `GALERIE_STUDIO`, `GALERIE_RADIO`, `GALERIE_PLATINES`,
   `GALERIE_LEAVING_HOME`, `GALERIE_KIT`.

## Where it lives (first cut, 2026-11-30)

- `index.html` is the wall; `js/galerie/galerie.js` the scene, `js/galerie/config.js` the switches, `css/galerie.css` the chrome.
- `js/scene/boombox.js` is the shared radio set (Galerie + Horla).
- The previous home is kept as a hidden copy: `ancien.html` (noindex, linked from nowhere). The other pages stay
  as they are and are imported onto the wall one at a time.
- Collections use the site's own images (Leaving home stills, covers) until the owner's photos arrive.
- The mural behind the frames is generated from HTML: `node tools/fresque.mjs` renders `assets/mur/fresque.html` (tablet layout, hero + the six coloured tiles) to `assets/mur/fresque.png`; the scene sprays it on the wall. Edit the HTML, run again.

## Several galleries (2026-12-01)

One long wall, rooms side by side (`GALLERIES` in js/galerie/galerie.js, one room every 4.6 m to the left): number and name painted on the wall, a pilaster between two rooms, the window light follows the visitor. The bar lists the galleries; a room loads its pictures when the visitor comes near. Adding a gallery = one entry in `GALLERIES` (images + backs) and a `galerie.col.<key>` key.
