// Lancoli Galerie: one wall, framed works, a boombox, a toolbox. Brief: docs/GALERIE.md.
// The visitor is free: drag to turn, wheel to zoom, right-drag to move. A click on a piece glides towards it, never locks.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const t = (key, fallback) => (window.lancoliT ? window.lancoliT(key) : fallback);
const flags = window.GALERIE_FLAGS || {};
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Galleries: several rooms side by side on one long wall, numbered, a pilaster between each ----------
// The visitor walks from one to the next; the neighbour's first frames show at the edge, so it reads as "there is more".
const LH = ['001', '002', '003', '004', '005', '006', '012', '013', '014', '015', '017', '018'];
const ROOM = 4.6; // metres between two rooms
const sortie = (title, sub, note, href) => ({ title, sub, note, href, kind: 'sortie' });
const GALLERIES = [
    {
        key: 'covers', name: 'Travaux choisis',
        images: ['ronny', 'convalescence', 'full-circle-revolution', 'la-fenetre-dans-l-eau', 'tmwtv', 'lls', 'ghostpel'].map((n) => `assets/covers/web/${n}.webp`),
        // kind 'prod' (made for someone) turns the other way from a 'sortie'
        verso: [
            sortie('Ronny', 'Single · 2025', 'Le premier sorti de l’atelier'),
            { title: 'Convalescence', sub: 'Feather · album · 2025', kind: 'prod', note: 'Pochette pour Feather' },
            sortie('Full Circle Revolution', 'Album · clips 2026', 'Le cercle, et ses clips'),
            sortie('La fenêtre dans l’eau', 'Album', 'À écouter fenêtre ouverte'),
            { title: 'TMWTV', sub: 'Ibwin · album', kind: 'prod', note: 'Pochette pour Ibwin' },
            sortie('Lost Last State', 'Album', 'Le dernier état, avant la suite'),
            sortie('Ghostpel', 'Single', 'Un gospel de fantômes')
        ].map((v) => ({ href: 'projets.html#works', ...v }))
    },
    {
        key: 'leaving', name: 'Leaving home',
        images: LH.map((n) => `assets/projects/leaving_home/LH_${n}.webp`),
        verso: LH.map((n) => sortie('Leaving home', `Photographie n° ${n}`, 'Une série en cours', 'ancien.html'))
    },
    {
        key: 'horla', name: 'Le Horla',
        images: ['bars-01', 'estate-03', 'room-02', 'salon-01', 'station-01', 'bars-03', 'estate-07', 'room-07', 'salon-05', 'station-04']
            .map((n) => `assets/projects/Horla/web/${n}-s.webp`),
        verso: ['Bars', 'Estate', 'Room', 'Salon', 'Station', 'Bars', 'Estate', 'Room', 'Salon', 'Station']
            .map((place) => sortie('Le Horla', place, 'Un conte moderne, en lieux', 'horla.html'))
    },
    {
        key: 'lyon', name: 'Lyon',
        images: ['jour-dalles', 'nuit-graff', 'ville-tunnel', 'jour-opera', 'nuit-bowl', 'ville-bombes', 'jour-pont', 'nuit-file', 'ville-caps']
            .map((n) => `assets/projects/lyon/web/${n}-s.webp`),
        verso: ['Jour', 'Nuit', 'Ville', 'Jour', 'Nuit', 'Ville', 'Jour', 'Nuit', 'Ville']
            .map((when) => sortie('Lyon', when, 'La ville, de jour comme de nuit', 'lyon.html'))
    }
].map((g, i) => ({ ...g, index: i, x: -ROOM * i, label: t(`galerie.col.${g.key}`, g.name) }));
// A formats in metres (portrait), the frames the owner owns
const A = { A2: [.42, .594], A4: [.21, .297], A5: [.148, .21] };
// A salon hang: tight, vertical, four columns climbing the wall. Frames without an image stay hidden.
const SLOTS = [
    { format: 'A4', x: -.72, y: 2.62 }, { format: 'A2', x: -.72, y: 1.9 }, { format: 'A5', x: -.72, y: 1.18 },
    { format: 'A5', x: -.17, y: 2.72 }, { format: 'A4', x: -.17, y: 2.2 }, { format: 'A4', x: -.17, y: 1.68 }, { format: 'A5', x: -.17, y: 1.2 },
    { format: 'A2', x: .35, y: 2.3 }, { format: 'A4', x: .35, y: 1.5 },
    { format: 'A4', x: .92, y: 2.55 }, { format: 'A5', x: .92, y: 2.05 }, { format: 'A4', x: .92, y: 1.55 }
];
const PLACEHOLDERS = [
    { flag: 'STUDIO', name: 'Lancoli Studio' },
    { flag: 'RADIO', name: 'Radio Lancoli' },
    { flag: 'PLATINES', name: 'Platines' },
    { flag: 'LEAVING_HOME', name: 'Leaving home' },
    { flag: 'KIT', name: 'Scavenger kit' }
].filter((p) => flags[p.flag]);

const stage = document.querySelector('.galerie-stage');
let renderer;
try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
} catch (error) {
    document.querySelector('.galerie-fallback').hidden = false;
    document.querySelector('.galerie-bar').hidden = true;
    throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
// white exhibition room, cool daylight
scene.background = new THREE.Color(0xe6eaee);
scene.fog = new THREE.Fog(0xe6eaee, 7, 16);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .55;
scene.add(new THREE.HemisphereLight(0xe4ecff, 0xb9b4aa, 1.1));

// The sun through a tall window off frame on the left (idea and dust shader from Hal's atelier theme):
// a spot projecting the window's mullions on the wall, with real soft shadows of the frames.
const windowCookie = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    g.filter = 'blur(3px)';
    g.fillStyle = '#fff';
    for (let col = 0; col < 2; col++) for (let row = 0; row < 3; row++) g.fillRect(58 + col * 72, 30 + row * 66, 64, 58);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
})();
const sun = new THREE.SpotLight(0xfff4e6, 70, 20, .42, .35, 1);
sun.position.set(-4.5, 3.5, 2.1);
sun.target.position.set(-.1, 1.7, 0);
sun.map = windowCookie;
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -.0004;
sun.shadow.normalBias = .02;
sun.shadow.radius = 6;
scene.add(sun, sun.target);
// cool sky fill from the front, a soft shadow of its own
const sky = new THREE.DirectionalLight(0xd6e3ff, .7);
sky.position.set(1.5, 4, 6);
sky.castShadow = true;
sky.shadow.mapSize.set(1024, 1024);
Object.assign(sky.shadow.camera, { left: -3, right: 4.5, top: 3.5, bottom: -.5, near: 1, far: 15 });
sky.shadow.radius = 8;
sky.shadow.bias = -.0005;
scene.add(sky, sky.target);
const camera = new THREE.PerspectiveCamera(38, 1, .15, 30);

// ---------- Procedural textures (canvas), replaced by Blender bakes later ----------
const paint = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};
let seed = 11;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const plaster = paint(512, 512, (g, w, h) => {
    g.fillStyle = '#f1f2f2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
        const v = 215 + rand() * 30 | 0;
        g.fillStyle = `rgba(${v},${v},${v + 4},${.05 + rand() * .07})`;
        g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3);
    }
});
plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
plaster.repeat.set(8, 2.4);

const planks = paint(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
        const v = 168 + rand() * 18 | 0;
        g.fillStyle = `rgb(${v + 14},${v + 4},${v - 14})`;
        g.fillRect(0, i * h / 8, w, h / 8 - 2);
        for (let k = 0; k < 40; k++) {
            g.fillStyle = `rgba(0,0,0,${rand() * .12})`;
            g.fillRect(0, i * h / 8 + rand() * h / 8, w, 1);
        }
    }
});
planks.wrapS = planks.wrapT = THREE.RepeatWrapping;
planks.repeat.set(4, 6);

const softShadow = paint(128, 128, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(40,50,70,.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
});

// ---------- The room ----------
// Plaster relief: a height field (trowel strokes + fine grain) turned into a normal map, and a roughness map
// where the trowel polished the plaster. Shared by the wall and the paint, so the mural follows the wall.
const HSIZE = 512;
const height = new Float32Array(HSIZE * HSIZE);
{
    const lattice = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rand(); return a; };
    const octaves = [[8, .5], [32, .3], [128, .2]].map(([n, amp]) => ({ n, amp, v: lattice(n) }));
    for (let y = 0; y < HSIZE; y++) for (let x = 0; x < HSIZE; x++) {
        let h = 0;
        for (const o of octaves) {
            const fx = x / HSIZE * o.n, fy = y / HSIZE * o.n;
            const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
            const at = (i, j) => o.v[((j % o.n) * o.n) + (i % o.n)];
            const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
            const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
            const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
            h += (top + (bottom - top) * sy) * o.amp;
        }
        height[y * HSIZE + x] = h;
    }
}
const mapFrom = (pixel) => {
    const c = document.createElement('canvas');
    c.width = c.height = HSIZE;
    const g = c.getContext('2d');
    const img = g.createImageData(HSIZE, HSIZE);
    for (let y = 0; y < HSIZE; y++) for (let x = 0; x < HSIZE; x++) img.data.set(pixel(x, y), (y * HSIZE + x) * 4);
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
};
const H = (x, y) => height[((y + HSIZE) % HSIZE) * HSIZE + ((x + HSIZE) % HSIZE)];
const plasterNormal = mapFrom((x, y) => {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 6, dy = (H(x, y + 1) - H(x, y - 1)) * 6;
    const len = Math.hypot(dx, dy, 1);
    return [(-dx / len * .5 + .5) * 255, (dy / len * .5 + .5) * 255, (1 / len * .5 + .5) * 255, 255];
});
// three reads roughness from the green channel: polished ridges (high) shine, hollows stay matte
const plasterRough = mapFrom((x, y) => { const r = 255 * (.98 - Math.max(0, H(x, y) - .55) * 1.6); return [r, r, r, 255]; });
for (const tex of [plasterNormal, plasterRough]) tex.repeat.set(34, 3.8);

const WALL_W = 40;
const wall = new THREE.Mesh(new THREE.PlaneGeometry(WALL_W, 4.4), new THREE.MeshStandardMaterial({ map: plaster, roughness: 1, roughnessMap: plasterRough, normalMap: plasterNormal, normalScale: new THREE.Vector2(.32, .32) }));
wall.position.set(2, 2.2, 0);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(WALL_W, 8), new THREE.MeshStandardMaterial({ map: planks, roughness: .7, metalness: .05 }));
floor.rotation.x = -Math.PI / 2;
floor.position.set(2, 0, 4);
const skirting = new THREE.Mesh(new THREE.BoxGeometry(WALL_W, .1, .02), new THREE.MeshStandardMaterial({ color: 0xe9eaea, roughness: .6 }));
skirting.position.set(2, .05, .01);
wall.receiveShadow = floor.receiveShadow = true;
scene.add(wall, floor, skirting);

// gallery spots: a warm key per zone, soft edges
const spot = (x, y, tx, ty, intensity = 14) => {
    const light = new THREE.SpotLight(0xf4f7ff, intensity * .45, 8, .5, .85, 1.3);
    light.position.set(x, 4.1, 1.6);
    light.target.position.set(tx, ty, 0);
    scene.add(light, light.target);
    return light;
};
spot(-.72, 3.3, -.72, 1.9, 12);
spot(.1, 3.3, .1, 2.1, 14);
spot(.92, 3.3, .92, 2, 10);
spot(1.95, 3.3, 1.95, .8, 9);

// ---------- The mural: ancien.html rendered by tools/fresque.mjs, sprayed on the wall ----------
// Edges dissolved like an aerosol (soft overspray + speckles), a few worn holes; the paint is a little glossier
// than the plaster and keeps its relief.
// size follows the PNG's ratio (tablet portrait, 900 × 1150)
const MURAL = { w: 2.9, h: 3.7, x: .1, y: 1.95 };
const muralMat = new THREE.MeshStandardMaterial({
    transparent: true, roughness: .62, normalMap: plasterNormal, normalScale: new THREE.Vector2(.32, .32),
    polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false
});
const mural = new THREE.Mesh(new THREE.PlaneGeometry(MURAL.w, MURAL.h), muralMat);
mural.position.set(MURAL.x, MURAL.y, .001);
mural.receiveShadow = true;
scene.add(mural);
// the normal map repeats with the wall's density so both reliefs line up
muralMat.normalMap = plasterNormal.clone();
muralMat.normalMap.repeat.set(34 * MURAL.w / 40, 3.8 * MURAL.h / 4.4);
muralMat.normalMap.needsUpdate = true;
new THREE.ImageLoader().load('assets/mur/fresque.png', (image) => {
    const W = 2048, Hh = Math.round(W * image.height / image.width);
    const c = document.createElement('canvas');
    c.width = W; c.height = Hh;
    const g = c.getContext('2d');
    // the aerosol mask: a soft rounded field broken up by speckles
    const mask = document.createElement('canvas');
    mask.width = W; mask.height = Hh;
    const m = mask.getContext('2d');
    const grad = m.createRadialGradient(W / 2, Hh / 2, Hh * .2, W / 2, Hh / 2, W * .55);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(.7, 'rgba(0,0,0,.9)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = grad;
    m.fillRect(0, 0, W, Hh);
    m.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26000; i++) {
        const x = rand() * W, y = rand() * Hh;
        const edge = Math.hypot((x - W / 2) / (W / 2), (y - Hh / 2) / (Hh / 2));
        if (rand() < edge * .8) { m.globalAlpha = .4 + rand() * .6; m.beginPath(); m.arc(x, y, .6 + rand() * 2.2, 0, 7); m.fill(); }
    }
    // a few worn patches where the plaster shows again
    for (let i = 0; i < 14; i++) { m.globalAlpha = .25; m.filter = 'blur(6px)'; m.beginPath(); m.arc(rand() * W, rand() * Hh, 8 + rand() * 30, 0, 7); m.fill(); }
    m.filter = 'none'; m.globalAlpha = 1;
    // overspray: a blurred, fainter pass under the sharp one
    g.filter = 'blur(5px)'; g.globalAlpha = .45; g.drawImage(image, 0, 0, W, Hh);
    g.filter = 'saturate(2.2) contrast(1.15)'; g.globalAlpha = .95; g.drawImage(image, 0, 0, W, Hh); g.filter = 'none';
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(mask, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    muralMat.map = tex;
    muralMat.needsUpdate = true;
});

// ---------- Frames ----------
// Painted wood grain: fine streaks along the moulding, used as bump and roughness so the black frame reads as
// satin-painted wood instead of a mirror (UVs of the extruded profile are in metres, so the map repeats).
const grain = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
        const v = 90 + rand() * 120 | 0;
        g.strokeStyle = `rgba(${v},${v},${v},${.12 + rand() * .3})`;
        g.lineWidth = .4 + rand() * 1.6;
        const y = rand() * 256, x = rand() * 256, len = 40 + rand() * 200;
        g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * .3, y + (rand() - .5) * 4, x + len * .7, y + (rand() - .5) * 4, x + len, y + (rand() - .5) * 3); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    return tex;
})();
const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x1a1816, roughness: .62, roughnessMap: grain, bumpMap: grain, bumpScale: .6, metalness: 0, clearcoat: .1, clearcoatRoughness: .6, envMapIntensity: .55 });
const matMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: .9 });
const loader = new THREE.TextureLoader();
const makeFrame = (slot, index, gallery) => {
    const [w, h] = A[slot.format];
    // no passe-partout: the picture fills the frame, edge to edge
    const margin = .002;
    const border = .022;
    const group = new THREE.Group();
    group.position.set(slot.x, slot.y, 0);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry((w + margin * 2) * 1.6, (h + margin * 2) * 1.5), new THREE.MeshBasicMaterial({ map: softShadow, transparent: true, depthWrite: false }));
    shadow.position.set(.03, -.04, .002);
    // Moulding: a rectangular ring extruded with a rounded bevel (real thickness, catching the light on its edges)
    const bevel = .005, ow = (w + margin * 2 + border * 2) / 2 - bevel, oh = (h + margin * 2 + border * 2) / 2 - bevel;
    const iw = (w + margin * 2) / 2 + bevel, ih = (h + margin * 2) / 2 + bevel;
    const ring = new THREE.Shape();
    ring.moveTo(-ow, -oh); ring.lineTo(ow, -oh); ring.lineTo(ow, oh); ring.lineTo(-ow, oh); ring.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-iw, -ih); hole.lineTo(-iw, ih); hole.lineTo(iw, ih); hole.lineTo(iw, -ih); hole.closePath();
    ring.holes.push(hole);
    const outer = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: .02, bevelEnabled: true, bevelThickness: .005, bevelSize: bevel, bevelSegments: 3, curveSegments: 1 }), frameMat);
    outer.position.z = .005;
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(w + margin * 2, h + margin * 2), matMat);
    mat.position.z = .031;
    const photoMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .85, envMapIntensity: .2 });
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
    photo.position.z = .032;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w + margin * 2, h + margin * 2), new THREE.MeshPhysicalMaterial({ transparent: true, opacity: .035, roughness: .02, metalness: 0, clearcoat: .2, color: 0xffffff, envMapIntensity: .2 }));
    glass.position.z = .034;
    outer.castShadow = true;
    shadow.material.opacity = .5;
    // the frame turns on a pivot; its soft shadow stays on the wall
    const pivot = new THREE.Group();
    pivot.add(outer, mat, photo, glass);
    const fw = w + (margin + border) * 2, fh = h + (margin + border) * 2;
    const versoMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 });
    const verso = new THREE.Mesh(new THREE.PlaneGeometry(fw - .006, fh - .006), versoMat);
    // landscape frames turn on the horizontal axis, portraits on the vertical one
    const axis = w > h ? 'x' : 'y';
    verso.rotation[axis] = Math.PI;
    pivot.add(verso);
    group.add(shadow, pivot);
    scene.add(group);
    const reach = Math.max(w, h) * 2.4 + .35;
    return { group, pivot, versoMat, axis, size: [fw, fh], dir: 1, flip: 0, href: null, photoMat, aspect: w / h, stop: { kind: 'frame', index, gallery, format: slot.format, pos: [slot.x + reach * .3, slot.y - .06, reach * .8], look: [slot.x, slot.y, 0] } };
};
const frames = [];
for (const gallery of GALLERIES) {
    SLOTS.slice(0, gallery.images.length).forEach((slot) => frames.push(makeFrame({ ...slot, x: slot.x + gallery.x }, frames.length, gallery.index)));
}
const framesOf = (gi) => frames.filter((f) => f.stop.gallery === gi);;

const fit = (texture, aspect) => {
    const ia = texture.image.width / texture.image.height;
    texture.repeat.set(1, 1);
    texture.offset.set(0, 0);
    if (ia > aspect) { texture.repeat.x = aspect / ia; texture.offset.x = (1 - texture.repeat.x) / 2; } else { texture.repeat.y = ia / aspect; texture.offset.y = (1 - texture.repeat.y) / 2; }
};
// The back of a frame: kraft paper, a gallery label, a pencil note, a stamp, an invitation to click
const paintVerso = (frame, v, n) => {
    const [fw, fh] = frame.size;
    const W = 640, H = Math.round(W * fh / fw);
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#c9ab82'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${rand() < .5 ? '90,60,30' : '255,240,210'},${rand() * .12})`; g.fillRect(rand() * W, rand() * H, 1 + rand() * 3, 1); }
    g.strokeStyle = '#1a1816'; g.lineWidth = W * .05; g.strokeRect(0, 0, W, H);
    const pad = W * .11, x = pad * 1.35;
    const ly = H * .16, lh = H * .46;
    g.fillStyle = '#f6f3ec'; g.fillRect(pad, ly, W - pad * 2, lh);
    g.fillStyle = '#c95f12'; g.font = `600 ${W * .045}px system-ui, sans-serif`;
    g.fillText(`N° ${String(n + 1).padStart(2, '0')} · ${v.kind === 'prod' ? 'PROD' : 'SORTIE'}`, x, ly + lh * .17);
    g.fillStyle = '#1b1d20';
    let size = W * .1;
    const title = v.title.toUpperCase();
    g.font = `400 ${size}px Anton, Impact, sans-serif`;
    while (g.measureText(title).width > W - pad * 2.7 && size > 20) { size -= 2; g.font = `400 ${size}px Anton, Impact, sans-serif`; }
    g.fillText(title, x, ly + lh * .45);
    g.fillStyle = 'rgba(27,29,32,.65)'; g.font = `400 ${W * .045}px system-ui, sans-serif`;
    g.fillText(v.sub, x, ly + lh * .62);
    g.fillStyle = '#1b1d20'; g.fillRect(x, ly + lh * .74, W - pad * 2.7, 2);
    g.fillStyle = '#c95f12'; g.font = `600 ${W * .048}px system-ui, sans-serif`;
    g.fillText(t('galerie.verso.cta', 'Cliquer pour entrer') + '  →', x, ly + lh * .9);
    g.save(); g.translate(pad * 1.1, H * .76); g.rotate(-.04);
    g.fillStyle = 'rgba(40,30,20,.78)'; g.font = `italic 400 ${W * .052}px Georgia, serif`;
    g.fillText(v.note, 0, 0); g.restore();
    g.save(); g.translate(W - pad * 1.9, H * .88); g.rotate(-.18);
    g.strokeStyle = 'rgba(201,95,18,.75)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, W * .1, 0, 7); g.stroke();
    g.fillStyle = 'rgba(201,95,18,.8)'; g.font = `600 ${W * .03}px system-ui, sans-serif`; g.textAlign = 'center';
    g.fillText('LANCOLI', 0, -W * .012); g.fillText('GALERIE', 0, W * .03); g.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    frame.versoMat.map?.dispose();
    frame.versoMat.map = tex;
    frame.versoMat.needsUpdate = true;
    // releases and productions turn in opposite directions
    frame.dir = v.kind === 'prod' ? -1 : 1;
    frame.href = v.href;
};
// a room loads its pictures the first time the visitor comes near it
const loaded = new Set();
const loadGallery = (gi) => {
    const gallery = GALLERIES[gi];
    if (!gallery || loaded.has(gi)) return;
    loaded.add(gi);
    framesOf(gi).forEach((frame, i) => {
        paintVerso(frame, gallery.verso[i], i);
        loader.load(gallery.images[i], (texture) => {
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
            fit(texture, frame.aspect);
            frame.photoMat.map = texture;
            frame.photoMat.color.set(0xc8c8c8);
            frame.photoMat.needsUpdate = true;
        });
    });
};

// each room: its number and name painted on the wall, a pilaster on its left, its own light
const pilasterMat = new THREE.MeshStandardMaterial({ color: 0xeef0f2, roughness: .9 });
for (const gallery of GALLERIES) {
    const sign = document.createElement('canvas');
    sign.width = 1024; sign.height = 256;
    const g = sign.getContext('2d');
    g.fillStyle = '#c95f12'; g.font = '600 54px system-ui, sans-serif';
    g.fillText(`${String(gallery.index + 1).padStart(2, '0')} / ${String(GALLERIES.length).padStart(2, '0')}`, 8, 70);
    g.fillStyle = '#1b1d20'; g.font = '400 128px Anton, Impact, sans-serif';
    g.fillText(gallery.label.toUpperCase(), 4, 210);
    const tex = new THREE.CanvasTexture(sign);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .3), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .8, depthWrite: false }));
    plate.position.set(gallery.x - 1.05, 3.45, .003);
    scene.add(plate);
    if (gallery.index > 0) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(.34, 4.4, .22), pilasterMat);
        pilaster.position.set(gallery.x + ROOM / 2 - .35, 2.2, .11);
        pilaster.castShadow = pilaster.receiveShadow = true;
        scene.add(pilaster);
        spot(gallery.x - .2, 3.3, gallery.x - .2, 2, 16);
        spot(gallery.x + .9, 3.3, gallery.x + .9, 2, 10);
    }
}

// ---------- Boombox on a plinth: door to Horlando Blast ----------
const plinthMat = new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: .85 });
const plinth = new THREE.Mesh(new THREE.BoxGeometry(.9, .62, .5), plinthMat);
plinth.position.set(1.95, .31, .35);
scene.add(plinth);
const boom = window.LancoliBoombox.build(THREE);
boom.group.scale.setScalar(.17);
boom.group.position.set(1.95, .62 + .2, .35);
boom.group.rotation.y = -.18;
boom.group.traverse((o) => { o.castShadow = true; });
plinth.castShadow = plinth.receiveShadow = true;
scene.add(boom.group);

// ---------- Toolbox: a wooden crate on the floor ----------
const crate = new THREE.Group();
const wood = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: .8 });
const crateBody = new THREE.Mesh(new THREE.BoxGeometry(.6, .28, .34), wood);
crateBody.position.y = .14;
const handle = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .56, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: .6, roughness: .3 }));
handle.rotation.z = Math.PI / 2;
handle.position.y = .4;
const posts = [-.27, .27].map((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(.03, .14, .03), wood); p.position.set(x, .34, 0); return p; });
crate.add(crateBody, handle, ...posts);
crate.position.set(2.75, 0, .55);
crate.rotation.y = -.35;
crate.traverse((o) => { o.castShadow = o.receiveShadow = true; });
scene.add(crate);

// ---------- Plants: sober organic silhouettes, waiting for Blender ----------
const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f4a2a, roughness: .7, side: THREE.DoubleSide });
const potMat = new THREE.MeshStandardMaterial({ color: 0xb8a68c, roughness: .9 });
const plant = (x, z, height) => {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.16, .12, .3, 24), potMat);
    pot.position.y = .15;
    g.add(pot);
    for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + rand();
        const len = height * (.55 + rand() * .45);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(.006, .008, len, 5), leafMat);
        const tilt = .25 + rand() * .35;
        stem.position.set(Math.cos(a) * Math.sin(tilt) * len / 2, .3 + Math.cos(tilt) * len / 2, Math.sin(a) * Math.sin(tilt) * len / 2);
        stem.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 8), leafMat);
        leaf.scale.set(1, .1, .6);
        leaf.position.set(Math.cos(a) * Math.sin(tilt) * len, .3 + Math.cos(tilt) * len, Math.sin(a) * Math.sin(tilt) * len);
        leaf.rotation.set(Math.sin(a) * .8, a, -Math.cos(a) * .8);
        g.add(stem, leaf);
    }
    g.position.set(x, 0, z);
    g.traverse((o) => { o.castShadow = true; });
    scene.add(g);
};
plant(-1.45, .45, 1.3);
plant(3.3, .4, 1);

// ---------- Placeholders behind flags: a sober "coming" box, never a broken door ----------
const placeholderStops = PLACEHOLDERS.map((p, i) => {
    const x = 3.9 + i * 1;
    const label = paint(512, 640, (g, w, h) => {
        g.fillStyle = '#f4f5f5'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(27,29,32,.18)'; g.lineWidth = 4; g.strokeRect(24, 24, w - 48, h - 48);
        g.fillStyle = '#1b1d20'; g.font = '300 44px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillText(p.name, w / 2, h / 2);
        g.fillStyle = '#f58a2e'; g.font = '24px system-ui, sans-serif';
        g.fillText(t('galerie.soon', 'À venir').toUpperCase(), w / 2, h / 2 + 50);
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(.8, 1, .06), [frameMat, frameMat, frameMat, frameMat, new THREE.MeshStandardMaterial({ map: label, roughness: .9 }), frameMat]);
    box.position.set(x, 1.5, .03);
    scene.add(box);
    spot(x, 3.3, x, 1.5, 6);
    const stop = { kind: 'soon', name: p.name, pos: [x + .8, 1.4, 2.3], look: [x, 1.5, 0] };
    box.userData.stop = stop;
    return stop;
});

// ---------- The air: dust and fibres (dust shader from Hal's atelier theme, grown for the room) ----------
// Palpable but fine. Motes fall very slowly and drift; a few organic fibres, like hairs, faintly tinted, turn as they
// float. Depth of field is done in the shader (out of focus = larger, softer, fainter), since the bokeh pass cannot see
// points that write no depth. The mouse stirs what it brushes, a little, more when it moves fast, and it settles.
const air = { time: { value: 0 }, focus: { value: 2.5 }, rayO: { value: new THREE.Vector3() }, rayD: { value: new THREE.Vector3(0, 0, -1) }, stir: { value: 0 } };
const AIR_BOX = { x: [-3, 3.2], y: [.15, 3.6], z: [.08, 2.8] };
const airLayer = (count, fibre) => {
    const pos = new Float32Array(count * 3), seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
        pos.set([AIR_BOX.x[0] + rand() * (AIR_BOX.x[1] - AIR_BOX.x[0]), rand(), AIR_BOX.z[0] + rand() * (AIR_BOX.z[1] - AIR_BOX.z[0])], i * 3);
        // phase, size, angle, tint (0 warm grey, .5 pale rose, 1 cool blue)
        seed.set([rand() * 100, rand(), rand() * 6.283, rand()], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    const points = new THREE.Points(geo, new THREE.ShaderMaterial({
        uniforms: { uT: air.time, uFocus: air.focus, uRayO: air.rayO, uRayD: air.rayD, uStir: air.stir, uFibre: { value: fibre ? 1 : 0 } },
        transparent: true, depthWrite: false, blending: THREE.NormalBlending,
        vertexShader: /* glsl */`
            attribute vec4 aSeed; uniform float uT, uFocus, uStir, uFibre; uniform vec3 uRayO, uRayD;
            varying float vA, vBlur, vAng, vTint;
            void main() {
                float ph = aSeed.x;
                // a slow fall through the room's height, wrapped, with a lazy drift
                float h = ${(AIR_BOX.y[1] - AIR_BOX.y[0]).toFixed(2)};
                float fall = uT * (uFibre > .5 ? .006 : .011) * (.6 + aSeed.y);
                vec3 p = position;
                p.y = ${AIR_BOX.y[0].toFixed(2)} + mod(position.y * h - fall + ph, h);
                p += vec3(sin(uT * .11 + ph) * .16, sin(uT * .07 + ph * 1.7) * .05, cos(uT * .09 + ph * 1.3) * .14);
                // the mouse: pushed away from the pointer's ray, with a little swirl
                vec3 wp = (modelMatrix * vec4(p, 1.)).xyz;
                vec3 toP = wp - uRayO;
                vec3 off = toP - uRayD * dot(toP, uRayD);
                float d = length(off);
                float push = uStir * exp(-d * d / .05);
                vec3 dir = off / max(d, 1e-4);
                p += (dir * .22 + cross(uRayD, dir) * .14 + vec3(0., .05, 0.)) * push;
                vec4 mv = modelViewMatrix * vec4(p, 1.);
                gl_Position = projectionMatrix * mv;
                float dist = -mv.z;
                // circle of confusion
                vBlur = clamp(abs(dist - uFocus) / max(uFocus, .4) * 1.6, 0., 1.);
                float base = uFibre > .5 ? 26. + aSeed.y * 30. : 2.2 + aSeed.y * 3.6;
                gl_PointSize = base * (1. + vBlur * (uFibre > .5 ? .6 : 1.4)) * 2.2 / dist;
                float twinkle = .35 + .65 * pow(.5 + .5 * sin(uT * .6 + ph * 3.), 2.);
                vA = (uFibre > .5 ? .8 : twinkle * .8) * (1. - vBlur * .6) * smoothstep(.12, .5, dist);
                vAng = aSeed.z + uT * (.05 + aSeed.y * .08) * (fract(ph) > .5 ? 1. : -1.) + push * 2.;
                vTint = aSeed.w;
            }`,
        fragmentShader: /* glsl */`
            uniform float uFibre; varying float vA, vBlur, vAng, vTint;
            void main() {
                vec2 q = gl_PointCoord - .5;
                vec3 col = mix(mix(vec3(1., .97, .92), vec3(1., .9, .92), smoothstep(.3, .6, vTint)), vec3(.88, .93, 1.), smoothstep(.7, 1., vTint));
                float a;
                if (uFibre > .5) {
                    // (linear colour: the output pass tone-maps it, so values sit low to read on the white wall)
                // a thin curved hair across the sprite, its width growing with the blur
                    float c = cos(vAng), s = sin(vAng);
                    vec2 r = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
                    float curve = r.y - sin(r.x * 5. + vTint * 6.) * .06;
                    float w = .018 + vBlur * .03;
                    a = (1. - smoothstep(w, w + .012 + vBlur * .03, abs(curve))) * (1. - smoothstep(.3, .46, abs(r.x)));
                    col *= .08;
                } else {
                    float d = length(q);
                    a = 1. - smoothstep(.08 + vBlur * .2, .5, d);
                    // against a white wall, dust reads as a soft dark speck with a lighter core
                    col = mix(col * .1, col * .3, smoothstep(.25, 0., d));
                }
                gl_FragColor = vec4(col, vA * a);
            }`
    }));
    points.frustumCulled = false;
    scene.add(points);
    return points;
};
const dust = new THREE.Group();
dust.add(airLayer(900, false), airLayer(45, true));
scene.add(dust);

// ---------- Stops: the places on the wall ----------
const STOPS = [
    ...GALLERIES.flatMap((g) => [
        { kind: 'wall', gallery: g.index, pos: [g.x + 1.75, 1.2, 2.55], look: [g.x + .1, 1.95, 0] },
        ...framesOf(g.index).map((f) => f.stop)
    ]),
    { kind: 'boombox', pos: [2.6, 1.2, 1.9], look: [1.95, .82, .35] },
    { kind: 'toolbox', pos: [3.3, 1, 1.6], look: [2.75, .25, .55] },
    ...placeholderStops
];
frames.forEach((f) => f.group.traverse((o) => { o.userData.stop = f.stop; }));
boom.group.traverse((o) => { o.userData.stop = STOPS.find((s) => s.kind === 'boombox'); });
crate.traverse((o) => { o.userData.stop = STOPS.find((s) => s.kind === 'toolbox'); });
plinth.userData.stop = STOPS.find((s) => s.kind === 'boombox');

const nameOf = (stop) => ({
    wall: GALLERIES[stop.gallery]?.label,
    frame: `${GALLERIES[stop.gallery].label} · ${stop.format}`,
    boombox: t('galerie.place.boombox', 'Horlando Blast'),
    toolbox: t('galerie.place.toolbox', 'La boîte à outils'),
    soon: stop.name
})[stop.kind];

const numEl = document.querySelector('.galerie-num');
const nameEl = document.querySelector('.galerie-name');
const enterEl = document.querySelector('.galerie-enter');
const tools = document.querySelector('.galerie-tools');

// free camera: turn, zoom, move; kept in front of the wall and inside the room
camera.position.set(...STOPS[0].pos);
const controls = new OrbitControls(camera, canvas);
controls.target.set(...STOPS[0].look);
controls.enableDamping = true;
controls.dampingFactor = .08;
controls.minDistance = .35;
controls.maxDistance = 6;
controls.minPolarAngle = .35;
controls.maxPolarAngle = 1.72;
controls.minAzimuthAngle = -1.2;
controls.maxAzimuthAngle = 1.2;
controls.screenSpacePanning = true;
controls.zoomToCursor = true;
controls.update();
const BOUNDS = new THREE.Box3(new THREE.Vector3(-2.2 - ROOM * (GALLERIES.length - 1), .2, 0), new THREE.Vector3(3.5 + PLACEHOLDERS.length, 3.8, 1.2));

// a glide towards a place; any touch of the visitor cancels it
const glide = { from: [new THREE.Vector3(), new THREE.Vector3()], to: [new THREE.Vector3(), new THREE.Vector3()], t: 1 };
controls.addEventListener('start', () => { glide.t = 1; });
const roomsEl = document.querySelector('.galerie-collections');
const roomButtons = GALLERIES.map((g) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span class="galerie-room-num">${String(g.index + 1).padStart(2, '0')}</span> ${g.label}`;
    b.addEventListener('click', () => go(STOPS.findIndex((s) => s.kind === 'wall' && s.gallery === g.index)));
    roomsEl.append(b);
    return b;
});
let current = 0;
const go = (index) => {
    current = (index + STOPS.length) % STOPS.length;
    const stop = STOPS[current];
    glide.from[0].copy(camera.position);
    glide.from[1].copy(controls.target);
    glide.to[0].set(...stop.pos);
    glide.to[1].set(...stop.look);
    glide.t = reduceMotion ? .999 : 0;
    numEl.textContent = String(current + 1).padStart(2, '0');
    nameEl.textContent = nameOf(stop);
    enterEl.hidden = stop.kind !== 'boombox';
    // the room the visitor stands in, and its neighbours, get their pictures
    const room = stop.gallery ?? 0;
    [room - 1, room, room + 1].forEach(loadGallery);
    roomButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(stop.gallery === i)));
};

// ---------- Input ----------
const pointer = new THREE.Vector2();
let downAt = null;
const ray = new THREE.Raycaster();
const pick = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.userData.stop);
    return hit?.object.userData.stop;
};
let hovered = null;
canvas.addEventListener('pointerleave', () => { hovered = null; });
canvas.addEventListener('pointerdown', (event) => { downAt = [event.clientX, event.clientY]; });
let lastMove = null;
canvas.addEventListener('pointermove', (event) => {
    if (!reduceMotion) {
        const rect = canvas.getBoundingClientRect();
        const m = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        ray.setFromCamera(m, camera);
        air.rayO.value.copy(ray.ray.origin);
        air.rayD.value.copy(ray.ray.direction);
        const now = performance.now();
        if (lastMove) {
            const speed = Math.hypot(event.clientX - lastMove[0], event.clientY - lastMove[1]) / Math.max(16, now - lastMove[2]);
            air.stir.value = Math.min(1, air.stir.value + speed * .12);
        }
        lastMove = [event.clientX, event.clientY, now];
    }
    if (event.buttons !== 0) return;
    const stop = pick(event);
    canvas.classList.toggle('is-pointing', Boolean(stop));
    hovered = stop?.kind === 'frame' ? frames[stop.index] : null;
});
canvas.addEventListener('click', (event) => {
    // a drag that turned the view is not a click
    if (downAt && Math.hypot(event.clientX - downAt[0], event.clientY - downAt[1]) > 5) return;
    const stop = pick(event);
    if (!stop) return;
    const index = STOPS.indexOf(stop);
    if (index === current && stop.kind === 'boombox') { location.href = 'horla.html'; return; }
    // a frame showing its back is a door
    const turned = stop.kind === 'frame' && frames[stop.index];
    if (turned && turned.flip > .5 && turned.href) { location.href = turned.href; return; }
    if (stop.kind === 'toolbox') tools.showModal();
    go(index);
});
document.querySelectorAll('.galerie-step').forEach((b) => b.addEventListener('click', () => go(current + Number(b.dataset.step))));
addEventListener('keydown', (event) => {
    if (tools.open) return;
    if (event.key === 'ArrowRight') go(current + 1);
    if (event.key === 'ArrowLeft') go(current - 1);
    if (event.key === 'Escape') go(0);
    if (event.key === 'Enter' && STOPS[current].kind === 'toolbox') tools.showModal();
});


// ---------- Loop ----------
// ---------- Post: short, strong ambient occlusion, then a pronounced depth of field ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, 1, 1);
gtao.updateGtaoMaterial({ radius: .16, distanceExponent: 1.2, thickness: .35, distanceFallOff: .6, scale: 2, samples: 16 });
gtao.blendIntensity = 1.4;
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 4, normalPhi: 6, radius: 6, rings: 2, samples: 16 });
composer.addPass(gtao);
const bokeh = new BokehPass(scene, camera, { focus: 2.5, aperture: .0045, maxblur: .007 });
composer.addPass(bokeh);
composer.addPass(new OutputPass());

const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // narrow screens step back so the wall still fits
    camera.fov = w / h < 1 ? 62 : 42;
    camera.updateProjectionMatrix();
};
addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
const ease = (k) => 1 - Math.pow(1 - k, 3);
renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), .05);
    if (glide.t < 1) {
        glide.t = Math.min(1, glide.t + dt / 1.1);
        const k = ease(glide.t);
        camera.position.lerpVectors(glide.from[0], glide.to[0], k);
        controls.target.lerpVectors(glide.from[1], glide.to[1], k);
    }
    BOUNDS.clampPoint(controls.target, controls.target);
    // the window light and the dust walk with the visitor from room to room
    const along = Math.round(controls.target.x / ROOM) * ROOM;
    sun.position.x += (along - 4.5 - sun.position.x) * Math.min(1, dt * 2);
    sun.target.position.x = sun.position.x + 4.4;
    sky.position.x = sun.position.x + 6; sky.target.position.x = sun.position.x + 4.5;
    dust.position.x = sun.position.x + 4.5;
    controls.update();
    if (STOPS[current].kind === 'boombox') boom.reels.forEach((reel) => { reel.rotation.z -= dt * 3; });
    if (!reduceMotion) air.time.value += dt;
    air.focus.value = camera.position.distanceTo(controls.target);
    air.stir.value *= Math.exp(-dt * 1.6);
    // the hovered frame comes off the wall and turns over; the others settle back
    for (const f of frames) {
        const goal = f === hovered ? 1 : 0;
        f.flip = reduceMotion ? goal : f.flip + (goal - f.flip) * Math.min(1, dt * 6);
        const k = f.flip * f.flip * (3 - 2 * f.flip);
        const angle = Math.PI * k * f.dir;
        f.pivot.rotation.set(f.axis === 'x' ? angle : 0, f.axis === 'y' ? angle : 0, 0);
        // lifted off the wall so it turns without cutting through it
        const half = (f.axis === 'x' ? f.size[1] : f.size[0]) / 2;
        f.pivot.position.z = Math.sin(Math.PI * k) * (half + .03) + k * .045;
    }
    // focus on what the visitor looks at
    bokeh.uniforms.focus.value = camera.position.distanceTo(controls.target);
    composer.render(dt);
});

go(0);
