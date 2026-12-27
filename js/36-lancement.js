/* PeakRun · Accueil, guide par navigateur et liste des appareils compatibles
   - L'accueil met la démo en premier : on peut tout essayer sans appareil.
   - Quand le navigateur ne gère pas le Bluetooth web, un encadré dit quoi faire selon l'appareil
     (Bluefy sur iPhone et iPad, Chrome ou Edge ailleurs). Le mode démo reste offert partout.
   - ?compat ouvre la liste des appareils compatibles (lien à partager), avec un lien pour signaler un appareil. */
(function () {
  const BLUEFY = 'https://apps.apple.com/app/id1492822055';
  const REPORT = 'https://github.com/filBern/PeakRun/issues/new?template=appareil.yml';
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isFirefox = /Firefox|FxiOS/.test(ua);
  const isSafari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Android/.test(ua);
  const isLinux = /Linux/.test(ua) && !/Android/.test(ua);

  function guide() {
    if (navigator.bluetooth) return null;
    if (isIOS) return {
      t: 'Sur iPhone et iPad, Safari ne gère pas le Bluetooth web.',
      d: 'Pour jumeler ton appareil, ouvre PeakRun dans l\'app gratuite Bluefy. Tu peux aussi utiliser Chrome sur un ordinateur, une tablette Android ou une télé Android.',
      a: '<a class="btn" href="' + BLUEFY + '" target="_blank" rel="noopener">Obtenir Bluefy</a><button id="brCopy">Copier le lien de PeakRun</button>'
    };
    if (isFirefox) return { t: 'Firefox ne gère pas le Bluetooth web.', d: 'Pour jumeler ton appareil, ouvre PeakRun dans Chrome ou Edge.' };
    if (isSafari) return { t: 'Safari ne gère pas le Bluetooth web.', d: 'Pour jumeler ton appareil, ouvre PeakRun dans Chrome ou Edge.' };
    if (isLinux) return { t: 'Sur Linux, le Bluetooth web est désactivé par défaut.', d: 'Dans Chrome, active le réglage « Experimental Web Platform features » (chrome://flags), puis redémarre le navigateur.' };
    return { t: 'Ce navigateur ne gère pas le Bluetooth web.', d: 'Pour jumeler ton appareil, ouvre PeakRun dans Chrome ou Edge, sur un ordinateur ou un appareil Android.' };
  }

  function guideHTML(g) {
    return '<div class="brGuide" role="note"><b>' + g.t + '</b><p>' + g.d + ' Le mode démo marche ici, sans appareil.</p>'
      + (g.a ? '<div class="brRow">' + g.a + '</div>' : '') + '</div>';
  }

  function wireCopy(root) {
    const b = root && root.querySelector('#brCopy'); if (!b) return;
    b.onclick = () => {
      const url = location.origin + location.pathname;
      const done = () => { try { toast('Lien copié : colle-le dans Bluefy.', 5000); } catch (e) {} };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => prompt('Copie ce lien :', url));
      else prompt('Copie ce lien :', url);
    };
  }

  function placeGuide() {
    const g = guide(); if (!g) return;
    const card = $('connectCard');
    if (card && !$('brGuideConn')) {
      const box = document.createElement('div'); box.id = 'brGuideConn'; box.innerHTML = guideHTML(g);
      card.insertBefore(box, card.firstChild); wireCopy(box);
    }
    const w = $('welGuide');
    if (w && !w.innerHTML) { w.innerHTML = guideHTML(g); wireCopy(w); }
    const h = $('bleHint'); if (h) { h.textContent = g.t; if ($('brGuideConn')) h.classList.add('hide'); } // le guide dit déjà la même chose
  }

  /* Accueil */
  function welcomed() { try { gstore.set('welcomed', true); gstore.set('news', typeof NEWS_V !== 'undefined' ? NEWS_V : 0); } catch (e) {} const s = $('welcomeSheet'); if (s) s.classList.add('hide'); }
  const wd = $('welDemo'); if (wd) wd.onclick = () => {
    welcomed(); const d = $('btnDemo'); if (d) d.click();
    // nouveau venu : on l'amène tout de suite au plus parlant, une course 3D
    setTimeout(() => { try { if (typeof goTab === 'function') goTab('race'); const f = $('btnFree'); if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); f.classList.add('pulseCta'); setTimeout(() => f.classList.remove('pulseCta'), 6000); } toast('Démo prête : lance une course 3D, ou choisis une séance dans Entraînements.', 6000); } catch (e) {} }, 1200);
  };
  const wp = $('welPair'); if (wp) wp.onclick = () => { welcomed(); if (typeof openConn === 'function') openConn(); };
  const wg = $('welGoal'); if (wg) wg.onclick = () => { welcomed(); if (typeof openQuest === 'function') openQuest(typeof PID !== 'undefined' ? PID : null); };
  const wc = $('welCompat'); if (wc) wc.onclick = e => { e.preventDefault(); showTmCompat(); };
  const fc = $('fCompat'); if (fc) fc.onclick = e => { e.preventDefault(); showTmCompat(); };

  /* Lien pour signaler un appareil, sous la liste des compatibles */
  extend('tmCompatHTML', 'lien pour signaler un appareil qui fonctionne ou non', next => next()
    + '<p class="stats" style="margin-top:8px">Ton appareil fonctionne, ou pas du tout ? <a href="' + REPORT + '" target="_blank" rel="noopener">Dis-le-nous</a> : ça aide à compléter cette liste.</p>');

  placeGuide();

  /* ?compat : ouvre directement la liste (lien à partager) */
  if (/[?&]compat\b/.test(location.search)) {
    const s = $('welcomeSheet'); if (s) s.classList.add('hide');
    setTimeout(() => { try { showTmCompat(); } catch (e) {} }, 300);
  }
})();

// ---------- Échap ferme la fenêtre du dessus (le STOP de la manette reste actif à côté) ----------
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  const open = [...document.querySelectorAll('.sheet:not(.hide)')].filter(s => !['safeSheet', 'untSheet'].includes(s.id) && s.offsetParent !== null);
  const sh = open.sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0)).pop(); if (!sh) return;
  const btn = [...sh.querySelectorAll('button')].find(b => /Close$/.test(b.id) || /^(✕|Fermer|Close|Plus tard|Later)$/.test(b.textContent.trim()) || /^(Fermer|Close)$/.test(b.getAttribute('aria-label') || ''));
  if (btn) btn.click(); else sh.classList.add('hide');
});
