// Marine Drive (d'après Low Sun) : boucle de jeu, rendu, commandes.
import { Program, makeTexture, makeTarget, freeTarget, perspective, viewFromBasis, mul4, v3 } from './glx.js';
import { STRIP_VS, ROAD_FS, RIGHT_FS, LEFT_FS, OCEAN_VS, OCEAN_FS, SKY_VS, SKY_FS } from './sh_world.js';
import { BOX_VS, BOX_FS, PALM_VS, PALM_FS, PEOPLE_VS, PEOPLE_FS, CARD_VS, CARD_FS, BIRD_VS, BIRD_FS } from './sh_objects.js';
import { CAR_VS, CAR_FS, MONU_FS } from './sh_car.js';
import { FS_VS, DOWN_FS, UP_FS, COMPOSITE_FS, FINAL_FS } from './sh_post.js';
import { World, CAR_PAINTS, mulberry32, JCT, genre, gateS } from './world.js';
// MUMBAI : les kaali-peeli, taxis noirs à toit jaune, sont une bonne part de la circulation de Marine Drive
const G = (c) => c.g || genre(c);      // MUMBAI : genre du véhicule (world.genre)
const AUTO = (c) => G(c) === 'auto';
const TAXI = (c) => G(c) === 'taxi';
// voitures indiennes : forme tracée au rayon, longueur relative, teintes courantes sur les routes de Mumbai
const INDE = {
  nano:       { shape: [2, 0.12], len: 0.66, paints: [[0.75, 0.55, 0.03], [0.45, 0.02, 0.02], [0.70, 0.70, 0.68], [0.16, 0.34, 0.62]] },      // Tata Nano : 3,1 m, haute et courte
  maruti:     { shape: [2, 0.0], len: 0.76, paints: [[0.72, 0.72, 0.70], [0.42, 0.03, 0.02], [0.42, 0.43, 0.45]] },                       // Maruti 800
  ambassador: { shape: [1, 0.045], len: 0.92, paints: [[0.74, 0.73, 0.68], [0.70, 0.66, 0.55], [0.02, 0.02, 0.025]] },                   // Hindustan Ambassador
};
// char à bœufs : deux zébus blancs sous le joug, un char de bois chargé de foin, le charretier en kurta et turban rouge
const BOIS = [0.30, 0.19, 0.10], ZEBU = [0.78, 0.76, 0.70], CORNE = [0.80, 0.30, 0.05];
const BAIL_BOX = [];
for (const o of [0.42, -0.42]) BAIL_BOX.push(
  [1.95, o, 0.62, 1.5, 0.62, 0.48, 6, ZEBU], [2.35, o, 1.22, 0.34, 0.24, 0.34, 6, ZEBU], [2.85, o, 0.95, 0.44, 0.30, 0.26, 6, ZEBU],
  [3.06, o, 0.95, 0.10, 0.18, 0.22, 6, [0.30, 0.22, 0.18]], [2.78, o, 1.25, 0.06, 0.30, 0.32, 6, CORNE], [2.55, o, 1.10, 0.36, 0.07, 0.40, 6, [0.95, 0.42, 0.02]],
  [2.45, o, 0, 0.14, 0.64, 0.40, 6, ZEBU], [1.40, o, 0, 0.14, 0.64, 0.40, 6, ZEBU], [1.18, o, 0.55, 0.05, 0.62, 0.05, 6, ZEBU]);
BAIL_BOX.push([2.55, 0, 1.14, 0.12, 0.10, 1.55, 6, BOIS], [1.20, 0, 0.86, 2.6, 0.10, 0.12, 6, BOIS], [-0.65, 0, 0.86, 2.3, 0.12, 1.6, 6, BOIS],
  [-0.65, 0.78, 0.98, 2.3, 0.34, 0.06, 6, BOIS], [-0.65, -0.78, 0.98, 2.3, 0.34, 0.06, 6, BOIS], [-0.75, 0, 0.98, 1.9, 0.78, 1.4, 7, [0.62, 0.50, 0.22]],
  [-0.55, 0.90, 0.02, 1.25, 1.25, 0.10, 6, BOIS], [-0.55, -0.90, 0.02, 1.25, 1.25, 0.10, 6, BOIS], [-0.55, 0.96, 0.58, 0.22, 0.22, 0.06, 6, [0.5, 0.5, 0.5]], [-0.55, -0.96, 0.58, 0.22, 0.22, 0.06, 6, [0.5, 0.5, 0.5]],
  [0.55, 0, 0.98, 0.34, 0.62, 0.36, 6, [0.86, 0.84, 0.78]], [0.55, 0, 1.60, 0.22, 0.24, 0.22, 6, [0.22, 0.12, 0.07]], [0.55, 0, 1.82, 0.27, 0.13, 0.27, 6, [0.62, 0.05, 0.03]]);
// L'auto-rickshaw de Mumbai, en boîtes : caisse verte, capote jaune, trois roues, le chauffeur en kaki. [ds avant, dd latéral, y, long, haut, large, style, couleur]
const AUTO_VERT = [0.012, 0.012, 0.014],      /* Mumbai : caisse noire */ AUTO_JAUNE = [0.80, 0.55, 0.02], NOIR = [0.012, 0.012, 0.012];
const AUTO_BOX = [
  [0, 0, 0.16, 2.5, 0.12, 1.1, 6, NOIR],
  [-0.35, 0, 0.26, 1.7, 0.58, 1.34, 6, AUTO_VERT],
  [0.95, 0, 0.26, 0.7, 0.62, 0.78, 6, AUTO_VERT],
  [1.22, 0, 0.30, 0.22, 0.95, 0.5, 6, AUTO_JAUNE],
  [1.15, 0, 0.0, 0.5, 0.48, 0.16, 6, NOIR],
  [-0.8, 0.62, 0.0, 0.5, 0.48, 0.2, 6, NOIR], [-0.8, -0.62, 0.0, 0.5, 0.48, 0.2, 6, NOIR],
  [0.62, 0, 0.88, 0.07, 0.62, 1.18, 11, [0.3, 0.32, 0.33]],
  [-0.30, 0, 1.52, 2.05, 0.14, 1.42, 6, AUTO_JAUNE],
  [-0.75, 0.68, 0.84, 1.15, 0.68, 0.04, 6, AUTO_JAUNE], [-0.75, -0.68, 0.84, 1.15, 0.68, 0.04, 6, AUTO_JAUNE],
  [-1.32, 0, 0.84, 0.05, 0.68, 1.38, 6, AUTO_JAUNE],
  [0.62, 0.6, 0.84, 0.06, 0.68, 0.06, 6, NOIR], [0.62, -0.6, 0.84, 0.06, 0.68, 0.06, 6, NOIR],
  [0.20, 0, 0.62, 0.36, 0.62, 0.38, 6, [0.42, 0.36, 0.20]],
  [0.20, 0, 1.24, 0.22, 0.24, 0.22, 6, [0.22, 0.13, 0.08]],
  [-0.65, 0, 0.62, 0.5, 0.35, 1.15, 6, [0.08, 0.07, 0.06]],
  [1.34, 0, 0.98, 0.06, 0.16, 0.16, 5, [1.0, 0.92, 0.7]],
  [-1.36, 0.45, 0.5, 0.04, 0.10, 0.14, 5, [0.9, 0.06, 0.03]], [-1.36, -0.45, 0.5, 0.04, 0.10, 0.14, 5, [0.9, 0.06, 0.03]],
];
const TAXI_JAUNE = [0.80, 0.52, 0.02];
// MUMBAI : Premier Padmini (3,93 m, empattement 2,34 m) : la berline tracée au rayon, raccourcie, à l'habitacle un peu plus haut
const PADMINI = [1, 0.04, 0], PADMINI_LEN = 0.83, PADMINI_NOIR = [0.008, 0.008, 0.010];
import { boxMesh, cubeMesh, palmMesh } from './meshes.js';
import { Sound } from './audio.js';
// >>> MAILLAGE
import { CarMesh } from './carmesh.js';
// <<< MAILLAGE
// >>> POINTS
import { Score } from './score.js';
// <<< POINTS
// >>> PIETONS
import { Pietons3d, PORTEE, NOMS } from './pietons3d.js';
// <<< PIETONS
// >>> CRASH mode crash
import { Crash } from './crash.js';
// <<< CRASH
// >>> CASSE rouler partout, tout casser
import { Casse } from './casse.js';
// <<< CASSE
// >>> DECEMBER
import { DecemberPatch } from './december.js';
// <<< DECEMBER

const Q = new URLSearchParams(location.search);
const num = (k, d) => (Q.has(k) && !Number.isNaN(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d);
const CAP = Q.has('cap');
const canvas = document.getElementById('c');
const hint = document.getElementById('hint');
const errBox = document.getElementById('err');
const fail = (msg) => { errBox.textContent = msg; errBox.style.display = 'block'; console.error(msg); };

const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: CAP });
if (!gl) { fail('WebGL2 indisponible sur cet appareil.'); throw new Error('no webgl2'); }
const isTouch = matchMedia('(pointer: coarse)').matches;
const dbgExt = gl.getExtension('WEBGL_debug_renderer_info');
const dbgRen = dbgExt ? String(gl.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL) || '') : '';
const softGpu = !isTouch && /(swiftshader|llvmpipe|software|microsoft basic)/i.test(dbgRen);
const lowGpu = !isTouch && (softGpu || /(intel|uhd|iris|hd graphics|vega\s?\d|radeon\(tm\) graphics)/i.test(dbgRen));
const pcLow = !isTouch && lowGpu;

let LDR = Q.has('ldr') || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
const hdrFmt = () => (LDR
  ? { internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE }
  : { internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT });
if (!LDR) { const t = makeTarget(gl, 4, 4, hdrFmt(), true); if (!t.ok) LDR = true; freeTarget(gl, t); }
const ldrFmt = { internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE };

// --- monde et textures de données ---
const world = new World();
world.p.s = num('s0', 40);
world.p.d = num('d0', 1.95);
world.cruise = num('cruise', 21);
world.p.v = world.cruise;
const sound = new Sound();
// >>> CRASH
const crash = new Crash({ gl, world, sound, Q });
// >>> POINTS
const score = new Score({ crash, hud: Q.get('hud') !== '0' });
// <<< POINTS
// >>> SONS le son connaît la circulation (souffle des voitures croisées) ; l'IA de bord commente, avec sous-titres
sound.world = world;
sound.voixOn = Q.get('voix') !== '0';
let remisesVues = 0;
const subBox = document.getElementById('sub');
let subTimer = 0;
sound.onSub = (texte, duree) => {
  if (!subBox || Q.get('hud') === '0') return;
  subBox.innerHTML = '<b>Ajzz</b>'; subBox.appendChild(document.createTextNode(texte));
  subBox.classList.add('on'); clearTimeout(subTimer); subTimer = setTimeout(() => subBox.classList.remove('on'), duree * 1000);
};
score.onEvent = (e) => { if (e) sound.say(e, e !== 'choc_leger'); };
// >>> POINTS fin de partie : on repart de zéro ailleurs sur la carte (le fondu au noir cache le saut) ; classement avec L ou en touchant le score
score.onFin = () => {
  const k = 1 + Math.floor(Math.random() * 14), ou = [-640, -330, 130, 470][Math.floor(Math.random() * 4)];
  world.p.s = k * JCT + ou; world.p.d = Math.random() < 0.5 ? 1.95 : 5.45;
  if (crash.pb) { crash.pb.s = world.p.s; crash.pb.d = world.p.d; }
  cam.d = world.p.d;
};
{
  const sb = document.getElementById('score'), tb = document.getElementById('top');
  if (sb) sb.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); score.classement(); });
  if (tb) tb.addEventListener('pointerdown', (e) => { if (e.target.closest('ol, .n')) { e.stopPropagation(); return; } e.preventDefault(); e.stopPropagation(); score.classement(false); });
  addEventListener('keydown', (e) => { if ((e.key === 'l' || e.key === 'L') && !e.repeat) score.classement(); });
}
// <<< POINTS
// radio de bord : titre affiché quelques secondes, bouton ou touche R pour changer de morceau
sound.radioOn = Q.get('radio') !== '0';
const radioBox = document.getElementById('radio'), radioBtn = document.getElementById('radiobtn');
let radioTimer = 0;
sound.onRadio = (titre, station) => {
  if (!radioBox || Q.get('hud') === '0') return;
  radioBox.innerHTML = '<span></span><b></b>'; radioBox.firstChild.textContent = station; radioBox.lastChild.textContent = titre;
  radioBox.classList.add('on'); clearTimeout(radioTimer); radioTimer = setTimeout(() => radioBox.classList.remove('on'), 5000);
};
if (radioBtn) {
  if (!sound.radioOn || Q.get('hud') === '0') radioBtn.style.display = 'none';
  radioBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); sound.start(); sound.radioSuivant(); });
}
// <<< SONS
// <<< CRASH
{
  const nd = new Uint8Array(256 * 256 * 4), r = mulberry32(12345);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.floor(r() * 256);
  var noiseTex = makeTexture(gl, 256, 256, { internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, wrap: gl.REPEAT, data: nd, mips: true });
  var palmTex = makeTexture(gl, 1024, 2, { internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, filter: gl.NEAREST, data: world.palmTable });
}
// >>> CASSE
const casse = new Casse({ gl, world, crash, score, sound, palmTex });
world.son = sound;      // MUMBAI : le choc du terre-plein
// <<< CASSE

// --- programmes ---
const P = {};
try {
  P.road = new Program(gl, STRIP_VS, ROAD_FS, 'route');
  P.right = new Program(gl, STRIP_VS, RIGHT_FS, 'plage');
  P.left = new Program(gl, STRIP_VS, LEFT_FS, 'ville');
  P.ocean = new Program(gl, OCEAN_VS, OCEAN_FS, 'mer');
  P.sky = new Program(gl, SKY_VS, SKY_FS, 'ciel');
  P.box = new Program(gl, BOX_VS, BOX_FS, 'boites');
  P.palm = new Program(gl, PALM_VS, PALM_FS, 'palmiers');
  P.people = new Program(gl, PEOPLE_VS, PEOPLE_FS, 'passants');
  P.card = new Program(gl, CARD_VS, CARD_FS, 'ombres');
  P.bird = new Program(gl, BIRD_VS, BIRD_FS, 'mouettes');
  P.car = new Program(gl, CAR_VS, CAR_FS, 'voiture');
  P.mono = new Program(gl, CAR_VS, MONU_FS, 'monument');      // MUMBAI
  P.down = new Program(gl, FS_VS, DOWN_FS, 'halo-reduction');
  P.up = new Program(gl, FS_VS, UP_FS, 'halo-agrandissement');
  P.comp = new Program(gl, FS_VS, COMPOSITE_FS, 'composition');
  P.final = new Program(gl, FS_VS, FINAL_FS, 'final');
} catch (e) { fail(String(e.message || e)); throw e; }

// --- géométrie ---
const F = Float32Array.BYTES_PER_ELEMENT;
const mkVao = (fn) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); fn(); gl.bindVertexArray(null); return v; };
const attr = (loc, size, stride, off, div = 0) => {
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off);
  gl.vertexAttribDivisor(loc, div);
};
const staticBuf = (target, data) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
const dynBuf = (bytes) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); return b; };

const strips = {};
for (const [name, arr, k] of [['road', world.roadV, 2], ['right', world.rightV, world.rightK], ['left', world.leftV, world.leftK]]) {
  const idx = World.stripIndices(world.ROWS, k);
  let vb;
  const va = mkVao(() => {
    vb = dynBuf(arr.byteLength);
    attr(0, 3, 6 * F, 0); attr(1, 3, 6 * F, 3 * F);
    staticBuf(gl.ELEMENT_ARRAY_BUFFER, idx);
  });
  strips[name] = { va, vb, arr, n: idx.length };
}
const inst = {};
{
  const m = boxMesh();
  let ib;
  const va = mkVao(() => {
    staticBuf(gl.ARRAY_BUFFER, m.v);
    attr(0, 3, 6 * F, 0); attr(1, 3, 6 * F, 3 * F);
    ib = dynBuf(world.boxes.byteLength);
    for (let i = 0; i < 4; i++) attr(2 + i, 4, 16 * F, i * 4 * F, 1);
    staticBuf(gl.ELEMENT_ARRAY_BUFFER, m.idx);
  });
  inst.box = { va, ib, n: m.idx.length };
  let ib2;
  const va2 = mkVao(() => {
    staticBuf(gl.ARRAY_BUFFER, m.v);
    attr(0, 3, 6 * F, 0); attr(1, 3, 6 * F, 3 * F);
    ib2 = dynBuf(900 * 16 * F);
    for (let i = 0; i < 4; i++) attr(2 + i, 4, 16 * F, i * 4 * F, 1);
    staticBuf(gl.ELEMENT_ARRAY_BUFFER, m.idx);
  });
  inst.carbox = { va: va2, ib: ib2, n: m.idx.length };
  let ib3;
  const va3 = mkVao(() => {
    staticBuf(gl.ARRAY_BUFFER, m.v);
    attr(0, 3, 6 * F, 0); attr(1, 3, 6 * F, 3 * F);
    ib3 = dynBuf(900 * 16 * F);
    for (let i = 0; i < 4; i++) attr(2 + i, 4, 16 * F, i * 4 * F, 1);
    staticBuf(gl.ELEMENT_ARRAY_BUFFER, m.idx);
  });
  inst.carboxAll = { va: va3, ib: ib3, n: m.idx.length };
}
{
  const m = palmMesh();
  let ib;
  const va = mkVao(() => {
    staticBuf(gl.ARRAY_BUFFER, m.v);
    attr(0, 3, 9 * F, 0); attr(1, 3, 9 * F, 3 * F); attr(2, 2, 9 * F, 6 * F); attr(3, 1, 9 * F, 8 * F);
    ib = dynBuf(world.palms.byteLength);
    attr(4, 4, 8 * F, 0, 1); attr(5, 4, 8 * F, 4 * F, 1);
    staticBuf(gl.ELEMENT_ARRAY_BUFFER, m.idx);
  });
  inst.palm = { va, ib, n: m.idx.length };
}
{
  let ib;
  const va = mkVao(() => {
    staticBuf(gl.ARRAY_BUFFER, new Float32Array([-1, 0, 1, 0, 1, 1, -1, 1]));
    attr(0, 2, 2 * F, 0);
    ib = dynBuf(world.people.byteLength);
    attr(1, 4, 8 * F, 0, 1); attr(2, 4, 8 * F, 4 * F, 1);
  });
  inst.people = { va, ib };
}
{
  let ib;
  const va = mkVao(() => {
    staticBuf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]));
    attr(0, 2, 2 * F, 0);
    ib = dynBuf(world.cards.byteLength);
    attr(1, 4, 8 * F, 0, 1); attr(2, 4, 8 * F, 4 * F, 1);
  });
  inst.card = { va, ib };
}
const carMesh = cubeMesh();
const carVao = mkVao(() => { staticBuf(gl.ARRAY_BUFFER, carMesh.v); attr(0, 3, 3 * F, 0); staticBuf(gl.ELEMENT_ARRAY_BUFFER, carMesh.idx); });
const birdVao = mkVao(() => { staticBuf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1])); attr(0, 2, 2 * F, 0); });
const oceanVao = mkVao(() => { staticBuf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1])); attr(0, 2, 2 * F, 0); });
const emptyVao = gl.createVertexArray();

// On redéclare chaque tampon au lieu de l'écraser : le GPU n'a pas à attendre l'image en cours.
const put = (buf, arr, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, n === undefined ? arr : arr.subarray(0, Math.max(n, 8)), gl.DYNAMIC_DRAW); };
function uploadWorld(quoi = 'tout') {
  if (quoi === 'tout') {
    for (const k of ['road', 'right', 'left']) put(strips[k].vb, strips[k].arr);
    put(inst.box.ib, world.boxes, world.nBoxes * 16);
    put(inst.palm.ib, world.palms, world.nPalms * 8);
  }
  put(inst.people.ib, world.people, world.nPeople * 8);
  put(inst.card.ib, world.cards, world.nCards * 8);
}

// --- cibles de rendu et résolution ---
const GFX_MODES = [
  { id: 'high', nom: 'High', icone: 'hd', scale: 1.0, bloom: 5, env: 1, nsdf: 16, animals: 1 },
  { id: 'medium', nom: 'Medium', icone: 'tune', scale: 0.88, bloom: 2, env: 0, nsdf: 8, animals: 1 },
  { id: 'low', nom: 'Low', icone: 'speed', scale: 0.76, bloom: 0, env: 0, nsdf: 4, animals: 0 },
  { id: 'verylow', nom: 'Very Low', icone: 'bolt', scale: 0.64, bloom: 0, env: 0, nsdf: 2, animals: 0 },
];
let gfxManual = false;
let gfxIdx = (() => {
  try {
    const saved = localStorage.getItem('md_gfx');
    if (saved) { const idx = GFX_MODES.findIndex(m => m.id === saved); if (idx >= 0) { gfxManual = true; return idx; } }
  } catch (_) {}
  return isTouch ? 1 : (softGpu ? 2 : lowGpu ? 1 : 0);
})();
const SCALES = [1, 0.85, 0.72, 0.6, 0.5];
const fixedScale = num('scale', 0);
let scaleIdx = isTouch ? 1 : gfxIdx;      // MUMBAI : pleine résolution d'emblée sur ordinateur
const T = { scene: null, ldr: null, down: [], up: [] };
let tirSuite = 0;      // DÉTAIL : compteur des tirages par voiture
const NB = 5;
window.__gfx = {
  modes: GFX_MODES,
  get: () => gfxIdx,
  set: (i) => {
    gfxIdx = ((i % GFX_MODES.length) + GFX_MODES.length) % GFX_MODES.length;
    gfxManual = true;
    try { localStorage.setItem('md_gfx', GFX_MODES[gfxIdx].id); } catch (_) {}
    scaleIdx = Math.min(SCALES.length - 1, gfxIdx);
    if (T.scene) allocTargets();
    dispatchEvent(new CustomEvent('gfxchange', { detail: { i: gfxIdx, nom: GFX_MODES[gfxIdx].nom, id: GFX_MODES[gfxIdx].id } }));
  },
};
function allocTargets() {
  freeTarget(gl, T.scene); freeTarget(gl, T.ldr);
  T.down.forEach(t => freeTarget(gl, t)); T.up.forEach(t => freeTarget(gl, t));
  const sc = fixedScale > 0 ? fixedScale : (gfxManual || !isTouch ? GFX_MODES[gfxIdx].scale : SCALES[scaleIdx]);
  const w = Math.max(64, Math.round(canvas.width * sc / 2) * 2), h = Math.max(64, Math.round(canvas.height * sc / 2) * 2);
  T.scene = makeTarget(gl, w, h, hdrFmt(), 'tex');      // PROFONDEUR : la profondeur est lue par le flou de mise au point
  T.ldr = makeTarget(gl, w, h, ldrFmt);
  T.down = []; T.up = [];
  let bw = w, bh = h;
  for (let i = 0; i < NB; i++) {
    bw = Math.max(4, bw >> 1); bh = Math.max(4, bh >> 1);
    T.down.push(makeTarget(gl, bw, bh, hdrFmt()));
    T.up.push(makeTarget(gl, bw, bh, hdrFmt()));
  }
}
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, num('dpr', 2));
  let w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  const m = Math.max(w, h), cap = 1920;
  if (m > cap) { w = Math.round(w * cap / m); h = Math.round(h * cap / m); }
  w = Math.max(2, w); h = Math.max(2, h);
  if (canvas.width !== w || canvas.height !== h || !T.scene) { canvas.width = w; canvas.height = h; allocTargets(); }
}

// --- commandes ---
const input = { steer: 0, gas: 0, brake: 0 };
const keys = new Set();
const pointers = new Map();
const tilt = { on: false, raw: 0, asked: false, off: Q.get('tilt') === '0' };
let userActive = false, hintTimer = 0;
function onOrient(e) {
  if (e.beta == null || e.gamma == null) return;
  const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
  const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b);
  const ang = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0);
  const sx = ang === 90 ? -uy : (ang === 270 || ang === -90) ? uy : ang === 180 ? -ux : ux;
  tilt.raw = -sx;
  tilt.on = true;
}
function askTilt() {
  if (tilt.asked || tilt.off || typeof DeviceOrientationEvent === 'undefined') return;
  tilt.asked = true;
  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    DeviceOrientationEvent.requestPermission().then(r => { if (r === 'granted') addEventListener('deviceorientation', onOrient); }).catch(() => { tilt.asked = false; });
  } else addEventListener('deviceorientation', onOrient);
}
function gesture() {
  sound.start();
  askTilt();
  if (!userActive) { userActive = true; hintTimer = 3.5; }
}
canvas.addEventListener('pointerdown', e => {
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  pointers.set(e.pointerId, { x0: e.clientX, x: e.clientX });
  gesture(); e.preventDefault();
});
canvas.addEventListener('pointermove', e => { const p = pointers.get(e.pointerId); if (p) p.x = e.clientX; });
const pUp = e => { pointers.delete(e.pointerId); };
canvas.addEventListener('pointerup', e => { pUp(e); askTilt(); });
canvas.addEventListener('pointercancel', pUp);
canvas.addEventListener('touchend', () => askTilt(), { passive: true });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  if (e.key === 'm' || e.key === 'M') sound.setMuted(!sound.muted);
  if (e.key === 'r' || e.key === 'R') sound.radioSuivant();
  if ((e.key === 'v' || e.key === 'V') && !e.repeat) { camMode = (camMode + 1) % CAM_MODES.length; showCam(); }      // MUMBAI : vues de caméra (C reste le mode crash)
  gesture();
});
addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => { keys.clear(); pointers.clear(); });

const BOT = Q.has('bot');
const bot = { lane: 1.95, t: 1, speed: num('speed', 0) };
function readInput(dt) {
  const p = world.p;
  if (window.__tilt !== undefined) { tilt.on = true; tilt.raw = window.__tilt; userActive = true; }
  if (window.__input) { input.steer = window.__input.steer || 0; input.gas = window.__input.gas || 0; input.brake = window.__input.brake || 0; return; }
  if (BOT || !userActive || CAM_MODES[camMode].free) {
    bot.t -= dt;
    // le pilote automatique double les voitures plus lentes quand l'autre file est libre
    const devant = (lane) => { let g = 1e9; for (const c of world.traffic) if (c.dir > 0 && Math.abs(c.d - lane) < 1 && c.s > p.s - 7) g = Math.min(g, c.s - p.s); return g; };
    const autre = bot.lane < 3 ? 5.45 : 1.95;
    if (bot.t < 0 && devant(bot.lane) < 24 + p.v * 1.2 && devant(autre) > devant(bot.lane) + 28) { bot.lane = autre; bot.t = 2.5; }
    input.steer = Math.max(-1, Math.min(1, (bot.lane - p.d) * 0.22 - p.yaw * 3.2));
    input.gas = bot.speed > 0 && p.v < bot.speed ? 1 : (CAM_MODES[camMode].free && p.v < 15 ? 1 : 0);      // MUMBAI : en exploration, une balade tranquille
    input.brake = 0;
    return;
  }
  let st = 0;
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('q')) st -= 1;
  if (keys.has('ArrowRight') || keys.has('d')) st += 1;
  if (tilt.on) {
    let t = tilt.raw / 0.36;
    t = Math.sign(t) * Math.max(0, Math.abs(t) - 0.06) / 0.94;
    st += Math.max(-1, Math.min(1, t));
  } else if (pointers.size) {
    const first = pointers.values().next().value;
    st += Math.max(-1, Math.min(1, (first.x - first.x0) / Math.max(60, canvas.clientWidth * 0.13)));
  }
  input.steer = Math.max(-1, Math.min(1, st));
  const kb = keys.has('ArrowDown') || keys.has('s') || keys.has(' ');
  const kg = keys.has('ArrowUp') || keys.has('w') || keys.has('z');
  input.brake = (kb || pointers.size >= 2) ? 1 : 0;
  input.gas = (!input.brake && (kg || pointers.size === 1)) ? 1 : 0;
}

// --- caméra ---
const proj = new Float32Array(16), view = new Float32Array(16), vp = new Float32Array(16);
// MUMBAI : vues de caméra, touche C. back : recul (négatif = devant le centre de la voiture), h : hauteur, pitch : plongée
const CAM_MODES = [
  { nom: 'Chase', back: 6.35, h: 2.32, pitch: 0.136 },
  { nom: 'Far chase', back: 10.5, h: 3.6, pitch: 0.17 },
  { nom: 'Low chase', back: 4.6, h: 1.35, pitch: 0.06 },
  { nom: 'Bonnet', back: -0.75, h: 1.32, pitch: 0.035 },
  { nom: 'Bumper', back: -2.15, h: 0.62, pitch: 0.0 },
  { nom: 'Cinematic', orbit: true },
  { nom: 'Drone', back: 18, h: 14, pitch: 0.62 },
  { nom: 'Explore', free: true },      // la voiture roule seule ; on tourne autour à 360°, du ras du sol à la vue aérienne
];
// vue libre : angle autour de la voiture (relatif à la route), plongée, distance ; glisser pour tourner, molette ou pincer pour zoomer
const freeCam = { yaw: -0.7, pitch: 0.32, dist: 14, ty: -0.7, tp: 0.32, td: 14 };      // au départ : derrière la voiture, côté mer
{
  const P = new Map();
  let pinch0 = 0, dist0 = 14;
  const libre = () => CAM_MODES[camMode].free;
  canvas.addEventListener('pointerdown', (e) => { if (!libre()) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) { const [a, b] = [...P.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = freeCam.td; } }, true);
  addEventListener('pointermove', (e) => {
    if (!libre() || !P.has(e.pointerId)) return;
    const q = P.get(e.pointerId), dx = e.clientX - q.x, dy = e.clientY - q.y;
    q.x = e.clientX; q.y = e.clientY;
    if (P.size >= 2) { const [a, b] = [...P.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) freeCam.td = Math.min(600, Math.max(3, dist0 * pinch0 / Math.max(d, 1))); return; }
    freeCam.ty -= dx * 0.0065; freeCam.tp = Math.min(1.52, Math.max(0.02, freeCam.tp + dy * 0.0045));
  });
  const fin = (e) => { P.delete(e.pointerId); if (P.size < 2) pinch0 = 0; };
  addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  canvas.addEventListener('wheel', (e) => { if (!libre()) return; e.preventDefault(); freeCam.td = Math.min(600, Math.max(3, freeCam.td * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (!libre()) return;
    if (e.key === 'q' || e.key === 'Q') freeCam.ty += 0.25; if (e.key === 'e' || e.key === 'E') freeCam.ty -= 0.25;
    if (e.key === '+' || e.key === '=') freeCam.td = Math.max(3, freeCam.td / 1.25); if (e.key === '-' || e.key === '_') freeCam.td = Math.min(600, freeCam.td * 1.25);
  });
}
let camMode = 0;
function showCam() {
  // l'interface (src/ui.js) affiche la vue choisie : bouton de la barre d'outils, menu et bulle
  dispatchEvent(new CustomEvent('camchange', { detail: { i: camMode, nom: CAM_MODES[camMode].nom } }));
}
window.__cam = { modes: CAM_MODES, get: () => camMode, set: (i) => { camMode = ((i % CAM_MODES.length) + CAM_MODES.length) % CAM_MODES.length; showCam(); } };
const cam = { heading: 0, d: world.p.d, pos: [0, 2.3, -7], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1], tanX: 1, tanY: 1, shake: 0 };
const tA = {};
const ORBIT = Q.has('orbit') ? num('orbit', 0) * Math.PI / 180 : null;
function updateCamera(dt) {
  const p = world.p, a = world.road.at(p.s, tA);
  const ox = world.origin.x, oz = world.origin.z;
  cam.heading += ((a.th + p.yaw * 0.30) - cam.heading) * (1 - Math.exp(-dt * 3.5));
  /* >>> CASSE hors chaussée, la caméra tourne avec la voiture */ cam.heading += casse.capCamera() * (1 - Math.exp(-dt * 3.5)); /* <<< CASSE */
  cam.d += (p.d - cam.d) * (1 - Math.exp(-dt * 6.5));
  const k = p.v / 72;
  cam.kick = (cam.kick || 0) + (Math.max(0, p.acc) / 17 - (cam.kick || 0)) * (1 - Math.exp(-dt * 3));
  const CM = CAM_MODES[camMode], inside = CM.back !== undefined && CM.back < 0;
  const back = CM.orbit ? 6.35 : (camMode === 0 ? num('camb', 6.35) : CM.back) + (inside ? 0 : k * 1.1 + cam.kick * 0.55), height = CM.orbit ? 2.32 : camMode === 0 ? num('camh', 2.32) : CM.h, pitch = CM.orbit ? 0.136 : camMode === 0 ? num('camp', 0.136) : CM.pitch;
  if (inside) cam.heading = a.th + p.yaw;      // vue embarquée : la caméra suit la voiture sans retard
  const fx = Math.sin(cam.heading), fz = Math.cos(cam.heading);
  const bx = a.x + Math.cos(a.th) * cam.d - ox, bz = a.z - Math.sin(a.th) * cam.d - oz;
  let pos = [bx - fx * back, height, bz - fz * back];
  let f = [fx * Math.cos(pitch), -Math.sin(pitch), fz * Math.cos(pitch)];
  if (CM.free) {
    const e = 1 - Math.exp(-dt * 6);
    freeCam.yaw += (freeCam.ty - freeCam.yaw) * e; freeCam.pitch += (freeCam.tp - freeCam.pitch) * e; freeCam.dist += (freeCam.td - freeCam.dist) * e;
    const h = a.th + p.yaw * 0.5 + freeCam.yaw, cp = Math.cos(freeCam.pitch), R = freeCam.dist;
    const cx = a.x + Math.cos(a.th) * p.d - ox, cz = a.z - Math.sin(a.th) * p.d - oz, ty = 1.0;
    pos = [cx - Math.sin(h) * cp * R, ty + Math.sin(freeCam.pitch) * R, cz - Math.cos(h) * cp * R];
    f = v3.norm([cx - pos[0], ty - pos[1], cz - pos[2]]);
  } else if (CM.orbit) {
    const h = a.th + p.yaw + 2.2 + time * 0.22, R = 7.2, H = 1.5 + 0.6 * Math.sin(time * 0.3);
    const cx = a.x + Math.cos(a.th) * p.d - ox, cz = a.z - Math.sin(a.th) * p.d - oz;
    pos = [cx - Math.sin(h) * R, H, cz - Math.cos(h) * R];
    f = v3.norm([cx - pos[0], 0.8 - H, cz - pos[2]]);
  } else if (ORBIT !== null) {
    const h = a.th + p.yaw + ORBIT + num('orbv', 0) * Math.PI / 180 * time, R = num('orbr', 6.5), H = num('orbh', 1.6);   // orbv : tour de la voiture, en degrés par seconde
    const od = p.d + num('orbd', 0);      // orbd : décale le centre de l'orbite sur le côté (pour regarder le trottoir ou la plage)
    const cx = a.x + Math.cos(a.th) * od - ox, cz = a.z - Math.sin(a.th) * od - oz;
    pos = [cx - Math.sin(h) * R, H, cz - Math.cos(h) * R];
    f = v3.norm([cx - pos[0], 0.7 - H, cz - pos[2]]);
  }
  /* >>> CASSE la caméra suit la hauteur du sol (trottoir, plage) */ pos[1] += casse.camY; /* <<< CASSE */
  // >>> CRASH caméra de crash pendant le ralenti
  { const cc = crash.camera(pos, f); if (cc) { pos = cc.pos; f = cc.f; } }
  // <<< CRASH
  // léger tremblement avec la vitesse
  const sh = 0.010 * k * k + cam.shake;
  cam.shake *= Math.exp(-dt * 6);
  pos[0] += Math.sin(time * 37.1) * sh; pos[1] += Math.sin(time * 51.7 + 1.3) * sh * 0.8;
  let r = v3.norm([f[2], 0, -f[0]]);
  let u = v3.cross(f, r);
  const roll = -p.steer * 0.010 * Math.min(1, k * 2);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const r2 = [r[0] * cr + u[0] * sr, r[1] * cr + u[1] * sr, r[2] * cr + u[2] * sr];
  u = [u[0] * cr - r[0] * sr, u[1] * cr - r[1] * sr, u[2] * cr - r[2] * sr];
  r = r2;
  // MUMBAI : une caméra invalide (après un crash) rend une image vide : on lâche le plan de crash et on revient derrière la voiture
  if (![...pos, ...f, ...r, ...u].every(Number.isFinite)) {
    if (crash.cam && crash.cam.stop) crash.cam.stop();
    const hx = Math.sin(a.th), hz = Math.cos(a.th), bx = a.x + Math.cos(a.th) * p.d - ox, bz = a.z - Math.sin(a.th) * p.d - oz;
    pos = [bx - hx * 6.35, 2.32, bz - hz * 6.35]; f = [hx, -0.135, hz]; r = v3.norm([f[2], 0, -f[0]]); u = v3.cross(f, r);
  }
  cam.pos = pos; cam.f = f; cam.r = r; cam.u = u;
  const aspect = canvas.width / canvas.height;
  let tanY = Math.tan(32.5 * Math.PI / 180) / Math.max(aspect, 16 / 9) * (aspect >= 16 / 9 ? aspect / (16 / 9) : 1);
  tanY = Math.tan(32.5 * Math.PI / 180) * 9 / 16;
  if (aspect < 16 / 9) tanY = Math.min(Math.tan(37 * Math.PI / 180), Math.tan(32.5 * Math.PI / 180) / aspect);
  tanY *= num('fov', 1) * (1 + 0.20 * k * k + 0.035 * (cam.kick || 0));
  // >>> CRASH
  tanY *= crash.fovK;
  // <<< CRASH
  cam.tanY = tanY; cam.tanX = tanY * aspect;
  perspective(proj, 2 * Math.atan(tanY), aspect, 0.4, 26000);
  viewFromBasis(view, r, u, f, pos);
  mul4(vp, proj, view);
}
function project(x, y, z) {
  const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  return [cx / cw * 0.5 + 0.5, cy / cw * 0.5 + 0.5, cw];
}

// >>> MAILLAGE voiture du joueur en vrai maillage ; tant qu'il n'est pas chargé (ou avec ?mesh=0), la voiture tracée au rayon reste
const heroMesh = new CarMesh(gl);
if (Q.get('mesh') === '1') heroMesh.load(Q.get('glb') || 'car/coupe.glb').then(() => { window.__mesh = heroMesh.tris; }).catch(e => console.warn(String(e)));
// >>> PIETONS passants en volume près de la caméra ; sans leurs fichiers (ou avec ?pietons=0), les silhouettes plates restent partout
const pietons = new Pietons3d(gl);
const loadPromise = Q.get('pietons') !== '0' ? pietons.load().catch(e => console.warn(String(e))) : Promise.resolve();
// <<< PIETONS
const MESH_CULL = { front: gl.FRONT, back: gl.BACK }[Q.get('mcull')] || 0;
let heros = null;
const poseHero = { pos: [0, 0, 0], rot: new Float32Array(9) };
const piecesTmp = [];
const OMBRE_PROPRE = Q.get('ombre') !== '0';
function drawHeroMesh(c, pass) {
  const pr = heroMesh.prog, b = world.road.at(c.s, tA), ox = world.origin.x, oz = world.origin.z;
  setCommon(pr);
  pr.set('uEnv', 2); pr.set('uEnvOn', ENV.on ? 1 : 0);
  pr.set('uCarPos', b.x + Math.cos(b.th) * c.d - ox, 0, b.z - Math.sin(b.th) * c.d - oz);
  pr.set('uCarRot', carMatrix(c.heading, c.roll, c.pitch, carRot));
  /* >>> CASSE la voiture suit le sol */ if (c.y) pr.set('uCarPos', b.x + Math.cos(b.th) * c.d - ox, c.y, b.z - Math.sin(b.th) * c.d - oz); /* <<< CASSE */
  pr.set('uCarRoad', c.s, c.d, c.th, c.wheel % (Math.PI * 2));
  pr.set('uCarState', c.brake, c.steer, c.v, 1);
  pr.set('uPaint', c.paint); pr.set('uPaint2', c.paint2);
  pr.set('uShadowOn', heroMesh.shOk && OMBRE_PROPRE ? 1 : 0); pr.set('uShadowMat', heroMesh.shMat); pr.set('uShadow', 4);
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, heroMesh.shTex);
  crash.carUniforms(pr, c);
  if (MESH_CULL) { gl.enable(gl.CULL_FACE); gl.cullFace(MESH_CULL); } else gl.disable(gl.CULL_FACE);
  const dm = crash.on && crash.pb ? crash.pb.dm : null;
  if (pass === 0) {
    heroMesh.drawOpaque(c, dm);
    // les pièces arrachées à la voiture du joueur : les vraies pièces du maillage, à la pose donnée par le module de crash
    crash.piecesJoueurAilleurs = true;
    if (crash.on && crash.pieces) for (const e of crash.pieces(piecesTmp)) if (e.joueur) { pr.set('uCarRoad', e.s, e.d, c.th, 0); heroMesh.drawPiece(e); }
  } else { gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE); heroMesh.drawGlass(dm); }
  gl.disable(gl.CULL_FACE);
}
// <<< MAILLAGE

function carMatrix(heading, roll, pitch, out) {
  const ch = Math.cos(heading), sh = Math.sin(heading), cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const axes = [[cr, sr, 0], [-sr, cr, 0], [0, 0, 1]];
  for (let i = 0; i < 3; i++) {
    const a = axes[i];
    const y = a[1] * cp + a[2] * sp, z = -a[1] * sp + a[2] * cp, x = a[0];
    out[i * 3] = x * ch + z * sh; out[i * 3 + 1] = y; out[i * 3 + 2] = -x * sh + z * ch;
  }
  return out;
}

// --- rendu ---
let time = 0;
const carsA = new Float32Array(32), carsB = new Float32Array(32);
const carRot = new Float32Array(9);
const drawList = [];
const parked = [];
const NSDF = num('nsdf', 18), MAXCARBOX = 2400;
const carBoxes = new Float32Array(MAXCARBOX * 16), carBoxesAll = new Float32Array(MAXCARBOX * 16);
let nCarBox = 0, nCarBoxAll = 0;
const tB = {};
const CAB_OFF = [-0.45, -0.15, -0.55, -0.20], CAB_LEN = [2.5, 2.2, 3.1, 2.4], CAB_H = [0.42, 0.46, 0.60, 0.54];
const SHAPES = [[0, 0, 0], [1, 0.02, 0], [2, 0.17, 0], [1, 0.10, 0]];
const CULL = Q.get('cull') === 'back' ? gl.BACK : gl.FRONT;
const QUAL = { niveau: 0, calme: 0, fen: 16, portee: 1 };      // MUMBAI : mode de secours (voir la boucle)
const P_EXPOSURE = num('exp', 0.36), P_BLOOM = num('bloom', 0.09);
// MUMBAI : l'heure et le temps qu'il fait. az, el : direction du soleil (ou de la lune) en degrés ; tint : ce que perd sa lumière ;
// atmo : couvert, nuit, pluie ; expo : exposition de la caméra. On passe de l'un à l'autre en quatre secondes.
const METEOS = [
  { nom: 'Morning', icone: 'wb_twilight', az: -115, el: 15, tint: [0.10, 0.02, -0.14], atmo: [0.18, 0, 0], expo: 0.95 },
  { nom: 'Sunset', icone: 'wb_sunny', az: 24, el: 8.5, tint: [0, 0, 0], atmo: [0, 0, 0], expo: 1 },
  { nom: 'Night', icone: 'dark_mode', az: 40, el: 32, tint: [0.955, 0.95, 0.92], atmo: [0.12, 1, 0], expo: 2.6 },
  // >>> DECEMBER
  { nom: 'Snow', icone: 'ac_unit', az: -32, el: 19, tint: [0.22, 0.14, 0.02], atmo: [0.76, 0.06, 0], expo: 1.06, snow: true },
  { nom: 'Snowy night', icone: 'nights_stay', az: 40, el: 32, tint: [0.95, 0.94, 0.90], atmo: [0.35, 1, 0], expo: 2.35, snow: true },
  // <<< DECEMBER
  { nom: 'Monsoon rain', icone: 'rainy', az: 24, el: 32, tint: [0.62, 0.56, 0.44], atmo: [1, 0.12, 0.85], expo: 1.2 },
  { nom: 'Thunderstorm', icone: 'thunderstorm', az: 24, el: 36, tint: [0.80, 0.76, 0.66], atmo: [1, 0.5, 1], expo: 1.6, orage: true },
];
const METEO = { i: Math.max(0, METEOS.findIndex(m => m.nom.toLowerCase().startsWith((Q.get('meteo') || 'sunset').toLowerCase()))), az: 24, el: 8.5, tint: [0, 0, 0], atmo: [0, 0, 0], expo: 1, flash: 0, tEclair: 4, tVague: 2, tonnerres: [] };
{ const m = METEOS[METEO.i]; METEO.az = m.az; METEO.el = m.el; METEO.tint = m.tint.slice(); METEO.atmo = m.atmo.slice(); METEO.expo = m.expo; }
// >>> DECEMBER
const december = new DecemberPatch({ gl, world, sound, crash });
if (!december.enabled && METEOS[METEO.i].snow) {
  METEO.i = 1; // Sunset if holiday mode was saved as off
  const m0 = METEOS[1]; METEO.az = m0.az; METEO.el = m0.el; METEO.tint = m0.tint.slice(); METEO.atmo = m0.atmo.slice(); METEO.expo = m0.expo;
} else if (december.enabled && METEOS[METEO.i].snow) {
  december.snow = 1;
}
// <<< DECEMBER
window.__meteo = { modes: METEOS, get: () => METEO.i, set: (i) => {
  let idx = ((i % METEOS.length) + METEOS.length) % METEOS.length;
  // >>> DECEMBER : skip snow weather modes when Christmas & New Year mode is off
  if (!december.enabled) {
    let guard = 0;
    while (METEOS[idx].snow && guard++ < METEOS.length) idx = (idx + 1) % METEOS.length;
  }
  // <<< DECEMBER
  METEO.i = idx;
  dispatchEvent(new CustomEvent('meteochange', { detail: { i: METEO.i, nom: METEOS[METEO.i].nom } }));
  if (METEOS[METEO.i].atmo[2] > 0) { sound.aParle = true; sound.say(METEOS[METEO.i].orage ? 'orage' : 'pluie', true); }
} };
// >>> DECEMBER : Christmas & New Year mode controller (accessible from Graphics Quality menu)
window.__holiday = {
  get: () => december.enabled,
  set: (on, activateShow = false) => {
    december.setEnabled(on);
    if (!december.enabled && METEOS[METEO.i].snow) {
      // Shift back to normal Night or Sunset when holiday mode is turned off
      const fallback = METEOS[METEO.i].atmo[1] > 0.5 ? METEOS.findIndex(m => m.nom === 'Night') : METEOS.findIndex(m => m.nom === 'Sunset');
      if (fallback >= 0) window.__meteo.set(fallback);
    } else if (december.enabled && activateShow && !METEOS[METEO.i].snow) {
      // Turn on Snowy night immediately when user activates Christmas & New Year mode so snow + trees + fireworks all show right away
      const snIdx = METEOS.findIndex(m => m.nom === 'Snowy night');
      if (snIdx >= 0) window.__meteo.set(snIdx);
    }
  },
};
// <<< DECEMBER
let pluieSon = null;
function sonPluie(niveau) {
  const ctx = sound.ctx; if (!ctx || !sound.master) return;
  if (!pluieSon) {
    const n = ctx.sampleRate * 2, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 3 : 1); }
    const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(sound.master); src.start();
    pluieSon = g;
  }
  pluieSon.gain.setTargetAtTime(niveau * 0.22, ctx.currentTime, 0.6);
}
function tonnerre(force) {
  const ctx = sound.ctx; if (!ctx || !sound.master || sound.muted) return;
  const t = ctx.currentTime, n = ctx.sampleRate * 6, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let v = 0;
  for (let i = 0; i < n; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.15; const x = i / ctx.sampleRate; d[i] = v * (x < 0.08 ? x / 0.08 : Math.exp(-(x - 0.08) * 0.75)) * (0.6 + 0.4 * Math.sin(x * 9 + Math.sin(x * 3) * 4)); }
  const src = ctx.createBufferSource(); src.buffer = b;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220 + force * 500;
  const g = ctx.createGain(); g.gain.value = 2.4 * force;
  src.connect(lp); lp.connect(g); g.connect(sound.master); src.start(t);
  if (force > 0.7) sound.play('choc_fort_1', { gain: 0.25 * force, rate: 0.35, sortie: 'film' });      // le claquement sec de la foudre proche
}
function majMeteo(dt) {
  const m = METEOS[METEO.i], k = 1 - Math.exp(-dt / 1.3);
  METEO.az += (m.az - METEO.az) * k; METEO.el += (m.el - METEO.el) * k; METEO.expo += (m.expo - METEO.expo) * k;
  for (let c = 0; c < 3; c++) { METEO.tint[c] += (m.tint[c] - METEO.tint[c]) * k; METEO.atmo[c] += (m.atmo[c] - METEO.atmo[c]) * k; }
  const az = METEO.az * Math.PI / 180, el = METEO.el * Math.PI / 180;
  world.sun[0] = Math.sin(az) * Math.cos(el); world.sun[1] = Math.sin(el); world.sun[2] = Math.cos(az) * Math.cos(el);
  // éclairs, et le tonnerre qui suit (d'autant plus vite que l'éclair est proche)
  METEO.flash *= Math.exp(-dt * 9);
  if (m.orage) {
    METEO.tEclair -= dt;
    if (METEO.tEclair <= 0) {
      const force = 0.4 + Math.random() * 0.6;
      METEO.flash = force; METEO.tEclair = 3 + Math.random() * 9;
      setTimeout(() => { METEO.flash = Math.max(METEO.flash, force * 0.7); }, 120);
      METEO.tonnerres.push({ t: 0.3 + (1 - force) * 2.5, force });
      dispatchEvent(new CustomEvent('eclair', { detail: { force } }));
    }
    // les vagues de l'orage montent sur le mur de mer et retombent en gerbes sur la promenade et la route
    METEO.tVague -= dt;
    if (METEO.tVague <= 0 && casse.jets) {
      METEO.tVague = 0.5 + Math.random() * 1.4;
      const sv = world.p.s + 15 + Math.random() * 110;
      for (let i = 0; i < 4; i++) casse.jets.push({ s: sv + i * 1.6 + Math.random(), d: 19.9, y: 0.4, t: 0, dur: 1.2 + Math.random() * 0.8 });
      if (Math.abs(sv - world.p.s) < 70) sound.play('debris', { gain: 0.35, rate: 0.5 });
    }
  }
  for (let i = METEO.tonnerres.length - 1; i >= 0; i--) { const T = METEO.tonnerres[i]; T.t -= dt; if (T.t <= 0) { tonnerre(T.force); METEO.tonnerres.splice(i, 1); } }
  sonPluie(METEO.atmo[2]);
  // >>> DECEMBER
  december.step(dt, m.snow ? 1 : 0, METEO.atmo[1]);
  // <<< DECEMBER
}

const VIEW = { vp, pos: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1], tanX: 1, tanY: 1, sunDisk: 1 };
function setCommon(pr) {
  const p = world.p;
  pr.use();
  pr.set('uViewProj', VIEW.vp); pr.set('uCam', VIEW.pos); pr.set('uSunDir', world.sun); pr.set('uTime', time);
  pr.set('uSpeed', p.v); pr.set('uOriginXZ', ((world.origin.x % 1024) + 1024) % 1024, ((world.origin.z % 1024) + 1024) % 1024);
  pr.set('uCars', carsA); pr.set('uCarsB', carsB); pr.set('uLdr', LDR ? 1 : 0);
  pr.set('uNoise', 0); pr.set('uPalmTex', 1);
  pr.set('uCamR', VIEW.r); pr.set('uCamU', VIEW.u); pr.set('uCamF', VIEW.f); pr.set('uTanFov', VIEW.tanX, VIEW.tanY);
  pr.set('uBuildTime', world.builtT); pr.set('uHero', p.s, p.d, p.yaw, p.brake); pr.set('uSunDisk', VIEW.sunDisk);
  pr.set('uFeux', feux);       // CARREFOUR
  pr.set('uSunTint', METEO.tint); pr.set('uAtmo', METEO.atmo[0], METEO.atmo[1], METEO.atmo[2], METEO.flash);      // MUMBAI : la météo
  /* >>> CASSE hauteur de la voiture (ombre hors chaussée), trous des façades */ casse.communs(pr); /* <<< CASSE */
  /* >>> DECEMBER */ december.communs(pr); /* <<< DECEMBER */
  // >>> MAILLAGE ombre de la vraie silhouette sur la route (unité 4), sauf quand la voiture part en tonneau
  pr.set('uHeroSh', 4); pr.set('uHeroShMat', heroMesh.shMat); pr.set('uHeroShOn', heroMesh.ready && heroMesh.shOk && OMBRE_PROPRE && !crash.playerDyn ? 1 : 0);
  // <<< MAILLAGE
}

// Le décor, dessiné pour l'image du jeu (principal) ou pour une face du cube d'environnement.
function drawWorld(principal) {
  const p = world.p;
  for (const [k, pr] of [['road', P.road], ['right', P.right], ['left', P.left]]) {
    setCommon(pr);
    gl.bindVertexArray(strips[k].va);
    gl.drawElements(gl.TRIANGLES, strips[k].n, gl.UNSIGNED_SHORT, 0);
  }
  setCommon(P.box);
  gl.bindVertexArray(inst.box.va);
  gl.drawElementsInstanced(gl.TRIANGLES, inst.box.n, gl.UNSIGNED_SHORT, 0, world.nBoxes);
  const cb = principal ? inst.carbox : inst.carboxAll, ncb = principal ? nCarBox : nCarBoxAll;
  if (ncb > 0) {
    gl.bindVertexArray(cb.va);
    gl.drawElementsInstanced(gl.TRIANGLES, cb.n, gl.UNSIGNED_SHORT, 0, ncb);
  }
  if (principal || ENV.palms) {
    setCommon(P.palm);
    gl.bindVertexArray(inst.palm.va);
    gl.drawElementsInstanced(gl.TRIANGLES, inst.palm.n, gl.UNSIGNED_SHORT, 0, world.nPalms);
    // >>> DECEMBER : indestructible lit Christmas trees on the promenade
    december.drawTrees(setCommon);
    // <<< DECEMBER
  }
  if (principal) {
    // >>> PIETONS
    pietons.draw(setCommon);
    // <<< PIETONS
    setCommon(P.people);
    P.people.set('uVolume', pietons.pret ? PORTEE : 0);       // PIETONS : les silhouettes proches laissent la place aux personnages en volume
    gl.bindVertexArray(inst.people.va);
    gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, 4, world.nPeople);
    setCommon(P.bird);
    P.bird.set('uHeading', world.road.at(p.s, tA).th);
    gl.bindVertexArray(birdVao);
    gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, 4, 12);
  }
  setCommon(P.ocean);
  gl.bindVertexArray(oceanVao);
  gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
  gl.depthFunc(gl.LEQUAL);
  setCommon(P.sky);
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.depthFunc(gl.LESS);
}

// Cube d'environnement : la scène vue depuis la voiture, pour de vraies réflexions sur la carrosserie.
const ENV = { on: Q.get('env') !== '0', size: num('envsize', isTouch ? 128 : 256), palms: !isTouch, tex: null, fbs: [], tick: 0, pos: [0, 1, 0],
  faces: [
    { f: [1, 0, 0], r: [0, 0, -1], u: [0, -1, 0] }, { f: [-1, 0, 0], r: [0, 0, 1], u: [0, -1, 0] },
    { f: [0, 1, 0], r: [1, 0, 0], u: [0, 0, 1] }, { f: [0, -1, 0], r: [1, 0, 0], u: [0, 0, -1] },
    { f: [0, 0, 1], r: [1, 0, 0], u: [0, -1, 0] }, { f: [0, 0, -1], r: [-1, 0, 0], u: [0, -1, 0] }],
  proj: new Float32Array(16), view: new Float32Array(16), vp: new Float32Array(16) };
function initEnv() {
  if (!ENV.on) return;
  const f = hdrFmt(), t = gl.createTexture(), n = ENV.size;
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
  for (let i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, f.internal, n, n, 0, f.format, f.type, null);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const rb = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, n, n);
  let ok = true;
  for (let i = 0; i < 6; i++) {
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    ok = ok && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    ENV.fbs.push(fb);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
  if (!ok) { ENV.on = false; return; }
  ENV.tex = t;
  perspective(ENV.proj, Math.PI / 2, 1, 0.3, 26000);
}
function renderEnv(cx, cz) {
  if (!ENV.on || !GFX_MODES[gfxIdx].env) return;
  ENV.tick++;
  const faces = isTouch ? (ENV.tick % 2 ? [0, 1, 4] : [5, 2, 3]) : (ENV.tick < 3 ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5]);
  ENV.pos = [cx, 1.05, cz];
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
  gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
  for (const i of (ENV.tick < 3 ? [0, 1, 2, 3, 4, 5] : faces)) {
    const B = ENV.faces[i];
    viewFromBasis(ENV.view, B.r, B.u, B.f, ENV.pos);
    mul4(ENV.vp, ENV.proj, ENV.view);
    VIEW.vp = ENV.vp; VIEW.pos = ENV.pos; VIEW.r = B.r; VIEW.u = B.u; VIEW.f = B.f; VIEW.tanX = 1; VIEW.tanY = 1; VIEW.sunDisk = 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, ENV.fbs[i]);
    gl.viewport(0, 0, ENV.size, ENV.size);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawWorld(false);
  }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, ENV.tex);
  gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
}

const feux = new Float32Array(12);
function gatherCars() {
  const p = world.p, a = world.road.at(p.s, tA);
  // >>> CARREFOUR état des feux des trois carrefours proches, pour le rendu
  { const j0 = Math.max(1, Math.round(p.s / JCT)); for (let i = 0; i < 3; i++) { const j = j0 - 1 + i, f = j >= 1 ? world.feu(j) : null; feux[i * 4] = j >= 1 ? j * JCT : -1e6; feux[i * 4 + 1] = f ? f.bd : 2; feux[i * 4 + 2] = f ? f.tr : 0; } }
  // <<< CARREFOUR
  drawList.length = 0;
  drawList.push({ s: p.s, d: p.d, heading: a.th + p.yaw, yawRel: p.yaw, roll: p.roll, pitch: -p.pitch, wheel: p.wheel, brake: p.brake, steer: p.steer, v: p.v, hero: 1, paint: PADMINI_NOIR, paint2: TAXI_JAUNE, stripes: 2, th: a.th, shape: PADMINI, len: PADMINI_LEN });      // MUMBAI : la Premier Padmini kaali-peeli
  // >>> CRASH
  crash.decorateHero(drawList[0], a);
  // <<< CRASH
  /* >>> CASSE hauteur, tangage et roulis sur le terrain */ casse.decorer(drawList[0]); /* <<< CASSE */
  const autres = [];
  // DÉTAIL : un tirage par voiture (tir), pour que deux berlines de la même couleur n'aient ni la même plaque ni la même sellerie
  for (const c of world.traffic) if (c.s > p.s - 75 && c.s < p.s + 1480) autres.push({ s: c.s, d: c.d, dir: c.dir, wheel: c.wheel, v: c.cur, paint: c.paint, shape: c.shape, g: genre(c), tir: c._tir || (c._tir = (++tirSuite * 0.6180339) % 1 + 0.001) });
  for (const c of world.parkedNear(parked)) autres.push({ s: c.s, d: c.d, dir: -1, wheel: 0, v: 0, paint: c.paint, shape: c.shape, g: genre({ paint: c.paint, shape: c.shape, dir: -1, d: c.d }) });      // garées : pas de tirage, pour qu'elles ne changent pas de plaque en devenant des épaves
  // >>> CARREFOUR voitures qui traversent
  for (const c of world.cross) {
    if (c.body) autres.push({ s: c.body.s, d: c.body.d, dir: 1, wheel: c.body.wheel, v: 0, paint: c.paint, shape: c.shape, body: c.body, tir: c._tir || (c._tir = (++tirSuite * 0.6180339) % 1 + 0.001) });
    else if (c.s > p.s - 75 && c.s < p.s + 1480) autres.push({ s: c.s, d: c.d, dir: 1, yaw: c.yaw, wheel: c.wheel, v: c.cur, paint: c.paint, shape: c.shape, tir: c._tir || (c._tir = (++tirSuite * 0.6180339) % 1 + 0.001) });
  }
  // <<< CARREFOUR
  // >>> CRASH épaves : leur orientation, et les voitures garées qui ont été déplacées
  crash.collect(autres);
  // <<< CRASH
  autres.sort((x, y) => Math.abs(x.s - p.s - 25) - Math.abs(y.s - p.s - 25));
  nCarBox = 0; nCarBoxAll = 0;
  const ox = world.origin.x, oz = world.origin.z;
  // MUMBAI : pendant un carambolage, moins de voitures tracées au rayon (les plus lointaines passent en boîtes) : la carte graphique ne cale pas
  const nsdf = Math.min(crash.on && crash.bodies.length > 3 ? Math.min(NSDF, 9) : NSDF, GFX_MODES[gfxIdx].nsdf, QUAL.niveau === 2 ? 5 : QUAL.niveau === 1 ? 9 : 99);
  for (let i = 0; i < autres.length; i++) {
    const c = autres[i], b = world.road.at(c.s, tA);
    const cx = Math.cos(b.th), sn = Math.sin(b.th), col = CAR_PAINTS[c.paint];
    const boite = (arr, n, ds, y, sx, sy, sz, style, r, g, bl) => {
      const k = n * 16, s2 = c.s + ds, b2 = ds ? world.road.at(s2, tB) : b;
      arr[k] = b2.x + Math.cos(b2.th) * c.d - ox; arr[k + 1] = y; arr[k + 2] = b2.z - Math.sin(b2.th) * c.d - oz; arr[k + 3] = b.th + (c.yaw || 0);
      arr[k + 4] = sx; arr[k + 5] = sy; arr[k + 6] = sz; arr[k + 7] = style;
      arr[k + 8] = r; arr[k + 9] = g; arr[k + 10] = bl; arr[k + 11] = 0.5;
      arr[k + 12] = s2; arr[k + 13] = c.d; arr[k + 14] = 0; arr[k + 15] = 0;
    };
    if (AUTO(c) && i < nsdf) {
      // MUMBAI : de près, l'auto-rickshaw est tracé au rayon comme les voitures : il se cabosse, perd ses roues, prend des reflets
      drawList.push({ s: c.s, d: c.d, heading: b.th + (c.dir < 0 ? Math.PI : 0) + (c.yaw || 0), yawRel: c.yaw || 0, roll: 0, pitch: 0, wheel: c.wheel, brake: 0, steer: 0, v: c.v, hero: 0, paint: PADMINI_NOIR, paint2: TAXI_JAUNE, stripes: 0, th: b.th, shape: [4, 0, c.tir || 0], len: 1 });
      crash.decorate(drawList[drawList.length - 1], c, b);
      continue;
    }
    if (AUTO(c) || G(c) === 'bail') {
      // MUMBAI : au loin, l'auto-rickshaw est dessiné en boîtes ; le char à bœufs l'est toujours
      const BX = G(c) === 'bail' ? BAIL_BOX : AUTO_BOX;
      const sens = c.dir < 0 ? -1 : 1;
      const boiteA = (arr, n, e) => {
        const k = n * 16, s2 = c.s + e[0] * sens, b2 = world.road.at(s2, tB), dd = c.d + e[1] * sens;
        arr[k] = b2.x + Math.cos(b2.th) * dd - ox; arr[k + 1] = e[2]; arr[k + 2] = b2.z - Math.sin(b2.th) * dd - oz; arr[k + 3] = b.th + (c.yaw || 0);
        arr[k + 4] = e[3]; arr[k + 5] = e[4]; arr[k + 6] = e[5]; arr[k + 7] = e[6];
        arr[k + 8] = e[7][0]; arr[k + 9] = e[7][1]; arr[k + 10] = e[7][2]; arr[k + 11] = 0.5;
        arr[k + 12] = s2; arr[k + 13] = dd; arr[k + 14] = 0; arr[k + 15] = 0;
      };
      if (nCarBox < MAXCARBOX - BX.length) for (const e of BX) boiteA(carBoxes, nCarBox++, e);
      if (Math.abs(c.s - p.s) < 420 && nCarBoxAll < MAXCARBOX - BX.length) for (const e of BX) boiteA(carBoxesAll, nCarBoxAll++, e);
      continue;
    }
    if (i < nsdf) {
      const I = INDE[G(c)], ip = I ? I.paints[(c.paint * 3 + c.shape) % I.paints.length] : null;
      drawList.push({ s: c.s, d: c.d, heading: b.th + (c.dir < 0 ? Math.PI : 0) + (c.yaw || 0), yawRel: c.yaw || 0, roll: 0, pitch: 0, wheel: c.wheel, brake: 0, steer: 0, v: c.v, hero: 0,
        paint: TAXI(c) ? PADMINI_NOIR : ip || CAR_PAINTS[c.paint], paint2: TAXI(c) ? TAXI_JAUNE : ip || CAR_PAINTS[c.paint], stripes: TAXI(c) ? 2 : 0, th: b.th,
        shape: TAXI(c) ? [1, 0.04, c.tir || 0] : I ? [I.shape[0], I.shape[1], c.tir || 0] : [SHAPES[c.shape][0], SHAPES[c.shape][1], c.tir || 0], len: TAXI(c) ? PADMINI_LEN : I ? I.len : 1 });
      // >>> CRASH
      crash.decorate(drawList[drawList.length - 1], c, b);
      // <<< CRASH
    } else if (nCarBox < MAXCARBOX - 3) {
      boite(carBoxes, nCarBox++, 0, 0, 3.9, 0.26, 1.76, 6, 0.012, 0.012, 0.012);
      boite(carBoxes, nCarBox++, 0, 0.24, 4.6, 0.60, 1.84, 6, col[0], col[1], col[2]);
      boite(carBoxes, nCarBox++, CAB_OFF[c.shape] * c.dir, 0.84, CAB_LEN[c.shape], CAB_H[c.shape], 1.54, 11, col[0], col[1], col[2]);
    }
    if (Math.abs(c.s - p.s) < 420 && nCarBoxAll < MAXCARBOX - 3) {
      boite(carBoxesAll, nCarBoxAll++, 0, 0, 3.9, 0.26, 1.76, 6, 0.012, 0.012, 0.012);
      boite(carBoxesAll, nCarBoxAll++, 0, 0.24, 4.6, 0.60, 1.84, 6, col[0], col[1], col[2]);
      boite(carBoxesAll, nCarBoxAll++, CAB_OFF[c.shape] * c.dir, 0.84, CAB_LEN[c.shape], CAB_H[c.shape], 1.54, 11, col[0], col[1], col[2]);
    }
  }
  // MUMBAI : deux voitures volantes du futur glissent au-dessus du boulevard, lueur cyan dessous
  for (let k = 0; k < 2; k++) {
    const s = p.s - 120 + (((time * (24 + k * 9) + k * 610) % 1400) + 1400) % 1400, d = (k ? -3.2 : 3.6) + 1.6 * Math.sin(time * 0.4 + k * 2), b = world.road.at(s, tA);
    const y = 7.5 + k * 3 + 0.8 * Math.sin(time * 0.9 + k), dir = k ? -1 : 1;
    drawList.push({ s, d, y, heading: b.th + (dir < 0 ? Math.PI : 0), yawRel: 0, roll: 0.05 * Math.sin(time * 0.7 + k), pitch: 0, wheel: 0, brake: 0, steer: 0, v: 0, hero: 0,
      paint: [0.52, 0.54, 0.57], paint2: [0.05, 0.75, 0.85], stripes: 1, th: b.th, shape: [0, 0.0, 0.77 + k * 0.1], len: 1.04, vole: 1 });
    if (nCarBox < MAXCARBOX - 2) {
      const cx = b.x + Math.cos(b.th) * d - ox, cz = b.z - Math.sin(b.th) * d - oz, k2 = nCarBox++ * 16;
      carBoxes.set([cx, y - 0.05, cz, b.th, 4.2, 0.04, 1.7, 5, 0.1, 0.9, 1.0, 0.5, s, d, 0, 0], k2);
    }
  }
  // MUMBAI : préchauffage : pendant les premières images, un animal invisible (sous le sol) force la compilation du programme
  // des monuments dès le chargement, au lieu d'un gel d'une seconde la première fois qu'un chien ou la Porte entre à l'écran
  if ((gatherCars.n = (gatherCars.n || 0) + 1) < 4) { const b = world.road.at(p.s + 30, tA);
    drawList.push({ s: p.s + 30, d: 0, y: -40, heading: b.th, yawRel: 0, roll: 0, pitch: 0, wheel: 0, brake: 0, steer: 0, v: 0, hero: 0,
      paint: [0.5, 0.4, 0.3], paint2: [0.5, 0.4, 0.3], stripes: 0, th: b.th, shape: [7, 0, 0], len: 1, ech: 1 }); }
  // MUMBAI : les animaux des rues, tracés au rayon : ils flânent de quelques mètres autour de leur place, ou dorment
  if (GFX_MODES[gfxIdx].animals) for (const A of world.animaux) {
    if (A.s < p.s - 40 || A.s > p.s + (QUAL.niveau === 2 ? 0 : QUAL.niveau === 1 ? 70 : 160)) continue;      // MUMBAI : moins d'animaux en mode de secours
    const marche = !A.couche, u = time * (A.esp === 9 ? 0.06 : 0.11) / (A.amp / 4) + A.ph * 6.28;
    const s = A.s + (marche ? Math.sin(u) * A.amp : 0), dir = marche ? (Math.cos(u) >= 0 ? 1 : -1) : A.f, b = world.road.at(s, tA);
    const v = marche ? Math.abs(Math.cos(u)) * (A.esp === 9 ? 0.6 : 1.0) : 0;
    drawList.push({ s, d: A.d, y: A.y + 0.001, heading: b.th + (dir < 0 ? Math.PI : 0) + (A.couche ? (A.ph - 0.5) * 1.2 : 0), yawRel: 0, roll: 0, pitch: 0, wheel: 0, brake: 0, steer: 0, v, hero: 0,
      paint: A.c1, paint2: A.c2, stripes: 0, th: b.th, shape: [A.esp, A.couche, A.ph], len: 1, ech: 1 });
  }
  // MUMBAI : la Porte de l'Inde, tracée au rayon, sur son esplanade, l'arche face à la route
  { const G = gateS(p.s);
    if (Math.abs(G - p.s) < 1500) { const b = world.road.at(G, tA);
      drawList.push({ s: G, d: 36, y: 0.16, heading: b.th - Math.PI / 2, yawRel: 0, roll: 0, pitch: 0, wheel: 0, brake: 0, steer: 0, v: 0, hero: 0,
        paint: [0.6, 0.46, 0.27], paint2: [0.6, 0.46, 0.27], stripes: 0, th: b.th, shape: [6, 0, 0], len: 1, ech: 18 }); } }
  // MUMBAI : l'idole de Ganesh du cortège, tracée au rayon, sur le plateau du camion, face au joueur qui arrive
  if (world.evt) {
    const S = world.evt.j * JCT + 0.6, b = world.road.at(S, tA);
    drawList.push({ s: S, d: 0, y: 1.3, heading: b.th + Math.PI, yawRel: 0, roll: 0, pitch: 0, wheel: 0, brake: 0, steer: 0, v: 0, hero: 0,
      paint: [0.82, 0.30, 0.10], paint2: [0.55, 0.02, 0.03], stripes: 0, th: b.th, shape: [5, 0, 0], len: 1, ech: 6 });
  }
  // MUMBAI : aux carrefours, des voitures volantes traversent au-dessus du boulevard, de la baie vers la ville et retour
  for (let j = Math.max(1, Math.round(p.s / JCT)); j <= Math.round(p.s / JCT) + 1; j++) for (let k = 0; k < 3; k++) {
    const dir = k % 2 ? -1 : 1, sp = 16 + k * 3, u = ((time * sp + k * 97 + j * 53) % 300 + 300) % 300, d = dir > 0 ? -130 + u : 170 - u;
    const s = j * JCT + (k - 1) * 3.2, b = world.road.at(s, tA), y = 8 + k * 2.6 + 1.2 * Math.sin(time * 0.8 + k + j);
    const col = [[0.70, 0.71, 0.72], [0.02, 0.02, 0.025], [0.42, 0.03, 0.03]][(j + k) % 3];
    drawList.push({ s, d, y, heading: b.th + (dir > 0 ? Math.PI / 2 : -Math.PI / 2), yawRel: 0, roll: 0.08 * Math.sin(time + k), pitch: 0, wheel: 0, brake: 0, steer: 0, v: 0, hero: 0,
      paint: col, paint2: [0.05, 0.75, 0.85], stripes: 1, th: b.th, shape: [0, 0.0, 0.31 + k * 0.17], len: 1.0, vole: 1, yaw: dir > 0 ? Math.PI / 2 : -Math.PI / 2 });
    if (nCarBox < MAXCARBOX - 2) {
      const cx = b.x + Math.cos(b.th) * d - ox, cz = b.z - Math.sin(b.th) * d - oz;
      carBoxes.set([cx, y - 0.05, cz, b.th + Math.PI / 2, 4.2, 0.04, 1.7, 5, 0.1, 0.9, 1.0, 0.5, s, d, 0, 0], nCarBox++ * 16);
    }
  }
  for (let i = 0; i < 8; i++) {
    const c = drawList[i];
    carsA[i * 4] = c ? c.s : 1e9; carsA[i * 4 + 1] = c ? c.d : 0; carsA[i * 4 + 2] = 2.30; carsA[i * 4 + 3] = 0.92;
    carsB[i * 4] = 1.24; carsB[i * 4 + 1] = c ? c.yawRel : 0; carsB[i * 4 + 2] = 0.20; carsB[i * 4 + 3] = 0;
  }
}

function fsPass(pr, target, w, h) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
  gl.viewport(0, 0, w, h);
  pr.use();
  pr.set('uLdr', LDR ? 1 : 0);
  return pr;
}
const tex = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };

function render() {
  const S = T.scene, p = world.p;
  const ox = world.origin.x, oz = world.origin.z;
  gatherCars();
  tex(0, noiseTex); tex(1, palmTex);
  put(inst.carbox.ib, carBoxes, nCarBox * 16);
  put(inst.carboxAll.ib, carBoxesAll, nCarBoxAll * 16);
  // >>> MAILLAGE la voiture vue du soleil, pour ses ombres propres
  if (heroMesh.ready && OMBRE_PROPRE) {
    const c = drawList[0];
    // en plein tonneau, la voiture a une vraie orientation 3D : c'est elle qui donne le sens du soleil dans son repère
    const rot = c.dynPos && c.body ? crash.pose(c.body, poseHero).rot : carMatrix(c.heading, c.roll, c.pitch, carRot);
    heroMesh.renderShadow(c, world.sun, rot, (pr) => crash.carUniforms(pr, c), crash.on && crash.pb ? crash.pb.dm : null);
  }
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, heroMesh.shTex);
  // <<< MAILLAGE
  const h0 = world.road.at(p.s, tA);
  renderEnv(h0.x + Math.cos(h0.th) * p.d - ox, h0.z - Math.sin(h0.th) * p.d - oz);

  // >>> PIETONS
  pietons.update(world, time, cam.pos);
  // <<< PIETONS
  VIEW.vp = vp; VIEW.pos = cam.pos; VIEW.r = cam.r; VIEW.u = cam.u; VIEW.f = cam.f; VIEW.tanX = cam.tanX; VIEW.tanY = cam.tanY; VIEW.sunDisk = 1;
  gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb);
  gl.viewport(0, 0, S.w, S.h);
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // voitures, tracées au rayon
  gl.enable(gl.CULL_FACE); gl.cullFace(CULL);
  heros = null;
  gl.bindVertexArray(carVao);
  // MUMBAI : deux passes, les voitures puis les monuments (programme à part)
  for (const PR of [P.car, P.mono]) {
    const monu = PR === P.mono;
    if (monu && !drawList.some(c => c.shape[0] > 4.5)) continue;
    setCommon(PR);
    PR.set('uEnv', 2); PR.set('uEnvOn', ENV.on ? 1 : 0);
    PR.set('uBoxC', 0, 0.78, 0); PR.set('uBoxH', 1.09, 0.80, 2.50);
    for (const c of drawList) {
      if ((c.shape[0] > 4.5) !== monu) continue;
      // >>> MAILLAGE
      if (c.hero && heroMesh.ready) { heros = c; continue; }
      // <<< MAILLAGE
      const b = world.road.at(c.s, tA);
      PR.set('uCarPos', b.x + Math.cos(b.th) * c.d - ox, 0, b.z - Math.sin(b.th) * c.d - oz);
      PR.set('uCarRot', carMatrix(c.heading, c.roll, c.pitch, carRot));
      /* >>> CASSE */ if (c.y) PR.set('uCarPos', b.x + Math.cos(b.th) * c.d - ox, c.y, b.z - Math.sin(b.th) * c.d - oz); /* <<< CASSE */
      PR.set('uCarRoad', c.s, c.d, c.th, c.wheel % (Math.PI * 2));
      PR.set('uCarState', c.brake, c.steer, c.v, c.hero);
      PR.set('uPaint', c.paint); PR.set('uPaint2', c.paint2); PR.set('uStripes', c.stripes); PR.set('uShape', c.shape); PR.set('uLen', c.len || 1); PR.set('uEch', c.ech || 1);
      // >>> CRASH position des épaves et dégâts
      crash.carUniforms(PR, c);
      // MUMBAI : l'idole n'occupe qu'un coin de la boîte d'une voiture (×6) : une boîte serrée autour d'elle, sinon le rayon marche dans le vide sur tout l'écran et fige le jeu
      if (monu) { if (c.shape[0] > 4.5 && c.shape[0] < 5.5) { PR.set('uBoxC', 0, 0.69, 0); PR.set('uBoxH', 0.48, 0.71, 0.40); } else { PR.set('uBoxC', 0, 0.78, 0); PR.set('uBoxH', 1.09, 0.80, 2.50); } }
      // <<< CRASH
      gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);
    }
  }
  gl.disable(gl.CULL_FACE);
  // >>> MAILLAGE
  if (heros) drawHeroMesh(heros, 0);
  // <<< MAILLAGE

  drawWorld(true);
  /* >>> CASSE morceaux, palmiers couchés, éclats */ casse.dessinerOpaque(setCommon, P.palm); /* <<< CASSE */
  // ombres portées des passants
  gl.depthMask(false);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
  setCommon(P.card);
  gl.bindVertexArray(inst.card.va);
  gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, 4, world.nCards);
  // >>> MAILLAGE vitres de la voiture, par-dessus le décor
  if (heros) drawHeroMesh(heros, 1);
  // <<< MAILLAGE
  gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
  /* >>> CASSE ornières, gerbes de sable et d'eau, étincelles */ casse.dessinerFx(setCommon); /* <<< CASSE */
  // >>> CRASH étincelles, verre, débris, fumée, traces de pneus
  crash.draw(setCommon);
  // <<< CRASH
  // >>> DECEMBER : 3D snowfall, tire snow splash, and New Year aerial fireworks
  december.drawFx(setCommon, gfxIdx);
  // <<< DECEMBER

  // halo lumineux
  gl.bindVertexArray(emptyVao);
  const bloomN = Math.min(NB, GFX_MODES[gfxIdx].bloom);
  let low = S;
  if (bloomN > 0) {
    let src = S;
    for (let i = 0; i < bloomN; i++) {
      const d = T.down[i];
      fsPass(P.down, d, d.w, d.h).set('uTex', 0).set('uTexel', 0.5 / src.w, 0.5 / src.h).set('uFirst', i === 0 ? 1 : 0);
      tex(0, src.tex);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      src = d;
    }
    low = T.down[bloomN - 1];
    for (let i = bloomN - 2; i >= 0; i--) {
      const u = T.up[i];
      fsPass(P.up, u, u.w, u.h).set('uTex', 0).set('uTex2', 1).set('uTexel', 1 / low.w, 1 / low.h).set('uSpread', 0.92);
      tex(0, low.tex); tex(1, T.down[i].tex);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      low = u;
    }
  }
  // composition et étalonnage
  const a = world.road.at(p.s + 420, tA);
  const vpt = project(a.x + Math.cos(a.th) * p.d - ox, 1.0, a.z - Math.sin(a.th) * p.d - oz);
  const sun = project(cam.pos[0] + world.sun[0] * 1000, cam.pos[1] + world.sun[1] * 1000, cam.pos[2] + world.sun[2] * 1000);
  const aspect = canvas.width / canvas.height;
  const pr = fsPass(P.comp, T.ldr, T.ldr.w, T.ldr.h);
  pr.set('uScene', 0).set('uBloom', 1).set('uVP', vpt[2] > 0 ? vpt[0] : 0.5, vpt[2] > 0 ? vpt[1] : 0.6);
  // MUMBAI : flou de vitesse adouci ; aucun dans les vues libres (exploration, cinéma, drone), où il brouillait toute la ville
  const CMb = CAM_MODES[camMode], flouK = CMb.free || CMb.orbit || CMb.nom === 'Drone' ? 0 : 1.35 + 0.65 * Math.max(0, Math.min(1, (p.v - 25) / 30));      // MUMBAI : la vitesse se sent
  pr.set('uBlur', flouK * num('blur', 1) * Math.min(0.20, 0.105 * Math.pow(p.v / 52, 1.1))).set('uSunUv', sun[0], sun[1], sun[2] > 0 ? 1 : 0);
  pr.set('uAspect', aspect).set('uExposure', P_EXPOSURE).set('uBloomK', bloomN > 0 ? P_BLOOM : 0).set('uTime', time).set('uRays', bloomN > 0 ? num('rays', 0.045) : 0);
  // >>> CRASH fondu de remise sur la route, flou réduit pendant le ralenti
  pr.set('uExposure', P_EXPOSURE * crash.expo * METEO.expo).set('uBlur', flouK * num('blur', 1) * Math.min(0.20, 0.105 * Math.pow(p.v / 52, 1.1)) * crash.blurK);
  // <<< CRASH
  // >>> PROFONDEUR de champ pendant les plans de crash : la mise au point suit le sujet de la caméra. Ouverture d'un objectif de cinéma
  // (capteur de 24 mm, f/1,8) : les plans serrés en longue focale ont peu de profondeur, les plans larges restent nets.
  { const cc = crash.cam, on = cc.on && Q.get('dof') !== '0';
    const zf = on ? Math.max(1.5, Math.hypot(cc.ps - cc.fs, cc.pd - cc.fd, cc.py - cc.fy)) : 10;
    pr.set('uDepth', 2).set('uDof', zf, on ? num('dof', 1) * 0.024 / (4 * 1.8 * cam.tanY * cam.tanY) : 0, 0.017);
    tex(2, S.depthTex); }
  // <<< PROFONDEUR
  tex(0, S.tex); tex(1, low.tex);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const fp = fsPass(P.final, null, canvas.width, canvas.height);
  fp.set('uTex', 0).set('uTexel', 1 / T.ldr.w, 1 / T.ldr.h).set('uTime', time).set('uAspect', aspect);
  tex(0, T.ldr.tex);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(null);
}

// --- boucle ---
// MUMBAI : la surprise, un cortège de Ganpati Visarjan qui prend un carrefour devant. Le premier vers 50 s, puis toutes les deux minutes et demie.
const VIS = { t: Q.get('visarjan') === '1' ? 2 : 50, phase: 0, beni: false };
function majVisarjan(dt) {
  const p = world.p;
  if (!world.evt) {
    VIS.t -= dt;
    if (VIS.t <= 0 && !crash.playerDyn) {
      world.evt = { j: Math.ceil((p.s + 340) / JCT), t0: time }; world.builtS = -1e9;
      VIS.phase = 0; VIS.beni = false;
    }
    return;
  }
  const S = world.evt.j * JCT, devant = S - p.s;
  if (VIS.phase === 0 && devant < 300) {
    VIS.phase = 1;
    dispatchEvent(new CustomEvent('visarjan', { detail: { etat: 'debut' } }));
    sound.radioJoue(1);      // Bambai Dhol Tasha
    sound.say('visarjan', true);
  }
  if (VIS.phase === 1 && !VIS.beni && devant > 6 && devant < 70 && p.v < 2.5) {
    VIS.beni = true;
    score.casse(5000, "Bappa's blessing");
    sound.say('ashirwad', true);
    dispatchEvent(new CustomEvent('visarjan', { detail: { etat: 'ashirwad' } }));
  }
  if (devant < -90 || time - world.evt.t0 > 120) {
    world.evt = null; world.builtS = -1e9; VIS.t = 150;
    if (VIS.phase) { dispatchEvent(new CustomEvent('visarjan', { detail: { etat: 'fin' } })); sound.radioSuivant(); }
  }
}
function tick(dt) {
  resize();
  // >>> CRASH ralenti : le temps du jeu ralentit, pas l'horloge
  const dtReel = dt; dt = crash.scaleDt(dt);
  // <<< CRASH
  readInput(dt);
  let left = dt;
  while (left > 1e-5) { const h = Math.min(left, 1 / 120); world.step(h, input); /* >>> CRASH */ crash.step(h, input); /* <<< CRASH */ /* >>> CASSE */ casse.step(h, input, time); /* <<< CASSE */ left -= h; }
  time += dt;
  majVisarjan(dtReel);      // MUMBAI
  majMeteo(dtReel);
  // >>> CRASH
  crash.frame(dtReel, dt, cam);
  // >>> POINTS
  score.frame(dtReel);
  // <<< POINTS
  // <<< CRASH
  // >>> CASSE effets par image ; ce qui vient de casser quitte les tampons du décor
  casse.frame(dtReel, dt, cam, time);
  { const q = casse.aEnvoyer(); if (q & 1) put(inst.box.ib, world.boxes, world.nBoxes * 16); if (q & 2) put(inst.palm.ib, world.palms, world.nPalms * 8); if (q & 4) put(inst.card.ib, world.cards, world.nCards * 8); }
  // <<< CASSE
  const quoi = world.needsBuild(time);
  if (quoi === 'tout') { world.build(time); uploadWorld('tout'); } else if (quoi) { world.buildPeople(time); uploadWorld('passants'); }
  updateCamera(dt);
  sound.update(dt, world.p, input.gas, input.brake);
  // >>> SONS répliques liées aux crashs
  if (crash.stats.remises !== remisesVues) { remisesVues = crash.stats.remises; sound.say('remise', true); }
  // <<< SONS
  if (hintTimer > 0) { hintTimer -= dt; if (hintTimer <= 0) hint.classList.remove('on'); }
  render();
}

// résolution dynamique : on descend si la cadence chute, on retente de monter de temps en temps
const perf = { acc: 0, n: 0, cool: 4, retry: 8, slow: 0 };
function adapt(ms) {
  if (fixedScale > 0 || CAP || gfxManual) return;
  // MUMBAI : on laisse passer le démarrage (shaders, sons et passants fabriqués) avant de juger la cadence
  if ((perf.warm = (perf.warm || 0) + ms) < 6000) return;
  perf.acc += ms; perf.n++;
  if (perf.acc < 1000) return;
  const avg = perf.acc / perf.n;
  perf.acc = 0; perf.n = 0;
  perf.cool -= 1;
  perf.best = Math.min((perf.best || 16.7) * 1.01, avg);
  const target = 16.67;          // MUMBAI : 60 images/s visées, même sur un écran 120 ou 144 Hz (sinon la netteté baissait pour rien)
  if (avg > target * 1.3) perf.slow++; else perf.slow = 0;
  const plancher = avg > 40 ? SCALES.length - 1 : (isTouch ? 3 : 2);      // en dessous de 72 % seulement si ça rame vraiment
  if (perf.slow >= 2 && scaleIdx < plancher) { scaleIdx++; allocTargets(); perf.slow = 0; perf.cool = perf.retry; perf.retry = Math.min(20, perf.retry * 2); }
  else if (avg < target * 1.08 && perf.cool <= 0 && scaleIdx > 0) { scaleIdx--; allocTargets(); perf.cool = 4; }
}

const fpsBox = Q.has('fps') ? document.getElementById('fps') : null;
let last = 0, fAcc = 0, fN = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (document.hidden) { last = now; return; }
  const ms = last ? now - last : 16.7;
  last = now;
  adapt(ms);
  // MUMBAI : la voiture du joueur ne doit jamais avoir une position ou une vitesse invalide (un rebond de la physique) : on la remet à la dernière bonne
  { const P = world.p;
    if ([P.s, P.d, P.v, P.yaw].every(Number.isFinite)) loop.bon = { s: P.s, d: P.d };
    else if (loop.bon) { P.s = loop.bon.s; P.d = Math.abs(loop.bon.d) < 7 ? loop.bon.d : 1.95; P.v = 9; P.yaw = 0; P.roll = 0; P.pitch = 0; crash.playerDyn = false; if (crash.pb) { crash.pb.s = P.s; crash.pb.d = P.d; } } }
  // MUMBAI : une erreur dans une image ne doit jamais figer le jeu (écran noir) : on la note et on continue
  try { tick(Math.min(0.05, ms / 1000)); } catch (e) { if (!loop.n || loop.n++ < 5) { loop.n = loop.n || 1; console.error('image', e); } }
  // MUMBAI : résolution allégée pendant les plans de crash et les gros carambolages, rétablie après
  { const lourd = (crash.cam && crash.cam.on) || crash.bodies.length > 5;
    if (lourd && !loop.allege && fixedScale <= 0 && scaleIdx < 2) { loop.allege = scaleIdx + 1; scaleIdx = 2; allocTargets(); }
    else if (!lourd && loop.allege) { scaleIdx = Math.min(scaleIdx, loop.allege - 1); loop.allege = 0; allocTargets(); } }
  // MUMBAI : mode de secours. Une image trop longue (un gel qui commence) ou une demi-seconde de saccades : on allège tout de suite
  // (résolution, voitures détaillées, passants en volume, animaux), puis on rend la qualité peu à peu après six secondes fluides.
  { const Qd = QUAL;
    Qd.fen = (Qd.fen || 0) * 0.85 + ms * 0.15;
    if ((ms > 250 || Qd.fen > 90) && Qd.niveau < 2 && time > 5) {
      Qd.niveau++; Qd.calme = 0;
      if (fixedScale <= 0 && scaleIdx < SCALES.length - 1) { scaleIdx = Math.min(SCALES.length - 1, scaleIdx + (Qd.niveau === 2 ? 2 : 1)); allocTargets(); }
      console.warn('qualité réduite', Qd.niveau, ms.toFixed(0) + ' ms');
    } else if (Qd.niveau > 0) {
      Qd.calme += Qd.fen < 60 ? ms : -ms;
      if (Qd.calme > 6000) { Qd.niveau--; Qd.calme = 0; if (scaleIdx > 0) { scaleIdx--; allocTargets(); } }
    }
    Qd.portee = Qd.niveau === 0 ? 1 : Qd.niveau === 1 ? 0.6 : 0.3; window.__qual = Qd; }
  loop.noir = crash.fade > 0.95 ? (loop.noir || 0) + ms : 0;
  if (loop.noir > 3000) { loop.noir = 0; crash.fade = 0; crash.fadePhase = 0; crash.playerDyn = false; }      // MUMBAI : dernier filet contre l'écran noir
  if (fpsBox) { fAcc += ms; fN++; if (fAcc > 500) { fpsBox.textContent = `${(1000 * fN / fAcc).toFixed(0)} fps · ${T.scene.w}×${T.scene.h}${LDR ? ' · 8-bit' : ''}`; fAcc = 0; fN = 0; } }
}

document.addEventListener('visibilitychange', () => { if (document.hidden) sound.suspend(); else { sound.resume(); last = 0; } });
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  // MUMBAI : la carte graphique a été réinitialisée (image trop lourde) : on le dit, et on recharge si elle ne revient pas d'elle-même
  const m = document.createElement('div');
  m.textContent = 'Recovering graphics…';
  m.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#17120b;color:#ffc93d;font:700 20px system-ui;z-index:99';
  document.body.appendChild(m);
  setTimeout(() => location.reload(), 1800);
});
canvas.addEventListener('webglcontextrestored', () => location.reload());

hint.textContent = isTouch
  ? (window.isSecureContext && !tilt.off ? 'Tilt your phone to steer · one finger to accelerate · two to brake' : 'One finger to accelerate · swipe to steer · two fingers to brake')
  : 'Arrow keys to drive · Space to brake · V camera · T weather · C crash mode · R radio · L top 100';
if (Q.get('hud') !== '0' && !CAP) hint.classList.add('on');
if (fpsBox) fpsBox.style.display = 'block';

resize();
initEnv();
world.build(0);
uploadWorld();
cam.heading = world.road.at(world.p.s, tA).th;
window.game = { world, cam, gl, T, get time() { return time; }, input };
// >>> CRASH
window.game.crash = crash;
window.game.score = score;
window.game.sound = sound;
window.game.pietons = pietons;
// <<< CRASH
window.game.casse = casse;       // CASSE
window.game.december = december; // DECEMBER
const CACHE_NAME = 'marinedrive-local-v5';
const CORE_FILES = [
  './', './index.html', './manifest.webmanifest',
  './src/ajzz.js', './src/audio.js', './src/carmesh.js', './src/casse.js', './src/crash.js',
  './src/crash_cam.js', './src/crash_phys.js', './src/december.js', './src/glx.js', './src/habits.js', './src/main.js',
  './src/meshes.js', './src/persos_gen.js', './src/pietons3d.js', './src/raga.js', './src/score.js',
  './src/sfx.js', './src/sh_car.js', './src/sh_carmesh.js', './src/sh_casse.js', './src/sh_common.js',
  './src/sh_fx.js', './src/sh_objects.js', './src/sh_post.js', './src/sh_world.js',
  './src/ui.js', './src/world.js',
];

async function ensureLocalAssets(prog) {
  let persisted = false;
  if (navigator.storage && navigator.storage.persist) {
    try { persisted = await navigator.storage.persist(); } catch (_) {}
  }
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(CACHE_NAME);
    const urls = [...CORE_FILES];
    for (const n of NOMS) urls.push(`./persos/${n}.bin`, `./persos/${n}.jpg`);
    {
      const listUrl = './sons/ajzz/liste.json';
      urls.push(listUrl);
      let list = await cache.match(listUrl, { ignoreSearch: true }).then(r => r ? r.json() : null).catch(() => null);
      if (!list) list = await fetch(listUrl).then(r => { if (r && r.ok) { cache.put(listUrl, r.clone()).catch(() => {}); return r.json(); } return []; }).catch(() => []);
      if (Array.isArray(list)) for (const f of list) urls.push(f.endsWith('.mp3') ? `./sons/ajzz/${f}` : `./sons/ajzz/${f}.mp3`);
    }
    const sJsonUrl = './sons/sons.json';
    urls.push(sJsonUrl);
    let sJson = await cache.match(sJsonUrl, { ignoreSearch: true }).then(r => r ? r.json() : null).catch(() => null);
    if (!sJson) sJson = await fetch(sJsonUrl).then(r => { if (r && r.ok) { cache.put(sJsonUrl, r.clone()).catch(() => {}); return r.json(); } return null; }).catch(() => null);
    if (sJson) for (const n of [...(sJson.boucles || []), ...(sJson.coups || [])]) urls.push(`./sons/${n}.mp3`);

    const missing = [];
    await Promise.all(urls.map(async (u) => {
      const hit = await cache.match(u, { ignoreSearch: true });
      if (!hit) missing.push(u);
    }));

    const total = urls.length;
    let done = total - missing.length;
    window.__localCache = { total, cached: done, persisted };
    dispatchEvent(new CustomEvent('localcache', { detail: window.__localCache }));

    if (missing.length === 0) {
      prog(88, 'Loaded from local device storage ⚡');
      return;
    }

    prog(25, `Downloading game data to device (${done}/${total})…`);
    let ptr = 0;
    const tStart = performance.now();
    const worker = async () => {
      while (ptr < missing.length) {
        if (performance.now() - tStart > 14000) break;      // start playing after 14s, rest continues quietly in background
        const u = missing[ptr++];
        try {
          const res = await fetch(u);
          if (res && res.ok) await cache.put(u, res);
        } catch (_) {}
        done++;
        prog(25 + (done / total) * 63, `Saving game on device (${done}/${total})…`);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    window.__localCache = { total, cached: done, persisted };
    dispatchEvent(new CustomEvent('localcache', { detail: window.__localCache }));

    // Finish any remaining audio files quietly in the background if timed out on slow connection
    if (ptr < missing.length) {
      const finishBg = async () => {
        while (ptr < missing.length) {
          const u = missing[ptr++];
          try { const res = await fetch(u); if (res && res.ok) await cache.put(u, res); } catch (_) {}
          done++;
          window.__localCache = { total, cached: done, persisted };
          dispatchEvent(new CustomEvent('localcache', { detail: window.__localCache }));
        }
      };
      setTimeout(finishBg, 500);
    }
  } catch (_) {}
}

if (CAP) {
  window.__frame = (ms) => { tick(ms / 1000); };
  window.__shot = (q = 0.92) => canvas.toDataURL('image/jpeg', q);
  window.__ready = true;
  const ld = document.getElementById('loader'); if (ld) ld.remove();
} else {
  (async () => {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    const ld = document.getElementById('loader');
    const bar = document.getElementById('ld-bar');
    const pctEl = document.getElementById('ld-pct');
    const msgEl = document.getElementById('ld-msg');
    const prog = (pct, msg) => {
      if (bar) bar.style.width = `${Math.min(100, Math.round(pct))}%`;
      if (pctEl) pctEl.textContent = `${Math.min(100, Math.round(pct))}%`;
      if (msg && msgEl) msgEl.textContent = msg;
    };
    prog(14, 'Checking local device game cache…');
    await Promise.all([loadPromise, ensureLocalAssets(prog)]);
    prog(92, 'Warming up graphics shaders…');
    await new Promise((r) => requestAnimationFrame(r));
    try { tick(0.016); } catch (_) {}
    prog(100, 'Ready · Running from device!');
    if (ld) { ld.classList.add('done'); setTimeout(() => ld.remove(), 350); }
    requestAnimationFrame(loop);
  })();
}
