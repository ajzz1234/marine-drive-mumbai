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
  const syncMeteoHoliday = () => {
    const holOn = !window.__holiday || window.__holiday.get();
    mitems.forEach((b, i) => { if (met.modes[i].snow) b.style.display = holOn ? '' : 'none'; });
  };
  syncMeteoHoliday();
  addEventListener('holidaychange', syncMeteoHoliday);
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

  // ---- la radio : les stations de Marine Drive FM, ou votre musique depuis YouTube (lien de vidéo ou de playlist)
  const snd = window.game.sound, rmenu = $('radiomenu'), rbtn = $('radiobtn'), ytbox = $('ytbox');
  const STATIONS = ['Mumbai Nights · Desi Hip-Hop', 'Dhol Trap · Ganpati Drop', 'Chowpatty Dance · Bollywood Club', 'Bhangra Bounce', 'Lo-fi Chai · Marine Drive', 'Low Sun FM · original funk & disco'];
  const ICR = ['headphones', 'celebration', 'nightlife', 'music_note', 'coffee', 'album'];
  const lire = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } };
  let yt = false, coupe = lire('md_musique') === 'off';
  // la musique coupée (le moteur, les chocs et Ajzz restent) ; retenu d'une partie à l'autre
  const bCoupe = document.createElement('button');
  bCoupe.setAttribute('role', 'menuitemcheckbox');
  bCoupe.innerHTML = '<span class="ms"></span><span></span>';
  const majCoupe = () => {
    bCoupe.querySelector('.ms').textContent = coupe ? 'music_off' : 'music_note';
    bCoupe.children[1].textContent = coupe ? 'Music off · tap to turn on' : 'Music on · tap to turn off';
    bCoupe.classList.toggle('sel', coupe); bCoupe.setAttribute('aria-checked', coupe);
    snd.radioOn = !coupe && !yt;
    rbtn.querySelector('.ms').textContent = coupe ? 'music_off' : 'radio';
  };
  bCoupe.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    coupe = !coupe; ecrire('md_musique', coupe ? 'off' : 'on');
    if (coupe) arreterYT(); else { snd.start && snd.start(); snd.radioJoue && snd.radioJoue(snd.radioI || 0); }
    majCoupe(); bulle(coupe ? 'music_off' : 'music_note', coupe ? 'Music off' : 'Music on');
  });
  rmenu.appendChild(bCoupe);
  const rItems = STATIONS.map((nom, i) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'menuitemradio');
    b.innerHTML = `<span class="ms">${ICR[i]}</span><span></span>`;
    b.children[1].textContent = nom;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); arreterYT(); coupe = false; ecrire('md_musique', 'on'); majCoupe(); snd.start && snd.start(); snd.radioJoue(i); rfermer(); });
    rmenu.appendChild(b);
    return b;
  });
  majCoupe();
  const zone = document.createElement('div');
  zone.innerHTML = '<div class="h">Your music · YouTube</div><div class="yt"><input type="url" placeholder="Paste a YouTube song or playlist link" aria-label="YouTube link"><button>Play</button></div><button class="ytskip" type="button">Show YouTube (Skip Ad)</button><button class="ytstop" type="button">Stop YouTube music</button><div class="note">Plays in the background with no video popup; the built-in radio goes quiet.</div>';
  rmenu.appendChild(zone);
  const champ = zone.querySelector('input'), go = zone.querySelector('.yt button'), ytSkipBtn = zone.querySelector('.ytskip'), ytStop = zone.querySelector('.ytstop'), ytPill = $('ytskip');
  let ytPillT = 0;
  champ.value = lire('md_youtube') || '';
  champ.disabled = true;
  champ.addEventListener('pointerdown', (e) => e.stopPropagation());
  champ.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') jouerYT(); });
  go.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); jouerYT(); });
  const montrerYT = () => { if (!yt) return; ytbox.classList.add('show'); clearTimeout(ytPillT); ytPill && ytPill.classList.remove('on'); rfermer(); };
  const cacherYT = () => { ytbox.classList.remove('show'); };
  ytSkipBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); montrerYT(); });
  if (ytPill) ytPill.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); montrerYT(); });
  ytStop.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); arreterYT(); snd.radioJoue && snd.radioJoue(snd.radioI || 0); rmarquer(); });
  function lienYT(u) {
    try {
      const x = new URL(u.trim()), list = x.searchParams.get('list');
      let v = x.searchParams.get('v');
      if (!v && /youtu\.be$/.test(x.hostname)) v = x.pathname.slice(1);
      if (!v && x.pathname.startsWith('/shorts/')) v = x.pathname.split('/')[2];
      if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(x.hostname)) return null;
      if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}&autoplay=1&loop=1`;
      if (v && /^[\w-]{6,20}$/.test(v)) return `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&loop=1&playlist=${v}`;
    } catch (e) { /* pas un lien */ }
    return null;
  }
  function jouerYT() {
    const src = lienYT(champ.value);
    if (!src) { champ.style.borderColor = 'var(--err)'; bulle('error', 'Paste a YouTube video or playlist link'); return; }
    champ.style.borderColor = ''; champ.blur();
    ecrire('md_youtube', champ.value.trim());
    ytbox.querySelector('iframe')?.remove();
    const f = document.createElement('iframe');
    f.src = src; f.allow = 'autoplay; encrypted-media'; f.title = 'Your music'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    ytbox.appendChild(f); ytbox.classList.add('on'); ytbox.classList.remove('show');
    yt = true; coupe = false; ecrire('md_musique', 'on'); majCoupe(); snd.radioOn = false;
    ytStop.classList.add('on'); ytSkipBtn.classList.add('on');
    if (ytPill) { ytPill.classList.add('on'); clearTimeout(ytPillT); ytPillT = setTimeout(() => ytPill.classList.remove('on'), 14000); }
    rItems.forEach(b => b.classList.remove('sel'));
    rfermer(); bulle('smart_display', 'Playing YouTube in background');
  }
  function arreterYT() {
    if (!yt) return;
    ytbox.querySelector('iframe')?.remove(); ytbox.classList.remove('on', 'show');
    clearTimeout(ytPillT); ytPill && ytPill.classList.remove('on');
    yt = false; ytStop.classList.remove('on'); ytSkipBtn.classList.remove('on'); snd.radioOn = !coupe;
  }
  ytbox.querySelector('.barre .hide').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cacherYT(); });
  ytbox.querySelector('.barre .close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); arreterYT(); snd.radioJoue && snd.radioJoue(snd.radioI || 0); });
  const rmarquer = () => rItems.forEach((b, i) => b.classList.toggle('sel', !yt && !coupe && i === snd.radioI));
  const rfermer = () => {
    champ.blur(); champ.disabled = true;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
    rmenu.classList.remove('on'); rbtn.classList.remove('open');
  };
  // le bouton radio ouvre ce menu (au lieu de passer au morceau suivant ; la touche R le fait toujours)
  addEventListener('pointerdown', (e) => {
    if (e.target.closest('#radiobtn')) {
      e.preventDefault(); e.stopPropagation();
      if (rmenu.classList.contains('on')) rfermer();
      else { fermer(); mfermer(); rmarquer(); champ.disabled = false; rmenu.classList.add('on'); rbtn.classList.add('open'); }
    } else if (!e.target.closest('#radiomenu')) {
      rfermer();
      if (!e.target.closest('input') && document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
    }
  }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { rfermer(); cacherYT(); } });

  // ---- Graphics quality setting (High / Medium / Low / Very Low) + local device cache status
  const gfx = window.__gfx, gbtn = $('gfxbtn'), gmenu = $('gfxmenu');
  if (gfx && gbtn && gmenu) {
    gfx.modes.forEach((m, i) => {
      const b = document.createElement('button');
      b.setAttribute('role', 'menuitemradio');
      b.innerHTML = `<span class="ms">${m.icone}</span><span></span>`;
      b.children[1].textContent = m.nom;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); gfx.set(i); gfermer(); });
      gmenu.appendChild(b);
    });
    const gitems = [...gmenu.querySelectorAll('button')];
    // >>> DECEMBER : Separate Christmas & New Year Mode submenu inside Graphics Quality
    const hol = window.__holiday;
    let hBtns = [];
    if (hol) {
      const sep = document.createElement('div');
      sep.className = 'sep';
      gmenu.appendChild(sep);
      const hh = document.createElement('div');
      hh.className = 'h';
      hh.textContent = 'Christmas & New Year';
      gmenu.appendChild(hh);
      const opts = [
        { on: true, icone: 'celebration', nom: 'Christmas & New Year' },
        { on: false, icone: 'wb_sunny', nom: 'Off · Normal Mode' },
      ];
      hBtns = opts.map((o) => {
        const b = document.createElement('button');
        b.setAttribute('role', 'menuitemradio');
        b.innerHTML = `<span class="ms">${o.icone}</span><span></span>`;
        b.children[1].textContent = o.nom;
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation();
          hol.set(o.on, o.on);
          gfermer();
          bulle(o.icone, o.on ? 'Christmas & New Year mode on' : 'Normal mode · holiday effects off');
        });
        gmenu.appendChild(b);
        return b;
      });
    }
    const hmarquer = () => {
      if (!hol || !hBtns.length) return;
      const on = hol.get();
      hBtns[0].classList.toggle('sel', on); hBtns[0].setAttribute('aria-checked', on);
      hBtns[1].classList.toggle('sel', !on); hBtns[1].setAttribute('aria-checked', !on);
    };
    addEventListener('holidaychange', hmarquer);
    // <<< DECEMBER
    const gmarquer = () => {
      gitems.forEach((b, i) => { b.classList.toggle('sel', i === gfx.get()); b.setAttribute('aria-checked', i === gfx.get()); });
      gbtn.querySelector('.ms').textContent = gfx.modes[gfx.get()].icone;
      hmarquer();
    };
    const gfermer = () => { gmenu.classList.remove('on'); gbtn.classList.remove('open'); };
    gmarquer();
    gbtn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (gmenu.classList.contains('on')) gfermer();
      else { fermer(); mfermer(); rfermer(); gmarquer(); gmenu.classList.add('on'); gbtn.classList.add('open'); }
    });
    addEventListener('pointerdown', (e) => { if (!e.target.closest('#gfxmenu, #gfxbtn')) gfermer(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') gfermer(); });
    const gstat = document.createElement('div');
    gstat.id = 'gfxstatus';
    gstat.style.cssText = 'padding:8px 14px 4px;font:600 11px/1.3 var(--font);color:#9ef09e;opacity:.9;';
    const majCache = () => {
      const c = window.__localCache;
      gstat.textContent = c ? `Saved on device: ${c.cached}/${c.total} files` : 'Caching game assets locally…';
    };
    majCache();
    addEventListener('localcache', majCache);
    gmenu.appendChild(gstat);
    addEventListener('gfxchange', (e) => { gmarquer(); bulle(gfx.modes[e.detail.i].icone, `${e.detail.nom} graphics`); });
  }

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
