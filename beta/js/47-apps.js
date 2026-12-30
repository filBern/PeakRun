/* PeakRun · Deux versions, un seul code et les mêmes données sur l'appareil
   PeakRun Career (/career/) : le jeu, ses saisons, ses rivaux. PeakRun Program (/program/) : le plan, les séances, la progression.
   Une séance faite dans l'une compte dans l'autre. La page d'accueil (/) propose le choix et retient le dernier. */
const appURL = (a, q) => new URL(a + '/' + (q || ''), document.baseURI).href;
(function () {
  try { localStorage.setItem('peakrun.app', APP); } catch (e) {}
  const h = document.querySelector('.brand'); // le logo ramène à la page de choix
  if (h) { h.setAttribute('role', 'link'); h.tabIndex = 0; h.title = 'Changer de version'; h.style.cursor = 'pointer'; const go = () => { if (run.w || race.active) return toast('Termine d\'abord ce qui roule.'); location.href = new URL('./?choose', document.baseURI).href; }; h.onclick = go; h.onkeydown = e => { if (e.key === 'Enter') go(); }; }
  const other = PRO ? 'career' : 'program', card = document.createElement('div'); card.className = 'appSwap';
  card.innerHTML = `<div><b>${PRO ? 'Envie de jouer ?' : 'Envie d\'un suivi plus sérieux ?'}</b><span>${PRO ? 'PeakRun Career transforme tes séances en saisons, avec des rivaux et des courses en 3D. Mêmes données.' : 'PeakRun Program suit ton plan et mesure ta progression, sans le jeu. Mêmes données.'}</span></div><a class="fbBtn sec" href="${appURL(other)}">${PRO ? 'Ouvrir PeakRun Career' : 'Ouvrir PeakRun Program'}</a>`;
  const f = $('appFoot'); if (f) f.prepend(card);
})();
if (!PRO) extend('renderAICard', 'jeu : le plan se gère dans PeakRun Program, la carte garde ses séances', function () {
  let el = $('aiCard'); if (!el) { const ph = $('planHead'); if (!ph) return; el = document.createElement('div'); el.id = 'aiCard'; ph.parentNode.insertBefore(el, ph); }
  const P = store.get('aiPlan', null), w = P ? Math.max(1, mtNow(P).w) : 0, end = P && w > P.weeks.length;
  el.innerHTML = `<div class="card appPlan"><span class="apI" aria-hidden="true">📋</span><div><b>${P ? 'Ton programme' : 'Suis un vrai programme'}</b><div class="stats">${P ? `<span data-noi18n>${esc(T(P.title))}</span> · <span>${end ? 'Terminé' : 'Semaine ' + w + ' sur ' + P.weeks.length}</span>. <span>Ses séances apparaissent sur la carte de ta saison.</span>` : 'Crée un plan sur mesure ou importe le tien : ses séances apparaîtront sur la carte de ta saison.'}</div></div><a class="fbBtn" href="${appURL('program', P ? '#plan' : '#nouveau')}">${P ? 'Voir mon programme' : 'Créer ou importer'}</a></div>`;
});
if (!PRO) safe(() => { renderAll(); if (!$('t-car').classList.contains('hide')) $('t-prog').classList.remove('hide'); }); // le programme sous la carrière dès l'ouverture
// le moteur 3D se prépare en arrière-plan une fois l'app utilisable (sauf si l'appareil économise ses données)
addEventListener('load', () => setTimeout(() => { if (!(navigator.connection && navigator.connection.saveData)) safe(() => loadWorld().catch(() => {})); }, 2500));
