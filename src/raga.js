// MUMBAI : la radio de bord joue de la musique indienne, synthétisée en direct (aucun fichier) :
// tanpura, sitar (corde pincée Karplus-Strong avec meend), bansuri, shehnai, harmonium, tabla (dayan et bayan), dhol et tasha.
// Chaque morceau : un raga (gamme, mouvements montant et descendant), un tala (cycle rythmique et ses bols), un tempo.

const SA = 138.6;      // tonique (do dièse grave), le « Sa »
// degrés en demi-tons depuis Sa
const RAGAS = {
  yaman:       { aroha: [0, 2, 4, 6, 7, 9, 11], vadi: 4 },                 // Kalyan : soir, coucher de soleil
  bhimpalasi:  { aroha: [0, 3, 5, 7, 10], avaroha: [0, 2, 3, 5, 7, 9, 10], vadi: 5 },
  bilawal:     { aroha: [0, 2, 4, 5, 7, 9, 11], vadi: 9 },
  kafi:        { aroha: [0, 2, 3, 5, 7, 9, 10], vadi: 7 },
  pahadi:      { aroha: [0, 2, 4, 7, 9], vadi: 7 },                         // gamme pentatonique des chants populaires
};
// bols : D dha (ge + na), Dh dhin (ge + tin), T tin, N na/ta, G ge, K ka, . silence
const TALAS = {
  teentaal: { mat: 16, bols: 'D Dh Dh D D Dh Dh D D T T N N Dh Dh D' },
  keherwa:  { mat: 8,  bols: 'D G N T N K Dh N' },
  dadra:    { mat: 6,  bols: 'D Dh N D T N' },
};
export const MORCEAUX = [
  { titre: 'Raag Yaman · Sitar & Tabla', raga: 'yaman', tala: 'teentaal', bpm: 92, lead: 'sitar', tanpura: true },
  { titre: 'Bambai Dhol Tasha', raga: 'bilawal', tala: 'keherwa', bpm: 128, lead: 'harmonium', dhol: true },
  { titre: 'Raag Bhimpalasi · Bansuri', raga: 'bhimpalasi', tala: 'teentaal', bpm: 76, lead: 'bansuri', tanpura: true },
  { titre: 'Koli Geet · Dariya Kinare', raga: 'pahadi', tala: 'dadra', bpm: 150, lead: 'shehnai', dholki: true },
  { titre: 'Cutting Chai Lo-fi · Kafi', raga: 'kafi', tala: 'keherwa', bpm: 84, lead: 'sitar', tanpura: true, lofi: true },
];

const hz = (deg, oct = 0) => SA * Math.pow(2, deg / 12 + oct);

export class RadioIndienne {
  constructor(ctx, sortie) {
    this.ctx = ctx; this.out = ctx.createGain(); this.out.gain.value = 0.9; this.out.connect(sortie);
    // une petite réverbération de salle pour tout l'orchestre
    this.rev = ctx.createConvolver(); this.rev.buffer = this.impulsion(2.4); const rg = ctx.createGain(); rg.gain.value = 0.28;
    this.rev.connect(rg); rg.connect(this.out);
    this.bus = ctx.createGain(); this.bus.connect(this.out); this.bus.connect(this.rev);
    this.cordes = new Map();      // tampons de cordes pincées par fréquence de base
    this.bruit = this.tamponBruit(1.0);
    this.m = null; this.tm = 0; this.timer = 0;
  }
  impulsion(sec) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    return b;
  }
  tamponBruit(sec) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  // corde pincée Karplus-Strong, avec le bourdonnement du chevalet (jawari) : une saturation douce de la boucle
  corde(f0, dur, eclat, jawari) {
    const cle = f0.toFixed(1) + eclat + jawari;
    if (this.cordes.has(cle)) return this.cordes.get(cle);
    const c = this.ctx, sr = c.sampleRate, n = Math.floor(sr * dur), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    const P = Math.max(2, Math.round(sr / f0)), buf = new Float32Array(P);
    for (let i = 0; i < P; i++) buf[i] = (Math.random() * 2 - 1) * (eclat + (1 - eclat) * Math.sin(Math.PI * i / P));
    let k = 0, prev = 0;
    for (let i = 0; i < n; i++) {
      const x = buf[k], y = 0.4985 * (x + prev);
      prev = x;
      buf[k] = jawari ? Math.tanh(y * 1.35) / 1.12 : y;
      d[i] = x; k = (k + 1) % P;
    }
    this.cordes.set(cle, b);
    return b;
  }
  // ---- instruments
  pince(t, f, vol, dur, glisse, jawari = true, eclat = 0.6) {
    const c = this.ctx, base = f > 300 ? f / 2 : f, s = c.createBufferSource();
    s.buffer = this.corde(base, Math.min(4.5, dur + 1.2), eclat, jawari);
    s.playbackRate.setValueAtTime(f / base, t);
    if (glisse) s.playbackRate.setTargetAtTime(glisse / base, t + dur * 0.35, dur * 0.18);      // meend : la note glisse vers la suivante
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + dur, 0.25);
    const bp = c.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 2400; bp.gain.value = jawari ? 7 : 2; bp.Q.value = 1.2;
    s.connect(bp); bp.connect(g); g.connect(this.bus);
    s.start(t); s.stop(t + dur + 1.4);
  }
  souffle(t, f, vol, dur, glisse, type) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    const vib = c.createOscillator(), vg = c.createGain();
    vib.frequency.value = type === 'shehnai' ? 6.2 : 5.0; vg.gain.value = f * (type === 'shehnai' ? 0.012 : 0.008);
    vib.connect(vg); vg.connect(o.frequency);
    o.type = type === 'bansuri' ? 'triangle' : 'sawtooth';
    o.frequency.setValueAtTime(f * 0.985, t); o.frequency.setTargetAtTime(f, t, 0.04);
    if (glisse) o.frequency.setTargetAtTime(glisse, t + dur * 0.6, dur * 0.15);
    const flt = c.createBiquadFilter();
    if (type === 'bansuri') { flt.type = 'lowpass'; flt.frequency.value = 2200; } else { flt.type = 'bandpass'; flt.frequency.value = 1500; flt.Q.value = 1.1; }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (type === 'bansuri' ? 0.09 : 0.03)); g.gain.setTargetAtTime(0, t + dur * 0.92, 0.07);
    o.connect(flt); flt.connect(g); g.connect(this.bus);
    if (type === 'bansuri') {      // le souffle dans la flûte
      const n = c.createBufferSource(), ng = c.createGain(), nf = c.createBiquadFilter();
      n.buffer = this.bruit; nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 3; ng.gain.value = vol * 0.25;
      n.connect(nf); nf.connect(ng); ng.connect(g); n.start(t); n.stop(t + dur + 0.2);
    }
    o.start(t); vib.start(t); o.stop(t + dur + 0.4); vib.stop(t + dur + 0.4);
  }
  harmonium(t, fs, vol, dur) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.05); g.gain.setTargetAtTime(0, t + dur, 0.08);
    lp.connect(g); g.connect(this.bus);
    for (const f of fs) for (const dt of [-3, 3]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + dur + 0.4); }
  }
  tanpura(t, dur) {
    // Pa, Sa, Sa, Sa grave : quatre cordes pincées en boucle, longue résonance bourdonnante
    const notes = [hz(7, -1), hz(0), hz(0), hz(0, -1)];
    notes.forEach((f, i) => this.pince(t + i * dur / 4, f, 0.085, dur * 0.9, 0, true, 0.35));
  }
  // percussions : tabla, dhol, tasha
  peau(t, f0, f1, decay, vol, bruit = 0, bf = 2000) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + decay * 0.8);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + decay);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + decay + 0.05);
    if (bruit > 0) {
      const n = c.createBufferSource(), ng = c.createGain(), nf = c.createBiquadFilter();
      n.buffer = this.bruit; nf.type = 'bandpass'; nf.frequency.value = bf; nf.Q.value = 1.6;
      ng.gain.setValueAtTime(bruit, t); ng.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
      n.connect(nf); nf.connect(ng); ng.connect(this.bus); n.start(t, Math.random() * 0.5); n.stop(t + 0.1);
    }
  }
  bol(t, b, k) {
    const ton = SA * 2, v = k;
    if (b === 'D' || b === 'Dh' || b === 'G') this.peau(t, 95, 72, 0.55, 0.42 * v);                       // bayan : la grosse, qui gronde
    if (b === 'D' || b === 'N') this.peau(t, ton, ton * 0.98, 0.32, 0.20 * v, 0.10 * v, 3200);              // na : le bord du dayan, clair
    if (b === 'Dh' || b === 'T') this.peau(t, ton * 1.5, ton * 1.48, 0.22, 0.15 * v, 0.05 * v, 2600);       // tin : centre, sourd
    if (b === 'K') this.peau(t, 180, 160, 0.06, 0.12 * v, 0.12 * v, 1200);                                  // ka : claque sèche
  }
  dhol(t, fort) { this.peau(t, 78, 52, 0.42, fort ? 0.55 : 0.30, 0.10, 500); }
  tasha(t, v) { this.peau(t, 420, 380, 0.08, 0.05 * v, 0.22 * v, 3500); }
  // ---- la mélodie : une marche dans le raga, phrases qui montent puis redescendent et se posent sur Sa ou la note dominante
  phrase(r) {
    const A = r.aroha, D = r.avaroha || r.aroha, n = 4 + Math.floor(Math.random() * 5), out = [];
    let i = Math.floor(Math.random() * A.length), oct = 0, monte = Math.random() < 0.55;
    for (let k = 0; k < n; k++) {
      const gam = monte ? A : D;
      i += monte ? 1 + (Math.random() < 0.25 ? 1 : 0) : -1 - (Math.random() < 0.2 ? 1 : 0);
      if (i >= gam.length) { i -= gam.length; oct++; }
      if (i < 0) { i += gam.length; oct--; }
      if (oct > 1) { oct = 1; monte = false; } if (oct < 0) { oct = 0; monte = true; }
      if (Math.random() < 0.25) monte = !monte;
      out.push({ deg: gam[Math.min(i, gam.length - 1)], oct, long: Math.random() < 0.3 ? 2 : 1 });
    }
    out.push({ deg: Math.random() < 0.6 ? 0 : r.vadi, oct: Math.random() < 0.5 ? 1 : 0, long: 3 });
    return out;
  }
  // ---- lecture
  jouer(i) {
    this.m = MORCEAUX[((i % MORCEAUX.length) + MORCEAUX.length) % MORCEAUX.length];
    this.tm = this.ctx.currentTime + 0.15; this.mat = 0; this.cycle = 0; this.notes = []; this.tNote = this.tm;
    clearInterval(this.timer); this.timer = setInterval(() => this.planifier(), 60);
    return this.m.titre;
  }
  arreter() { clearInterval(this.timer); this.timer = 0; }
  planifier() {
    const c = this.ctx, m = this.m; if (!m) return;
    if (c.state !== 'running') return;
    const T = TALAS[m.tala], bols = T.bols.split(' '), beat = 60 / m.bpm, r = RAGAS[m.raga], horizon = c.currentTime + 0.25;
    if (this.tm < c.currentTime - 1) { this.tm = c.currentTime + 0.05; this.tNote = this.tm; }      // retour de pause : on repart sans rattraper
    while (this.tm < horizon) {
      const t = this.tm, b = bols[this.mat], sam = this.mat === 0, swing = m.lofi ? 0.035 : 0;
      // percussions
      if (m.dhol) { this.dhol(t, this.mat % 4 === 0); if (this.mat % 2 === 1) this.dhol(t + beat * 0.5, false); for (let s = 0; s < 4; s++) this.tasha(t + s * beat / 4, s === 0 ? 1 : 0.6); }
      else if (m.dholki) { this.bol(t, b, 1); if (this.mat % 3 === 2) this.bol(t + beat * 0.5, 'N', 0.6); }
      else { this.bol(t + (this.mat % 2) * swing, b, m.lofi ? 0.75 : 1); if (m.bpm < 100 && Math.random() < 0.35) this.bol(t + beat * 0.5, 'T', 0.45); }
      // bourdon et accompagnement
      if (m.tanpura && this.mat % 8 === 0) this.tanpura(t, beat * 8);
      if (m.dhol && this.mat % 2 === 0) this.harmonium(t, [hz(0, 0), hz(7, 0), hz(r.aroha[2], 1)], 0.035, beat * 1.8);
      if (sam && m.lofi) this.harmonium(t, [hz(0, -1), hz(3, 0), hz(7, 0), hz(10, 0)], 0.018, beat * 8);
      this.mat = (this.mat + 1) % T.mat; if (this.mat === 0) this.cycle++;
      this.tm += beat;
    }
    // la mélodie, en avance sur les percussions ; un premier cycle de tabla seul (alap rythmique)
    while (this.tNote < horizon) {
      if (!this.notes.length) { this.notes = this.phrase(r); this.tNote += beat * (Math.random() < 0.5 ? 1 : 2); continue; }
      const n = this.notes.shift(), suiv = this.notes[0];
      const f = hz(n.deg, n.oct), dur = beat * (m.lead === 'sitar' ? 0.5 : 1) * n.long * (m.bpm > 120 ? 1 : 1.3);
      const gl = suiv && Math.random() < 0.3 ? hz(suiv.deg, suiv.oct) : 0;
      if (this.cycle >= 1) {
        if (m.lead === 'sitar') this.pince(this.tNote, f * 2, m.lofi ? 0.16 : 0.22, dur, gl ? gl * 2 : 0);
        else if (m.lead === 'bansuri') this.souffle(this.tNote, f * 2, 0.10, dur, gl ? gl * 2 : 0, 'bansuri');
        else if (m.lead === 'shehnai') this.souffle(this.tNote, f * 2, 0.06, dur, gl ? gl * 2 : 0, 'shehnai');
        else this.souffle(this.tNote, f * 2, 0.05, dur, 0, 'shehnai');
      }
      this.tNote += dur;
    }
  }
}
