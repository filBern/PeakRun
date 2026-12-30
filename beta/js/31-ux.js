/* PeakRun · Revue UX
   1. La connexion devient une pastille dans l'en-tête qui ouvre une feuille (le gros bloc seulement à la première visite).
   2. Les boutons qui demandent un appareil restent actifs : sans appareil, ils ouvrent la feuille de connexion.
   3. Course libre : tracé, distance, lancer ; le reste sous « Options ».
   4. Carte de saison : légende repliée.
   7. Trois onglets stables ; Journal et Réglages dans l'en-tête. */
(function () {
  // ---------- 1. feuille de connexion ----------
  const first = () => false; // les appareils se jumellent toujours depuis le bouton de l'en-tête
  let sheet = null;
  function connSheet() {
    if (sheet) return sheet;
    sheet = document.createElement('div'); sheet.id = 'connSheet'; sheet.className = 'sheet hide';
    sheet.innerHTML = '<div class="sheetBox connBox"><div class="connTop"><b>Jumeler un appareil</b><button id="connClose" aria-label="Fermer">✕</button></div><div id="connSlot"></div><div class="row connDoneRow"><button class="primary" id="connDone">Terminé</button></div></div>';
    document.body.appendChild(sheet);
    sheet.addEventListener('click', e => { if (e.target === sheet) closeConn(); });
    $('connClose').onclick = closeConn; $('connDone').onclick = closeConn;
    return sheet;
  }
  const PARTS = ['notice', 'connectCard', 'setupBar'];
  function placeConn() {
    const inline = first() && !ctl.ready, slot = connSheet().querySelector('#connSlot'), anchor = $('tabs');
    document.body.classList.toggle('connInline', inline);
    if (inline) { let after = anchor; PARTS.forEach(id => { const el = $(id); if (el && el.parentNode === slot) { after.after(el); } if (el) after = el; }); }
    else PARTS.forEach(id => { const el = $(id); if (el && el.parentNode !== slot) slot.appendChild(el); });
  }
  window.openConn = function () { placeConn(); if (document.body.classList.contains('connInline')) { const c = $('connectCard'); if (c) { c.classList.remove('hide'); c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; } const c = $('connectCard'); if (c) c.classList.remove('hide'); connSheet().classList.remove('hide'); };
  let wasReady = false;
  function closeConn() { if (sheet) sheet.classList.add('hide'); }
  // pastille d'état dans l'en-tête
  function pill() {
    let b = $('connPill'); const st = $('status'); if (!st) return;
    if (!b) { b = document.createElement('button'); b.id = 'connPill'; b.className = 'pill'; st.after(b); b.onclick = openConn; st.style.cursor = 'pointer'; st.onclick = openConn; }
    const on = !!ctl.ready; b.innerHTML = on ? 'Mes appareils' : 'Jumeler<span class="pilLong">&nbsp;un appareil</span>'; b.classList.toggle('primaryPill', !on);
    st.title = 'Appareils';
  }
  extend('setStatus', 'pastille de connexion à jour', function (next, ...a) {
    const r = next(...a);
    safe(() => {
      pill();
      if (ctl.ready) {
        const fresh = !wasReady; wasReady = true; store.set('connSeen', true); placeConn(); refreshNeed();
        // la fenêtre reste ouverte : le coureur peut jumeler sa ceinture cardio tout de suite (sauf en démo)
        if (fresh && !(typeof isDemo === 'function' && isDemo())) {
          const c = $('connectCard'); if (c) c.classList.add('hide');
          connSheet().classList.remove('hide');
          if (typeof HR === 'undefined' || !HR || !HR.dev) { const hb = $('sbHrBtn'); if (hb) { hb.classList.add('primary'); setTimeout(() => hb.classList.remove('primary'), 8000); } }
          toast('Appareil jumelé. Tu peux aussi jumeler ta ceinture cardio, puis toucher Terminé.', 5000);
        } else if (fresh) closeConn();
      } else wasReady = false;
    });
    return r;
  });

  // ---------- 2. boutons actifs sans appareil ----------
  const NEED = ['btnFree', 'btnRandom', 'btnPacer', 'btnLeague', 'btnCotw', 'crCampGo', 'btnBikeRace', 'btnBikeGo'];
  function refreshNeed() {
    NEED.forEach(id => { const b = $(id); if (!b) return; if (!ctl.ready) { if (b.disabled && !run.w && !race.active) { b.disabled = false; b.classList.add('needConn'); } } else if (b.classList.contains('needConn')) b.classList.remove('needConn'); });
    document.querySelectorAll('[data-mstart],.repGo,[data-cmgo],#cmGo').forEach(b => { if (!ctl.ready) b.classList.add('needConn'); else b.classList.remove('needConn'); });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.needConn'); if (!b || ctl.ready) return;
    if (b.matches('[data-mstart]')) return; // la muscu se fait sans appareil
    e.preventDefault(); e.stopImmediatePropagation();
    toast('Jumelle ton tapis ou essaie la démo pour lancer.', 3500); openConn();
  }, true);

  // ---------- 3. Course libre : options repliées ----------
  function freeOptions() {
    const sel = $('frRoute'); if (!sel) return; const card = sel.closest('.card'); if (!card || card.querySelector('.frOpt')) return;
    const keep = new Set([sel.closest('.card > div'), $('frDist') && $('frDist').closest('.card > div'), $('btnFree') && $('btnFree').closest('.card > div'), $('btnRandom') && $('btnRandom').closest('.card > div')]);
    const opt = document.createElement('details'); opt.className = 'frOpt full'; opt.innerHTML = '<summary>Options <span class="stats">peloton, échauffement, fantôme, météo, circuit, format, pilote</span></summary><div class="set"></div>';
    const inner = opt.querySelector('.set');
    [...card.children].forEach(ch => { if (!keep.has(ch)) inner.appendChild(ch); });
    const d = $('frDist') && $('frDist').closest('.card > div'); (d || sel.closest('.card > div')).after(opt);
  }
  extend('renderRaces', 'Course libre : options repliées ; boutons actifs', function (next) { const r = next(); safe(freeOptions); safe(refreshNeed); return r; });

  // ---------- 4. carte : légende et explications repliées ----------
  const foldMap = h => {
    if (typeof h !== 'string') return h;
    let why = ''; h = h.replace(/<div class="stats"[^>]*>(Tes stats viennent[\s\S]*?)<\/div>/, (m, t) => { why = `<p class="stats" style="margin-top:8px">${t}</p>`; return ''; });
    return h.replace(/<div class="cmLeg">/, '<details class="cmLegD"><summary>Légende de la carte</summary><div class="cmLeg">').replace(/(<div class="cmLeg">[\s\S]*?<\/div>)/, '$1' + why + '</details>');
  };
  extend('crMapHTML', 'légende repliée', function (next, ...a) { return foldMap(next(...a)); });

  // ---------- 7. trois onglets ; Journal et Réglages dans l'en-tête ----------
  function headerNav() {
    const prof = $('btnProf'); if (!prof || $('hdHist')) return;
    const mk = (id, t, lab, tab) => { const b = document.createElement('button'); b.id = id; b.className = 'pill hdBtn'; b.innerHTML = t; b.title = lab; b.setAttribute('aria-label', lab); b.onclick = () => goTab(tab); return b; };
    const ic = d => '<svg class="prFlatIcon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + '</svg>';
    prof.before(mk('hdHist', ic('<path d="M5 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2V6a2 2 0 0 1 1-2Zm-1 13h16M8 8h8"/>') + '<span>Journal</span>', 'Journal', 'hist'));
    prof.before(mk('hdSet', ic('<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="white"/><circle cx="15" cy="17" r="2.5" fill="white"/>') + '<span>Réglages</span>', 'Réglages', 'set'));
    const more = document.querySelector('#tabs [data-pr-more]'); if (more) more.remove();
  }
  extend('goTab', 'en-tête : Journal et Réglages', function (next, t) {
    const r = next(t);
    safe(() => { const nav = $('tabs'); if (nav) nav.classList.remove('pr-more-open'); ['hdHist', 'hdSet'].forEach(id => { const b = $(id); if (b) b.classList.toggle('on', (id === 'hdHist' && t === 'hist') || (id === 'hdSet' && t === 'set')); }); refreshNeed(); });
    return r;
  });
  extend('renderList', 'répertoire : boutons actifs', function (next) { const r = next(); safe(refreshNeed); return r; });
  if (typeof renderMus === 'function') extend('renderMus', 'boutons', function (next) { const r = next(); safe(refreshNeed); return r; });

  // ---------- cardio bien visible pendant la séance ----------
  function hrTile() {
    const t = $('mHR'); if (!t) return;
    const on = !!HR.dev, bpm = HR.bpm || 0;
    $('vHR').textContent = bpm ? bpm : '–';
    $('vHRsub').textContent = bpm ? '' : on ? 'en attente du pouls' : 'Jumeler la ceinture';
    t.classList.toggle('off', !on && !bpm); t.classList.toggle('live', !!bpm);
    t.onclick = () => { if (!HR.dev) safe(connectHR); };
  }
  if (typeof paintHR === 'function') extend('paintHR', 'tuile cardio dans la séance', function (next) { const r = next(); safe(hrTile); return r; });
  safe(hrTile);
  // ---------- effacer toutes ses données ----------
  const wipe = $('btnWipe'); if (wipe) wipe.onclick = async () => {
    if (run.w || race.active) return toast('Termine la séance avant d\'effacer.');
    if (!confirm(T('Effacer TOUTES les données de PeakRun sur cet appareil (profils, séances, carrière, réglages) ?\nFais une sauvegarde avant si tu veux les garder. Impossible d\'annuler.'))) return;
    try { Object.keys(localStorage).filter(k => k.startsWith('tapis.')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    try { if (window.caches) for (const k of await caches.keys()) if (k.startsWith('peakrun')) await caches.delete(k); } catch (e) {}
    try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
    toast('Données effacées. Rechargement…'); setTimeout(() => location.reload(), 800);
  };
  // ---------- accessibilité : chaque champ reçoit le nom de son étiquette ----------
  window.a11yLabels = function (root) {
    (root || document).querySelectorAll('select,input:not([type=hidden]),textarea').forEach(el => {
      if ((el.labels && el.labels.length) || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return;
      let lab = el.previousElementSibling; while (lab && lab.tagName !== 'LABEL' && !(lab.tagName === 'DIV' && lab.classList.contains('l'))) lab = lab.previousElementSibling;
      if (!lab && el.parentElement) lab = el.parentElement.querySelector('label');
      const txt = (lab && lab.textContent.trim()) || el.placeholder || el.title || el.name || '';
      if (txt) el.setAttribute('aria-label', txt.replace(/\s+/g, ' ').slice(0, 80));
    });
  };
  extend('goTab', 'champs nommés', function (next, t) { const r = next(t); setTimeout(() => safe(a11yLabels), 0); return r; });
  safe(a11yLabels);
  // ---------- pied de page : signaler un problème avec les infos techniques déjà remplies ----------
  function footInfo() {
    const lm = new Date(document.lastModified), ver = typeof PEAKRUN_VERSION === 'string' ? PEAKRUN_VERSION : isNaN(lm) ? '?' : 'du ' + lm.toLocaleDateString('fr-CA'), beta = /\/beta\//.test(location.pathname);
    const fv = $('fVer'); if (fv) fv.textContent = 'PeakRun ' + (PRO ? 'Program ' : 'Career ') + (beta ? (typeof LANG !== 'undefined' && LANG === 'en' ? 'beta ' : 'bêta ') : '') + ver;
    const b = $('fbBug'); if (!b) return;
    b.onclick = () => {
      const errs = (typeof ERRS !== 'undefined' ? ERRS : []).slice(-8).map(l => l.replace(/https?:\/\/\S+/g, '…')).join('\n');
      const info = ['Version : ' + APP + ' ' + (beta ? 'bêta ' : '') + ver, 'Navigateur : ' + navigator.userAgent, 'Écran : ' + screen.width + '×' + screen.height + ' (fenêtre ' + innerWidth + '×' + innerHeight + ')',
        'Bluetooth web : ' + (navigator.bluetooth ? 'oui' : 'non'), 'Appareil jumelé : ' + (ctl.ready ? (isDemo() ? 'démo' : 'oui') : 'non'), 'Onglet : ' + (document.querySelector('main>section:not(.hide)') || {}).id,
        errs ? 'Dernières erreurs :\n' + errs : 'Aucune erreur notée'].join('\n');
      b.href = 'https://github.com/filBern/PeakRun/issues/new?template=probleme.yml&infos=' + encodeURIComponent(info.slice(0, 3000));
    };
  }
  safe(footInfo);

  // ---------- chaque son a son message à l'écran (séances) ----------
  // Avec le réglage « sons » (par défaut), les annonces deviennent des bips : on affiche aussi le texte, en gros.
  const KIND = t => { const s = String(t).toLowerCase();
    if (/^[123]\.?$/.test(s)) return ['n', ''];
    if (/^go\b|^c'est parti|départ|on repart|repartir/.test(s)) return ['go', '▶'];
    if (/bravo|record|arrivée|terminé|victoire|badge|gagn|podium/.test(s)) return ['win', '★'];
    if (/ravito|boire|gorgée|attention|éliminé|dernier|pouls (est )?haut|trop|au-dessus/.test(s)) return ['warn', '!'];
    if (/récup|ralent|repos|marche|descente|plus lent|on relâche/.test(s)) return ['down', '▼'];
    if (/sprint|accél|plus rapide|côte|monte|effort|répétition|on pousse|pente/.test(s)) return ['up', '▲'];
    return ['info', 'i']; };
  let cueT = 0;
  window.showCue = function (txt, kind) {
    if (!txt || !(run.w || race.active)) return;
    let el = $('cueBan'); if (!el) { el = document.createElement('div'); el.id = 'cueBan'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'assertive'); document.body.appendChild(el); }
    const [k, ic] = kind ? [kind, ''] : KIND(txt);
    el.className = 'cue-' + k + ' on'; el.innerHTML = (ic ? '<span class="cueIc">' + ic + '</span>' : '') + '<span class="cueTx"></span>'; el.querySelector('.cueTx').textContent = txt;
    clearTimeout(cueT); cueT = setTimeout(() => el.classList.remove('on'), k === 'n' ? 900 : 5000);
  };
  const say0 = Voice.say.bind(Voice);
  Voice.say = function (txt, urgent) { safe(() => { if (!race.active) showCue(txt); }); return say0(txt, urgent); }; // la course a déjà ses bannières
  if (typeof beep === 'function') extend('beep', 'le bip du changement de segment s\'affiche', function (next, ...a) {
    safe(() => { if (run.w && !race.active) { const n = curSeg(); if (n) showCue('Segment suivant : ' + (n.n || 'segment ' + (run.idx + 1)) + ' · ' + fmt1(toDisp(segSpeed(n))) + ' ' + uS() + ' · ' + fmt1(segInc(n)) + ' %', 'seg'); } });
    return next(...a);
  });
  safe(headerNav); safe(pill); safe(placeConn); safe(() => { renderRaces(); renderList(); }); safe(refreshNeed);
})();
