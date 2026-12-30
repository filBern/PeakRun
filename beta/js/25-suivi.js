/* PeakRun · Suivi d'une séance : étoiles, défis et test de 12 minutes (commun aux deux versions) */
/* ---------- Suivi de la séance : étoiles, défis et test ---------- */
let CM_PEND = null;
const cmIsTest = w => w.id === 'cm-test' || (String(w.id).startsWith('ai-') && !!(w.segs && w.segs[2] && /^Test de 12 minutes/.test(w.segs[2].n))); // le test peut aussi venir du plan
function cmTestSess() {
  const P = settings.p, r1 = v => Math.round(v * 10) / 10;
  return { id: 'cm-test', name: '⏱ Test 12 min', cmKind: 'test', segs: [
    { d: 420, s: r1(P.facile * 0.9), i: 1, n: 'Échauffement' },
    { d: 60, s: r1(P.tempo), i: 1, n: 'Prépare-toi : le test commence dans une minute' },
    { d: 720, s: r1(P.tempo * 1.08), i: 1, n: 'Test de 12 minutes : le plus vite possible, mais régulier. Ajuste avec plus et moins' },
    { d: 300, s: r1(P.hike * 0.9), i: 0, n: 'Retour au calme' }] };
}
// 12 min à fond ≈ 110 % de ton allure tempo : l'écart recale toutes tes allures (±6 % au plus par test)
function cmTestApply(kmh) {
  const f = Math.max(0.94, Math.min(1.06, kmh / (settings.p.tempo * 1.1))), T = store.get('cmTests', []) || [];
  T.push({ date: new Date().toISOString(), kmh: +kmh.toFixed(2), f: +f.toFixed(3) }); store.set('cmTests', T.slice(-30));
  if (Math.abs(f - 1) >= 0.01) safe(() => applyAdvice(f));
  return +f.toFixed(3);
}
// complète l'entrée d'historique de la séance qui vient de finir (étoiles, défis réussis, type de case, test)
function cmAug(x, h) { if (!CM_PEND || !x || x.st != null || Date.parse(x.date) < CM_PEND.t0) return false; Object.assign(x, CM_PEND.d); if (h) store.set('history', h); return true; }

extend('startWorkout', 'suivi des étoiles et des défis : remise à zéro', function (next) { if (!run.w) run.cmT = {}; return next(); });
extend('render', 'suivi des étoiles, des défis et du test pendant la séance', function (next) {
  const r = next();
  if (run.w && !race.active) {
    const T = run.cmT || (run.cmT = {});
    T.minAdj = Math.min(T.minAdj ?? 0, run.adjS || 0);
    if (run.total >= 300) { T.minA5 = Math.min(T.minA5 ?? 99, run.adjS || 0); T.minI5 = Math.min(T.minI5 ?? 99, run.adjI || 0); }
    if (run.paused) T.paused = true;
    if (cmIsTest(run.w)) {
      if (run.idx === 2 && T.d1 == null) { T.d1 = run.dist; T.t1 = run.total; }
      if (run.idx >= 3 && T.d1 != null && T.d2 == null) { T.d2 = run.dist; T.t2 = run.total; }
    }
  }
  return r;
});
extend('endWorkout', 'étoiles, défis et test de la séance qui finit', function (next, ok) {
  const w = run.w, T = run.cmT || {};
  if (ok && w && !w.bike && w.segs && !isDemo()) safe(() => {
    const plan = w.segs.reduce((a, x) => a + x.d, 0), comp = plan ? run.total / plan : 0;
    const st = 1 + (comp >= 0.9 ? 1 : 0) + (comp >= 0.98 && (T.minAdj ?? 0) >= -0.5 ? 1 : 0), chs = [];
    if (comp >= 0.9 && !T.paused) chs.push('nopause');
    if (comp >= 0.98 && (T.minAdj ?? 0) >= 0) chs.push('full');
    if (comp >= 0.9 && T.minA5 != null && T.minA5 >= 0.3) chs.push('plus');
    if (comp >= 0.9 && T.minI5 != null && T.minI5 >= 1) chs.push('incl');
    const cap = hrCfg().cap; if (comp >= 0.9 && HR.n && cap && HR.sum / HR.n < cap * 0.8) chs.push('hr');
    const d = { st, chs, kind: w.cmKind || undefined };
    if (cmIsTest(w) && T.d1 != null && T.d2 != null && T.t2 - T.t1 >= 600) { const kmh = (T.d2 - T.d1) / (T.t2 - T.t1) * 3600; if (kmh > 3) { d.test = +kmh.toFixed(2); d.testF = cmTestApply(kmh); } }
    CM_PEND = { t0: Date.now() - 5000, d };
  });
  const r = next();
  safe(() => { if (!CM_PEND) return; const h = store.get('history', []); cmAug(h[0], h); CM_PEND = null; if (typeof crMapRefresh === 'function') safe(crMapRefresh); });
  return r;
});

