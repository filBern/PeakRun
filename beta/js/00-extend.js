/* Migration unique : anciens identifiants de parcours remplacés (décembre 2026). Les anciens noms ne sont gardés que sous forme d'empreinte. */
(function () {
  try {
    if (localStorage.getItem('tapis.g.mig1')) return;
    const M = { 'c2e3e966': 'grinnell', '3c8296a0': 'angels', 'ae4822ed': 'table', 'ba1707c8': 'takao', 'c8c8f513': 'tongariro', '85ee1aa6': 'sierre', '01dfd350': 'squamish50', '84bfe817': 'brokenarrow', '7cbfdb7f': 'brokenarrow', '7eb0d41b': 'zegama', 'efb6032c': 'mtblanc', 'ad86fc7a': 'bennevis', '64e6e76c': 'pikes', 'a6502064': 'jungfrau', '994dcd56': 'mtblanc', '275568a5': 'squamish50', 'aac57e1f': 'dipsea', 'fa436811': 'berlin21', '7735224e': 'london42' };
    const h = w => { let x = 0x811c9dc5; for (const c of new TextEncoder().encode(w)) x = Math.imul(x ^ c, 0x01000193) >>> 0; return x.toString(16).padStart(8, '0'); };
    const fix = t => t.replace(/\b[a-z][a-z0-9]{3,12}\b/g, w => M[h(w)] || w);
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith('tapis.')) continue;
      const v = localStorage.getItem(k), k2 = fix(k), v2 = v == null ? v : fix(v);
      if (k2 !== k) { localStorage.removeItem(k); localStorage.setItem(k2, v2); } else if (v2 !== v) localStorage.setItem(k, v2);
    }
    localStorage.setItem('tapis.g.mig1', '1');
  } catch (e) {}
})();
/* PeakRun · Suivi des erreurs (local seulement : rien n'est envoyé ailleurs)
   Toute erreur JavaScript est notée avec l'heure dans le « Journal technique » (Réglages), qu'on peut copier pour un rapport. */
const ERRS = [];
// Au chargement, remettre la page à l'échelle 1 (iPad : un zoom resté d'avant le rechargement)
(function () { const m = document.querySelector('meta[name=viewport]'); if (!m || !/iPad|iPhone|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
  const c = m.getAttribute('content'); m.setAttribute('content', c + ', maximum-scale=1'); setTimeout(() => m.setAttribute('content', c), 600); })();
(function () {
  const note = (msg, src) => { const t = new Date().toTimeString().slice(0, 8), line = '⚠ ' + String(msg).slice(0, 300) + (src ? ' (' + src + ')' : '');
    ERRS.push(t + ' ' + line); if (ERRS.length > 100) ERRS.shift(); try { if (typeof log === 'function') log(line); } catch (e) {} };
  window.addEventListener('error', e => note(e.message || 'erreur', e.filename ? e.filename.split('/').pop() + ':' + e.lineno : ''));
  window.addEventListener('unhandledrejection', e => note('promesse rejetée : ' + ((e.reason && (e.reason.message || e.reason)) || '?')));
})();
/* PeakRun · Points d'extension
   Les modules (vélo, plans Claude, expérience coureur, carte de saison, saisons) ajoutent leur comportement
   aux fonctions de base avec extend, sans les réécrire. Chaque ajout est nommé et listé dans EXTENSIONS
   (dans la console : console.table(EXTENSIONS)). Les ajouts s'enchaînent dans l'ordre de chargement des fichiers :
   le dernier chargé est appelé en premier et décide d'appeler la suite (la fonction d'origine, avec les ajouts précédents).
   extend(nom, pourquoi, function (suite, ...arguments) { … suite() … })
     suite() rappelle la suite avec les mêmes arguments ; suite(a, b) avec d'autres. */
const EXTENSIONS = [];
// Deux versions, un seul code : PeakRun Career (le jeu) et PeakRun Program (l'entraînement). La page dit laquelle est ouverte.
const APP = document.documentElement.dataset.app || 'career', PRO = APP === 'program';
// <base> pointe sur le dossier commun : un lien « # » ne doit pas quitter la page
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href="#"]'); if (a) e.preventDefault(); });
function extend(name, why, fn) {
  const base = window[name];
  if (typeof base !== 'function' && PRO) return; // PeakRun Program ne charge pas le jeu : ses ajouts disparaissent avec lui
  if (typeof base !== 'function') throw new Error('extend : fonction inconnue « ' + name + ' »');
  window[name] = function (...args) { const self = this; return fn.call(self, (...a) => base.apply(self, a.length ? a : args), ...args); };
  EXTENSIONS.push({ fonction: name, ajout: why });
}
