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
function extend(name, why, fn) {
  const base = window[name];
  if (typeof base !== 'function') throw new Error('extend : fonction inconnue « ' + name + ' »');
  window[name] = function (...args) { const self = this; return fn.call(self, (...a) => base.apply(self, a.length ? a : args), ...args); };
  EXTENSIONS.push({ fonction: name, ajout: why });
}
