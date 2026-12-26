/* PeakRun · Manette, télécommande et clavier
   Pendant une séance ou une course, une manette de jeu Bluetooth, une télécommande « tourne-page », un clavier
   ou une manette faite maison (ESP32 en clavier Bluetooth) pilotent le tapis sans toucher l'écran.
   Chaque action clique sur le bouton correspondant de l'écran : mêmes règles et mêmes sécurités qu'au doigt. */
(function () {
  const KEYS = {
    plus: ['ArrowUp', 'PageUp', '+', '=', 'w', 'W'],
    minus: ['ArrowDown', 'PageDown', '-', '_', 's', 'S'],
    incUp: ['ArrowRight', 'd', 'D', ']'],
    incDown: ['ArrowLeft', 'a', 'A', '['],
    pause: [' ', 'p', 'P', 'k', 'K', 'MediaPlayPause'],
    next: ['Enter', 'n', 'N', 'MediaTrackNext'],
    stop: ['Escape', 'x', 'X', 'MediaStop'],
    attack: ['q', 'Q', 'z', 'Z']
  };
  const LAB = { plus: 'Vitesse +', minus: 'Vitesse −', incUp: 'Inclinaison +', incDown: 'Inclinaison −', pause: 'Pause / reprise', next: 'Segment suivant', stop: 'STOP', attack: 'Attaque' };
  const vis = id => { const b = $(id); return b && !b.disabled && b.offsetParent !== null ? b : null; };
  const BTN = {
    plus: ['aPlus', 'aWPlus', 'spUp'], minus: ['aMinus', 'aWMinus', 'spDown'], incUp: ['inUp'], incDown: ['inDown'],
    pause: ['aPause', 'aWPause', 'btnPause'], next: ['aWSkip', 'btnSkip'], stop: ['aWStop', 'btnStop', 'aPause'], attack: ['aAtk']
  };
  function act(a, src) {
    let last = $('padLast'); if (last) last.textContent = (src || '') + ' → ' + (LAB[a] || 'aucune action');
    if (!(run.w || race.active) || document.body.classList.contains('castScreen')) return false;
    const b = (BTN[a] || []).map(vis).find(Boolean); if (!b) return false;
    b.click();
    if (typeof showCue === 'function' && a !== 'plus' && a !== 'minus' && a !== 'incUp' && a !== 'incDown') showCue(LAB[a], a === 'stop' ? 'warn' : 'info');
    return true;
  }
  // Boutons associés par le joueur (n'importe quelle touche, même celles d'un petit clavier à 3 boutons)
  const MAP = () => store.get('padMap', {}) || {};
  const keyName = e => e.key === ' ' ? 'Espace' : (e.key && e.key !== 'Unidentified' ? e.key : e.code || 'touche ' + e.keyCode);
  const keyAct = e => { const m = MAP(), n = keyName(e); if (m[n]) return m[n]; return Object.keys(KEYS).find(a => KEYS[a].includes(e.key)); };
  let learn = null, held = null;
  document.addEventListener('keydown', e => {
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName))) return;
    if (learn) { e.preventDefault(); if (e.key === 'Tab') return; const m = MAP(), n = keyName(e); Object.keys(m).forEach(k => { if (m[k] === learn) delete m[k]; }); m[n] = learn; store.set('padMap', m); learn = null; safe(paintMap); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const a = keyAct(e), src = 'Touche « ' + keyName(e) + ' »';
    if (!a) { const l = $('padLast'); if (l) l.textContent = src + ' → aucune action'; return; }
    // Pause : appui court = pause ; appui long (1,5 s) = STOP. Utile avec une télécommande de 2 ou 3 boutons.
    if (a === 'pause') { e.preventDefault(); if (!e.repeat && !held) held = { k: keyName(e), t: performance.now(), done: false };
      if (held && !held.done && performance.now() - held.t >= 1500) { held.done = true; act('stop', src + ' (long)'); } return; }
    if (e.repeat && (a === 'next' || a === 'stop' || a === 'attack')) return;
    if (act(a, src)) e.preventDefault();
  });
  document.addEventListener('keyup', e => {
    if (!held || keyName(e) !== held.k) return; const h = held; held = null;
    if (h.done) return; if (performance.now() - h.t >= 1500) act('stop', 'Touche « ' + h.k + ' » (long)'); else act('pause', 'Touche « ' + h.k + ' »');
  });
  setInterval(() => { if (held && !held.done && performance.now() - held.t >= 1500) { held.done = true; act('stop', 'Touche « ' + held.k + ' » (long)'); } }, 200);
  function paintMap() {
    const box = $('padMap'); if (!box) return; const m = MAP();
    box.innerHTML = ['plus', 'minus', 'pause', 'incUp', 'incDown', 'next'].map(a => { const k = Object.keys(m).find(x => m[x] === a);
      return `<div class="pmRow"><span>${LAB[a]}${a === 'pause' ? ' <small>(appui long : STOP)</small>' : ''}</span><kbd>${k ? esc(k) : 'par défaut'}</kbd><button data-learn="${a}">${learn === a ? 'Appuie sur le bouton…' : 'Associer'}</button></div>`; }).join('') +
      `<div class="row" style="margin-top:8px"><button id="pmReset">Revenir aux touches par défaut</button></div>`;
    box.querySelectorAll('[data-learn]').forEach(b => b.onclick = () => { learn = learn === b.dataset.learn ? null : b.dataset.learn; paintMap(); });
    $('pmReset').onclick = () => { store.set('padMap', {}); learn = null; paintMap(); };
  }
  // Manettes de jeu (Gamepad API) : A pause, B STOP, croix vitesse et inclinaison, R1 segment suivant, L1 attaque
  const PAD = { 0: 'pause', 9: 'pause', 1: 'stop', 12: 'plus', 13: 'minus', 15: 'incUp', 14: 'incDown', 5: 'next', 4: 'attack' };
  const prev = {}; let raf = 0;
  function poll() {
    raf = 0; const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; if (!pads.length) return;
    for (const g of pads) {
      g.buttons.forEach((b, i) => { const k = g.index + ':' + i, on = b.pressed; if (on && !prev[k]) { const a = PAD[i]; act(a, 'Manette, bouton ' + i); if (!a) { const l = $('padLast'); if (l) l.textContent = 'Manette, bouton ' + i + ' → aucune action'; } } prev[k] = on; });
      const ax = g.axes || [], y = ax[1] || 0, x = ax[0] || 0, ky = g.index + ':y', kx = g.index + ':x'; // joystick gauche aussi
      const dy = y < -0.7 ? 'plus' : y > 0.7 ? 'minus' : null, dx = x > 0.7 ? 'incUp' : x < -0.7 ? 'incDown' : null;
      if (dy && prev[ky] !== dy) act(dy, 'Manette, joystick'); prev[ky] = dy; if (dx && prev[kx] !== dx) act(dx, 'Manette, joystick'); prev[kx] = dx;
    }
    raf = requestAnimationFrame(poll);
  }
  window.addEventListener('gamepadconnected', e => { toast('🎮 Manette reconnue : ' + (e.gamepad.id || '').slice(0, 40), 3500); const s = $('padSt'); if (s) s.textContent = 'Manette reconnue : ' + (e.gamepad.id || '').slice(0, 50); if (!raf) raf = requestAnimationFrame(poll); });
  window.addEventListener('gamepaddisconnected', () => { const s = $('padSt'); if (s) s.textContent = 'Aucune manette de jeu détectée (un clavier ou un tourne-page fonctionne quand même).'; });

  // Réglages : carte d'aide et zone d'essai (affiche ce que la télécommande envoie)
  function card() {
    const sec = $('t-set'); if (!sec || $('padCard')) return;
    const h = document.createElement('h2'); h.textContent = 'Manette et télécommande';
    const c = document.createElement('div'); c.className = 'card'; c.id = 'padCard';
    const rows = Object.keys(LAB).map(a => `<tr><td>${LAB[a]}</td><td>${KEYS[a].filter(k => k.length > 1 || /[^A-Z]/.test(k)).slice(0, 3).map(k => '<kbd>' + (k === ' ' ? 'Espace' : k) + '</kbd>').join(' ')}</td><td>${Object.keys(PAD).filter(i => PAD[i] === a).map(i => ({ 0: 'A', 1: 'B', 4: 'L1', 5: 'R1', 9: 'Start', 12: 'Haut', 13: 'Bas', 14: 'Gauche', 15: 'Droite' })[i]).join(', ')}</td></tr>`).join('');
    c.innerHTML = `<p class="stats">Pendant une séance ou une course, une manette de jeu Bluetooth, une télécommande « tourne-page », un clavier ou une manette faite maison (ESP32 en clavier Bluetooth) pilotent le tapis sans toucher l'écran. Jumelle-la d'abord dans les réglages Bluetooth de l'iPad.</p>
      <table class="padTab"><thead><tr><th>Action</th><th>Clavier / télécommande</th><th>Manette de jeu</th></tr></thead><tbody>${rows}</tbody></table>
      <h3 class="pmH">Associer les boutons de ta télécommande</h3>
      <p class="stats">Une télécommande de 2 ou 3 boutons suffit : vitesse +, vitesse − et pause. Touche « Associer », puis appuie sur le bouton de ta télécommande. Garder le bouton de pause enfoncé 1,5 seconde fait STOP.</p>
      <div id="padMap"></div>
      <div class="padTest"><b>Essai</b> : appuie sur un bouton de ta télécommande. <span id="padLast" aria-live="polite">en attente…</span></div>
      <p class="stats" id="padSt">Aucune manette de jeu détectée (un clavier ou un tourne-page fonctionne quand même).</p>`;
    sec.append(h, c); safe(paintMap);
  }
  extend('goTab', 'Réglages : carte manette', function (next, t) { const r = next(t); if (t === 'set') safe(card); return r; });
  safe(card);
})();
