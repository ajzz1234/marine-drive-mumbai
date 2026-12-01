// MUMBAI : les bruitages fabriqués par le code, pour remplacer les fichiers d'origine quand ils sont absents (dépôt public).
// Mêmes noms, mêmes usages : boucles de moteur à hauteur fixe, vent, crissement, raclement, ambiance du front de mer, vapeur, feu ;
// chocs, verre, tonneaux, débris, frein, passages, ralenti, klaxons indiens, explosions, pétarade, carillon.

export const BOUCLES = ['moteur_ralenti', 'moteur_bas', 'moteur_moyen', 'moteur_haut', 'vent_route', 'crissement', 'raclement', 'ambiance', 'vapeur', 'feu'];
export const COUPS = ['choc_fort_1', 'choc_fort_2', 'choc_fort_3', 'choc_moyen_1', 'choc_moyen_2', 'choc_leger_1', 'choc_leger_2', 'verre_1', 'verre_2',
  'tonneau_1', 'tonneau_2', 'debris', 'frein', 'passage_1', 'passage_2', 'ralenti_entree', 'ralenti_sortie', 'klaxon_1', 'klaxon_2',
  'explosion_1', 'explosion_2', 'petarade', 'carillon'];
// grave dominant de chaque boucle de moteur (le même que la table de secours d'audio.js)
const F0 = { moteur_ralenti: 112, moteur_bas: 112, moteur_moyen: 84, moteur_haut: 243 };

let graine = 12345;
const alea = () => { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; };
const bruit = () => alea() * 2 - 1;
const TAU = Math.PI * 2;

// filtres simples, appliqués sur place
function passeBas(d, sr, fc) { const a = 1 - Math.exp(-TAU * fc / sr); let y = 0; for (let i = 0; i < d.length; i++) { y += a * (d[i] - y); d[i] = y; } }
function passeHaut(d, sr, fc) { const a = Math.exp(-TAU * fc / sr); let x0 = 0, y = 0; for (let i = 0; i < d.length; i++) { const x = d[i]; y = a * (y + x - x0); x0 = x; d[i] = y; } }
function passeBande(d, sr, f, q) {      // biquad passe-bande
  const w = TAU * f / sr, al = Math.sin(w) / (2 * q), b0 = al, b2 = -al, a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) { const x = d[i], y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
}
function normaliser(d, crete = 0.9) { let m = 1e-6; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < d.length; i++) d[i] *= crete / m; }

// un moteur : des explosions de cylindre à la fréquence f0, chacune un coup sourd riche en harmoniques, saturé, filtré
function moteur(d, sr, f0, brillance, rugueux) {
  const T = 1 / f0, H = 10, ph = [], am = [];
  for (let h = 1; h <= H; h++) { ph.push(alea() * TAU); am.push(1 / Math.pow(h, 1.25 - brillance * 0.5)); }
  for (let i = 0; i < d.length; i++) {
    const t = i / sr, u = (t % T) / T;
    let s = 0;
    for (let h = 1; h <= H; h++) s += am[h - 1] * Math.sin(TAU * f0 * h * t + ph[h - 1]);
    const coup = Math.exp(-u * 9) * (1 + rugueux * bruit());
    d[i] = Math.tanh((s * 0.5 + coup * 0.9) * 1.6);
  }
  passeBas(d, sr, 900 + brillance * 3500);
}

function synth(nom, sr) {
  const boucle = BOUCLES.includes(nom);
  const f0 = F0[nom];
  // les boucles de moteur durent un nombre entier de périodes, pour se raccorder sans clic
  const dur = f0 ? Math.round(1.6 * f0) / f0 : boucle ? 2.4 : ({ explosion_1: 2.6, explosion_2: 3.0, tonneau_1: 1.4, tonneau_2: 1.8, debris: 1.2, passage_1: 1.2, passage_2: 1.4,
    ralenti_entree: 1.6, ralenti_sortie: 0.9, klaxon_1: 0.7, klaxon_2: 0.9, verre_1: 1.0, verre_2: 1.2, carillon: 1.6, frein: 0.9, petarade: 0.5 }[nom] || 0.8);
  const n = Math.floor(dur * sr), d = new Float32Array(n);
  const t = (i) => i / sr;
  graine = [...nom].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  if (f0) moteur(d, sr, f0, nom === 'moteur_haut' ? 0.9 : nom === 'moteur_moyen' ? 0.55 : nom === 'moteur_bas' ? 0.35 : 0.15, nom === 'moteur_ralenti' ? 0.6 : 0.35);
  else if (nom === 'vent_route') { for (let i = 0; i < n; i++) d[i] = bruit(); passeBas(d, sr, 700); passeHaut(d, sr, 60); for (let i = 0; i < n; i++) d[i] *= 0.8 + 0.2 * Math.sin(TAU * t(i) / dur * 3); }
  else if (nom === 'crissement') { for (let i = 0; i < n; i++) d[i] = bruit() * 0.5 + Math.sin(TAU * (1050 + 60 * Math.sin(TAU * 7 * t(i))) * t(i)) * 0.6; passeBande(d, sr, 1500, 2.5); }
  else if (nom === 'raclement') { for (let i = 0; i < n; i++) d[i] = bruit() * (0.6 + 0.4 * Math.abs(Math.sin(TAU * 23 * t(i) + bruit() * 0.3))); passeBande(d, sr, 2600, 1.5); }
  else if (nom === 'ambiance') {
    // le front de mer : rumeur de la ville, et les vagues qui montent et se brisent sur les tétrapodes
    for (let i = 0; i < n; i++) d[i] = bruit();
    passeBas(d, sr, 500);
    for (let i = 0; i < n; i++) { const w = Math.pow(0.5 + 0.5 * Math.sin(TAU * t(i) / dur * 2 - 1.2), 3); d[i] *= 0.35 + 0.9 * w; }
  }
  else if (nom === 'vapeur') { for (let i = 0; i < n; i++) d[i] = bruit(); passeHaut(d, sr, 2500); }
  else if (nom === 'feu') { for (let i = 0; i < n; i++) d[i] = bruit() * 0.3 + (alea() < 0.0009 ? 6 * bruit() : 0); passeBas(d, sr, 2500); }
  else if (nom.startsWith('choc')) {
    const k = nom.includes('fort') ? 1 : nom.includes('moyen') ? 0.6 : 0.3, modes = [];
    for (let m = 0; m < 6; m++) modes.push([300 + alea() * 1400, alea() * TAU, 0.08 + alea() * 0.25]);
    for (let i = 0; i < n; i++) {
      const x = t(i), sourd = Math.sin(TAU * (55 + 40 * Math.exp(-x * 20)) * x) * Math.exp(-x * (6 / k));
      let tole = 0; for (const [f, p, dc] of modes) tole += Math.sin(TAU * f * x + p) * Math.exp(-x / dc);
      d[i] = sourd * 1.2 * k + tole * 0.25 * k + bruit() * Math.exp(-x * 30) * (0.6 + k);
    }
    passeBas(d, sr, 3000 + 4000 * (1 - k));
  }
  else if (nom.startsWith('verre')) {
    for (let i = 0; i < n; i++) d[i] = bruit() * Math.exp(-t(i) * 18) * 0.8;
    passeHaut(d, sr, 2500);
    for (let e = 0; e < 70; e++) { const i0 = Math.floor(Math.pow(alea(), 2) * n * 0.8), f = 2500 + alea() * 6000, dc = 0.01 + alea() * 0.05; for (let i = i0; i < Math.min(n, i0 + sr * 0.15); i++) d[i] += Math.sin(TAU * f * (i - i0) / sr) * Math.exp(-(i - i0) / sr / dc) * 0.25; }
  }
  else if (nom.startsWith('tonneau')) {
    for (let e = 0; e < 4; e++) { const i0 = Math.floor((0.05 + e * 0.32 + alea() * 0.08) * sr); for (let i = i0; i < n; i++) { const x = (i - i0) / sr; d[i] += (Math.sin(TAU * (70 + 30 * Math.exp(-x * 25)) * x) + bruit() * Math.exp(-x * 40)) * Math.exp(-x * 9) * (1 - e * 0.15); } }
    passeBas(d, sr, 2200);
  }
  else if (nom === 'debris') { for (let e = 0; e < 40; e++) { const i0 = Math.floor(alea() * n * 0.9), f = 1500 + alea() * 4000; for (let i = i0; i < Math.min(n, i0 + sr * 0.05); i++) d[i] += Math.sin(TAU * f * (i - i0) / sr) * Math.exp(-(i - i0) / sr * 70) * 0.5; } }
  else if (nom === 'frein') { for (let i = 0; i < n; i++) d[i] = (Math.sin(TAU * 1900 * t(i)) * 0.5 + bruit() * 0.4) * Math.min(1, t(i) * 20) * Math.exp(-t(i) * 3); passeBande(d, sr, 1900, 3); }
  else if (nom.startsWith('passage')) { for (let i = 0; i < n; i++) d[i] = bruit() * Math.exp(-Math.pow((t(i) - dur * 0.45) / (dur * 0.2), 2)); passeBas(d, sr, 1200); }
  else if (nom.startsWith('ralenti')) {
    const entre = nom.endsWith('entree');
    for (let i = 0; i < n; i++) { const x = t(i) / dur, f = entre ? 600 * Math.pow(0.12, x) + 50 : 60 + 500 * x; d[i] = (Math.sin(TAU * f * t(i)) * 0.5 + bruit() * 0.5) * Math.sin(Math.PI * x); }
    passeBas(d, sr, 1400);
  }
  else if (nom.startsWith('klaxon')) {
    // le klaxon indien : deux trompes à la tierce ; le second fait « pom-pom-pom »
    const coups = nom === 'klaxon_1' ? [[0, 0.62]] : [[0, 0.18], [0.24, 0.18], [0.48, 0.32]];
    for (const [a, l] of coups) for (let i = Math.floor(a * sr); i < Math.min(n, (a + l) * sr); i++) {
      const x = i / sr - a, env = Math.min(1, x * 60) * Math.min(1, (l - x) * 30);
      d[i] += env * (Math.sign(Math.sin(TAU * 415 * x)) * 0.5 + Math.sign(Math.sin(TAU * 523 * x)) * 0.4);
    }
    passeBas(d, sr, 2600); passeHaut(d, sr, 250);
  }
  else if (nom.startsWith('explosion')) {
    for (let i = 0; i < n; i++) { const x = t(i); d[i] = bruit() * Math.exp(-x * 1.6) * (x < 0.01 ? x / 0.01 : 1) + Math.sin(TAU * (40 + 30 * Math.exp(-x * 4)) * x) * Math.exp(-x * 2.5) * 0.8; }
    passeBas(d, sr, 900);
  }
  else if (nom === 'petarade') { for (const a of [0, 0.11, 0.19]) for (let i = Math.floor(a * sr); i < n; i++) { const x = i / sr - a; d[i] += bruit() * Math.exp(-x * 45) + Math.sin(TAU * 90 * x) * Math.exp(-x * 30); } passeBas(d, sr, 1800); }
  else if (nom === 'carillon') { for (const [a, f] of [[0, 1318.5], [0.18, 1046.5]]) for (let i = Math.floor(a * sr); i < n; i++) { const x = i / sr - a; d[i] += (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * f * 2.76 * x)) * Math.exp(-x * 3.5) * 0.5; } }
  normaliser(d, boucle ? 0.6 : 0.9);
  return d;
}

// Rend un AudioBuffer pour ce nom (deux canaux, très légèrement décalés pour un peu d'espace).
export function sonFabrique(ctx, nom) {
  const sr = ctx.sampleRate, d = synth(nom, sr), b = ctx.createBuffer(2, d.length, sr);
  b.getChannelData(0).set(d);
  const r = b.getChannelData(1), dec = Math.floor(sr * 0.0007);
  for (let i = 0; i < d.length; i++) r[i] = d[(i + dec) % d.length];
  return b;
}
