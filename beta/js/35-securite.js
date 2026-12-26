/* PeakRun · Confirmation de sécurité au premier jumelage
   Avant le tout premier jumelage d'un vrai tapis ou vélo sur cet appareil, une fenêtre rappelle les trois règles
   de sécurité. Un seul toucher sur « J'ai compris » relance le jumelage demandé (le geste de l'utilisateur est
   conservé pour le Bluetooth). La démo n'est jamais bloquée, et rien ici ne touche au STOP ni au protocole. */
(function () {
  const IDS = ['btnConnectAny', 'btnConnect', 'btnBike', 'btnFoot', 'btnAudioOpen'];
  const KEY = 'safetyOk';
  let pending = null, box = null;

  function sheet() {
    if (box) return box;
    box = document.createElement('div');
    box.id = 'safeSheet'; box.className = 'sheet hide';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'safeTitle');
    box.innerHTML = '<div class="sheetBox safeBox">'
      + '<h3 id="safeTitle">Avant de jumeler ton appareil</h3>'
      + '<p class="hint">PeakRun va commander la vitesse et l\'inclinaison d\'un appareil en mouvement.</p>'
      + '<ul class="safeList">'
      + '<li>Attache la clé de sécurité du tapis à tes vêtements.</li>'
      + '<li>Garde le bouton STOP du tapis à portée de main.</li>'
      + '<li>Éloigne les enfants et les animaux de l\'appareil.</li>'
      + '</ul>'
      + '<p class="hint">Les plans et allures sont des suggestions, pas un avis médical. <a href="confidentialite.html" target="_blank" rel="noopener">Conditions d\'utilisation</a></p>'
      + '<div class="row safeRow"><button id="safeOk" class="primary">J\'ai compris, jumeler</button><button id="safeNo">Annuler</button></div>'
      + '</div>';
    document.body.appendChild(box);
    box.querySelector('#safeOk').addEventListener('click', () => {
      gstore.set(KEY, 1);
      const t = pending; pending = null; close();
      if (t) t.click();
    });
    box.querySelector('#safeNo').addEventListener('click', () => { pending = null; close(); });
    box.addEventListener('click', e => { if (e.target === box) { pending = null; close(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.classList.contains('hide')) { pending = null; close(); } });
    return box;
  }
  function close() { if (box) box.classList.add('hide'); }

  document.addEventListener('click', e => {
    if (gstore.get(KEY, 0)) return;
    const b = e.target && e.target.closest && e.target.closest('button');
    if (!b || !IDS.includes(b.id)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    pending = b;
    sheet().classList.remove('hide');
    const ok = box.querySelector('#safeOk'); if (ok) ok.focus();
  }, true);
})();
