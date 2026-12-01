// MUMBAI : interface Material 3 Expressive. Menu des vues de caméra, bulle d'information, compteur de vitesse,
// raccourcis clavier en touches dessinées. Ne touche pas à la logique du jeu : lit window.game et window.__cam.

const ICONS = { 'Chase': 'directions_car', 'Far chase': 'zoom_out_map', 'Low chase': 'swipe_down', 'Bonnet': 'visibility',
  'Bumper': 'speed', 'Cinematic': 'movie', 'Drone': 'flight', 'Explore': '360' };
const $ = (id) => document.getElementById(id);

function pret(f) { if (window.__cam && window.game) f(); else setTimeout(() => pret(f), 100); }

pret(() => {
  const cam = window.__cam, btn = $('cambtn'), menu = $('cammenu'), snack = $('snack');
  const hud = new URLSearchParams(location.search).get('hud') !== '0';
  if (!hud) { $('bar').style.display = 'none'; $('speedo').style.display = 'none'; return; }

  // ---- menu des vues
  cam.modes.forEach((m, i) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'menuitemradio');
    b.innerHTML = `<span class="ms">${ICONS[m.nom] || 'videocam'}</span><span></span>${i === 0 ? '<kbd>V</kbd>' : ''}`;
    b.children[1].textContent = m.nom;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cam.set(i); fermer(); });
    menu.appendChild(b);
  });
  const items = [...menu.querySelectorAll('button')];
  const marquer = () => items.forEach((b, i) => { b.classList.toggle('sel', i === cam.get()); b.setAttribute('aria-checked', i === cam.get()); });
  marquer();
  const ouvrir = () => { marquer(); menu.classList.add('on'); btn.classList.add('open'); };
  const fermer = () => { menu.classList.remove('on'); btn.classList.remove('open'); };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); menu.classList.contains('on') ? fermer() : ouvrir(); });
  addEventListener('pointerdown', (e) => { if (!e.target.closest('#cammenu, #cambtn')) fermer(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') fermer(); });

  // ---- bulle : vue choisie
  let tS = 0;
  const bulle = (icone, texte) => {
    snack.querySelector('.ms').textContent = icone; snack.querySelector('.tx').textContent = texte;
    snack.classList.add('on'); clearTimeout(tS); tS = setTimeout(() => snack.classList.remove('on'), texte.length > 30 ? 3500 : 1500);
  };
  addEventListener('camchange', (e) => {
    marquer();
    const nom = e.detail.nom;
    btn.querySelector('.ms').textContent = ICONS[nom] || 'videocam';
    bulle(ICONS[nom] || 'videocam', nom === 'Explore' ? 'Explore · drag to look · scroll to zoom' : nom + ' camera');
  });
  // le mode crash a son propre bouton : une bulle quand il change
  const cb = $('crashbtn');
  new MutationObserver(() => bulle(cb.classList.contains('on') ? 'car_crash' : 'directions_car', cb.classList.contains('on') ? 'Crash mode on' : 'Calm drive')).observe(cb, { attributes: true, attributeFilter: ['class'] });

  // ---- météo et heure : menu, touche T, pluie sur l'objectif, éclairs
  const met = window.__meteo, mbtn = $('meteobtn'), mmenu = $('meteomenu');
  met.modes.forEach((m, i) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'menuitemradio');
    b.innerHTML = `<span class="ms">${m.icone}</span><span></span>${i === 0 ? '<kbd>T</kbd>' : ''}`;
    b.children[1].textContent = m.nom;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); met.set(i); mfermer(); });
    mmenu.appendChild(b);
  });
  const mitems = [...mmenu.querySelectorAll('button')];
  const mmarquer = () => { mitems.forEach((b, i) => { b.classList.toggle('sel', i === met.get()); b.setAttribute('aria-checked', i === met.get()); }); mbtn.querySelector('.ms').textContent = met.modes[met.get()].icone; };
  mmarquer();
  const mfermer = () => { mmenu.classList.remove('on'); mbtn.classList.remove('open'); };
  mbtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (mmenu.classList.contains('on')) mfermer(); else { fermer(); mmarquer(); mmenu.classList.add('on'); mbtn.classList.add('open'); } });
  btn.addEventListener('pointerdown', () => mfermer());
  addEventListener('pointerdown', (e) => { if (!e.target.closest('#meteomenu, #meteobtn')) mfermer(); });
  addEventListener('keydown', (e) => { if ((e.key === 't' || e.key === 'T') && !e.repeat) met.set(met.get() + 1); if (e.key === 'Escape') mfermer(); });
  addEventListener('meteochange', (e) => { mmarquer(); bulle(met.modes[e.detail.i].icone, e.detail.nom); });
  // la pluie : des traînées obliques, et des gouttes qui glissent sur l'objectif
  const pc = $('pluie'), px = pc.getContext('2d'), traits = [], gouttes = [];
  let niv = 0;
  const flash = $('eclair');
  addEventListener('eclair', (e) => { flash.style.transition = 'none'; flash.style.opacity = String(0.55 * e.detail.force); requestAnimationFrame(() => { flash.style.transition = 'opacity .7s ease-out'; flash.style.opacity = '0'; }); });
  const pluie = () => {
    const cible = met.modes[met.get()].atmo[2];
    niv += (cible - niv) * 0.02;
    const W = pc.clientWidth, H = pc.clientHeight;
    if (pc.width !== W || pc.height !== H) { pc.width = W; pc.height = H; }
    px.clearRect(0, 0, W, H);
    if (niv > 0.01) {
      const n = Math.floor(niv * 420);
      while (traits.length < n) traits.push({ x: Math.random() * W, y: Math.random() * H, l: 18 + Math.random() * 40, v: 900 + Math.random() * 700 });
      traits.length = Math.min(traits.length, n);
      px.strokeStyle = 'rgba(210, 220, 235, 0.32)'; px.lineWidth = 1;
      px.beginPath();
      for (const t of traits) { t.y += t.v / 60; t.x -= t.v / 60 * 0.18; if (t.y > H) { t.y = -t.l; t.x = Math.random() * W * 1.2; } px.moveTo(t.x, t.y); px.lineTo(t.x + t.l * 0.18, t.y - t.l); }
      px.stroke();
      if (Math.random() < niv * 0.35 && gouttes.length < 60) gouttes.push({ x: Math.random() * W, y: Math.random() * H * 0.8, r: 2 + Math.random() * 5, v: 0, vie: 1 });
      for (let i = gouttes.length - 1; i >= 0; i--) {
        const g = gouttes[i];
        g.v += Math.random() < 0.05 ? 0.6 : 0; g.y += g.v; g.vie -= 0.004;
        if (g.vie <= 0 || g.y > H) { gouttes.splice(i, 1); continue; }
        const gr = px.createRadialGradient(g.x - g.r * 0.3, g.y - g.r * 0.3, 0, g.x, g.y, g.r);
        gr.addColorStop(0, `rgba(255,255,255,${0.35 * g.vie})`); gr.addColorStop(1, `rgba(180,190,205,${0.12 * g.vie})`);
        px.fillStyle = gr; px.beginPath(); px.arc(g.x, g.y, g.r, 0, 6.283); px.fill();
      }
    } else { traits.length = 0; gouttes.length = 0; }
    requestAnimationFrame(pluie);
  };
  pluie();

  // ---- la surprise : Ganpati Visarjan
  const gulal = $('gulal'), ban = $('banner');
  let tB = 0;
  const banniere = (icone, titre, sous, ms) => {
    ban.querySelector('.ms').textContent = icone; ban.querySelector('.tx').textContent = titre; ban.querySelector('small').textContent = sous;
    ban.classList.add('on'); clearTimeout(tB); tB = setTimeout(() => ban.classList.remove('on'), ms);
  };
  addEventListener('visarjan', (e) => {
    const k = e.detail.etat;
    if (k === 'debut') { gulal.classList.add('on'); banniere('celebration', 'GANPATI BAPPA MORYA!', 'Visarjan procession ahead · stop for a blessing', 4200); }
    if (k === 'ashirwad') banniere('volunteer_activism', "BAPPA'S BLESSING", 'You stopped for the procession · +5,000', 3600);
    if (k === 'fin') { gulal.classList.remove('on'); }
  });

  // ---- raccourcis : touches dessinées
  const hint = $('hint');
  const txt = hint.textContent;
  if (txt && !/phone|finger|swipe/i.test(txt)) {
    const R = [['←→', 'steer'], ['↑', 'drive'], ['Space', 'brake'], ['V', 'camera'], ['T', 'weather'], ['C', 'crash mode'], ['R', 'radio'], ['L', 'top 100']];
    hint.innerHTML = R.map(([k, t]) => `<span class="k"><kbd>${k}</kbd>${t}</span>`).join('');
  }

  // ---- compteur de vitesse
  const sp = $('speedo'), val = sp.querySelector('.val'), num = sp.querySelector('b');
  let shown = -1;
  sp.classList.add('on');
  const tick = () => {
    const p = window.game.world.p, kmh = Math.round(Math.abs(p.v || 0) * 3.6);
    if (kmh !== shown) {
      shown = kmh; num.textContent = kmh;
      val.setAttribute('stroke-dasharray', `${Math.min(75, kmh / 180 * 75).toFixed(1)} 100`);
      sp.classList.toggle('fast', kmh > 120);
    }
    requestAnimationFrame(tick);
  };
  tick();
});
