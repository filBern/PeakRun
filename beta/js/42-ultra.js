/* PeakRun · Longue distance : ravitaillement, mode longue sortie, barrières horaires, nuit qui tombe, charge d'entraînement
   - Rappels de ravitaillement dans les séances et les courses de plus d'une heure : boire, manger, électrolytes.
   - Mode longue sortie (séances de 90 min et plus, courses de 30 km et plus) : écran sobre, moins d'images par seconde,
     étapes annoncées toutes les 30 min ; une séance interrompue se reprend jusqu'à 3 h plus tard.
   - Ultras (45 km et plus) : barrières horaires aux ravitos, et la nuit tombe pendant la course (frontale).
   - Charge d'entraînement : heures et dénivelé (trail) ou kilomètres (route) par semaine, alerte si la hausse est trop brusque.
   Le pilotage du tapis ne change pas : ce ne sont que des messages et de l'affichage. Le STOP reste à un toucher. */

/* ---------- Ravitaillement ---------- */
const FUEL = { on: false, t: 0, next: {}, plan: 0 };
const fuelOn = () => settings.fuel !== false;
// glucides par heure selon la durée prévue : 30 à 60 g jusqu'à 2 h 30, 60 à 90 g au-delà
const fuelCarbs = planSec => planSec > 9000 ? 75 : planSec > 5400 ? 50 : 35;
function fuelStart(planSec) {
  Object.assign(FUEL, { on: fuelOn() && planSec >= 3600, t: 0, plan: planSec, next: { drink: 20 * 60, eat: 40 * 60, salt: 60 * 60 } });
}
function fuelSay(a, b) {
  if (typeof race !== 'undefined' && race.active && typeof rmShow === 'function') rmShow(a, b, 'warn', true);
  else if (typeof w3 !== 'undefined' && w3.on && typeof rmShow === 'function') rmShow(a, b, 'warn', true);
  else toast(a + (b ? ' · ' + b : ''), 6000);
  safe(() => Voice.ok() && Voice.say(a.replace(/^\S+\s/, '') + (b ? '. ' + b : ''), false));
}
function fuelTick(dt) {
  if (!FUEL.on) return; FUEL.t += dt; const t = FUEL.t, N = FUEL.next, g = Math.round(fuelCarbs(FUEL.plan) / 2 / 5) * 5;
  if (t >= N.eat) { N.eat += 30 * 60; N.drink = Math.max(N.drink, t + 8 * 60); return fuelSay('🍌 Mange', `environ ${g} g de glucides (un gel, une barre ou quelques jujubes)`); }
  if (t >= N.drink) { N.drink += 20 * 60; return fuelSay('💧 Bois', 'quelques gorgées, même sans soif'); }
  if (FUEL.plan >= 5400 && t >= N.salt) { N.salt += 60 * 60; return fuelSay('🧂 Électrolytes', 'une capsule de sel ou une boisson d\'effort'); }
}
const planSecOf = w => (w && w.segs ? w.segs.reduce((a, s) => a + s.d, 0) : 0);

/* ---------- Mode longue sortie ---------- */
const LR = { on: false, t: 0, step: 0, plan: 0, off: false };
const lrAuto = () => settings.lrMode !== 'off';
function lrStart(planSec, raceKm) {
  Object.assign(LR, { on: lrAuto() && (planSec >= 5400 || raceKm >= 30), t: 0, step: 0, plan: planSec, off: false });
  lrApply();
}
function lrApply() {
  const A = $('arena'), on = LR.on && !LR.off;
  if (A) A.classList.toggle('lrMode', on);
  if (arena && arena.world) { arena.world.fpsCap = on ? 30 : 0; }
  let b = $('aLr'); if (A && LR.on && !b) { b = document.createElement('button'); b.id = 'aLr'; b.className = 'aLr'; A.appendChild(b); b.onclick = () => { LR.off = !LR.off; lrApply(); }; }
  if (b) { b.classList.toggle('hide', !LR.on); b.textContent = on ? '🔋 Écran sobre' : '🔋 Écran complet'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = on ? 'Mode longue sortie : moins d\'infos à l\'écran et moins d\'images par seconde pour la batterie' : 'Revenir à l\'écran sobre'; }
}
function lrStop() { LR.on = false; lrApply(); }
function lrTick(dt, km) {
  if (arena && arena.world) arena.world.fpsCap = LR.on && !LR.off ? 30 : 0; // la vue 3D peut arriver après le départ
  if (!LR.on) return; LR.t += dt;
  const k = Math.floor(LR.t / 1800); if (k <= LR.step) return; LR.step = k;
  const left = LR.plan ? Math.max(0, LR.plan - LR.t) : 0, pc = LR.plan ? Math.round(LR.t / LR.plan * 100) : 0;
  const a = `🚩 Étape ${k} · ${fmtHM(LR.t)}`, b = (km ? fmt1(toDisp(km)) + ' ' + uD() : '') + (LR.plan ? ` · ${pc} % fait, encore ${fmtHM(left)}` : '') + (k % 2 ? '' : ' · pense à boire');
  if (typeof race !== 'undefined' && race.active || (typeof w3 !== 'undefined' && w3.on)) rmShow(a, b, 'km', true); else toast(a + ' · ' + b, 6000);
  safe(() => Voice.ok() && Voice.say('Étape ' + k + '. ' + sayDur(LR.t) + ' de course.' + (LR.plan ? ' ' + pc + ' pour cent de fait.' : ''), false));
}

/* ---------- Barrières horaires (ultras) ---------- */
const CUT = { list: [], k: 0, warned: -1, late: false };
// temps limite à une distance : allure d'effort régulière (distance + D+/100), plus généreuse en trail
function cutTimeAt(c, d) {
  let dp = 0, x = 0; for (const s of c.sections) { if (x >= d) break; const l = Math.min(s.len, d - x); if (s.g > 0) dp += l * s.g / 100; x += s.len; }
  const effKm = d / 1000 + (c.cat === 'route' ? 0 : dp / 100), v = c.cat === 'route' ? 7.5 : 6;
  return Math.round(effKm / v * 3600 / 300) * 300; // arrondi à 5 min
}
function cutSetup(c) {
  CUT.list = []; CUT.k = 0; CUT.warned = -1; CUT.late = false;
  if (!c || c.D < 45000 || c.track) return;
  const rv = c.ravitos && c.ravitos.length ? c.ravitos : (Race.ravitos(c) || []);
  rv.forEach((d, i) => { if (i % 2 === 1 || i === rv.length - 1) CUT.list.push({ d, t: cutTimeAt(c, d), n: CUT.list.length + 1 }); });
}
function cutTick() {
  if (!CUT.list.length || CUT.k >= CUT.list.length || !race.active || race.state !== 'run') return;
  const B = CUT.list[CUT.k], v = Math.max(0.5, race.v || 0) / 3.6;
  if (race.d >= B.d) {
    const m = Math.round((B.t - race.t) / 60);
    if (m < 0) { CUT.late = true; rmShow('⏱ Barrière horaire dépassée', `ravito ${B.n} : ${-m} min de retard · tu finis hors délai, sans classement`, 'down', true); safe(() => Voice.say('Barrière horaire dépassée. Tu peux finir, mais hors délai.', true)); }
    else rmShow('⏱ Barrière ' + B.n + ' passée', m < 15 ? `de justesse : ${m} min d'avance` : `${fmtHM(m * 60)} d'avance`, m < 15 ? 'warn' : 'up', true);
    CUT.k++; return;
  }
  if (CUT.warned !== CUT.k && B.d - race.d < 2000 && race.t + (B.d - race.d) / v > B.t) { CUT.warned = CUT.k; rmShow('⚠ Barrière horaire', `ravito ${B.n} dans ${fmtM(B.d - race.d)} : à ce rythme, tu arrives après ${fmtTime(B.t)}`, 'warn', true); }
}
function cutHTML(c) { // liste des barrières, affichée au départ (chargement) et dans les résultats
  return CUT.list.length ? `⏱ Barrières horaires : ${CUT.list.map(b => `ravito ${b.n} (${fmt1(toDisp(b.d / 1000))} ${uD()}) avant ${fmtTime(b.t)}`).join(' · ')}` : '';
}

/* ---------- Branchements ---------- */
extend('startRace', 'longue distance : nuit, barrières, ravitaillement, mode longue sortie', function (next, o) {
  safe(() => {
    const c = o && o.course; if (!c) return;
    const ultra = c.D >= 45000 && !c.track && !['session', 'pacer'].includes(o.kind);
    c.nightFall = ultra && !(o.wx && o.wx.tod === 'night'); // un ultra commence le jour et finit à la frontale
    if (c.nightFall) o.wx = { sky: (o.wx && o.wx.sky) || 'clear', tod: 'day' };
    cutSetup(ultra ? c : null);
  });
  const r = next(o);
  safe(() => { const c = o && o.course, est = c ? c.D / 1000 / Math.max(6, (typeof getRating === 'function' ? getRating() : 10) * 0.8) * 3600 : 0; fuelStart(o && o.kind === 'session' ? 0 : est); lrStart(0, c ? c.D / 1000 : 0); if (CUT.list.length) setTimeout(() => safe(() => rmShow('⏱ Barrières horaires', cutHTML(c).replace(/^⏱ Barrières horaires : /, ''), 'warn', true)), 9000); });
  return r;
});
extend('raceTick', 'longue distance : barrières horaires, ravitaillement, étapes', function (next, dt) {
  const r = next(dt);
  safe(() => { if (!race.active || race.state !== 'run') return; cutTick(); fuelTick(dt); lrTick(dt, race.d / 1000); });
  return r;
});
extend('finishRace', 'barrière dépassée : arrivée hors délai', function (next) {
  const r = next();
  safe(() => {
    lrStop(); FUEL.on = false;
    if (!CUT.list.length) return; const box = $('aResults') && $('aResults').querySelector('.rbox'); if (!box) return;
    const p = document.createElement('p'); p.className = 'stats'; p.textContent = CUT.late ? '⏱ Hors délai : une barrière horaire a été dépassée. Ta course compte pour l\'entraînement, sans classement officiel.' : '✅ Toutes les barrières horaires passées dans les temps.';
    box.querySelector('h3') && box.querySelector('h3').after(p);
  });
  return r;
});
extend('startWorkout', 'longue sortie : ravitaillement et mode sobre', function (next, w, ...a) {
  const r = next(w, ...a);
  safe(() => { if (!run.w) return; const ps = planSecOf(run.w); fuelStart(ps); lrStart(ps, 0); });
  return r;
});
extend('workoutCues', 'longue sortie : ravitaillement et étapes', function (next, dt) {
  const r = next(dt);
  safe(() => { fuelTick(dt); lrTick(dt, run.dist); });
  return r;
});
extend('endWorkout', 'longue sortie : fin', function (next, ...a) { safe(() => { lrStop(); FUEL.on = false; }); return next(...a); });

/* ---------- Charge d'entraînement ---------- */
function loadWeeks(h, disc) {
  const m0 = mondayOf(new Date()), W = [];
  for (let k = 7; k >= 0; k--) { const a = new Date(m0); a.setDate(a.getDate() - 7 * k); W.push({ a, key: dayKey(a), sec: 0, km: 0, dp: 0 }); }
  for (const x of h) { if (x.bike) continue; const w = W.find(y => y.key === dayKey(mondayOf(x.date))); if (w) { w.sec += x.sec || 0; w.km += x.km || 0; w.dp += x.dplus || 0; } }
  return W;
}
function loadHTML(h) {
  const disc = discOf(), W = loadWeeks(h, disc), cur = W[7], last = W[6], prev4 = W.slice(2, 6), avg = k => prev4.reduce((s, w) => s + w[k], 0) / 4;
  if (!W.some(w => w.sec > 0)) return '';
  const main = disc === 'route' ? 'km' : 'dp', lab = disc === 'route' ? uD() : 'm D+', fmtV = v => disc === 'route' ? fmt1(toDisp(v)) : Math.round(v) + '';
  // alerte : la dernière semaine complète (ou celle en cours si elle dépasse déjà) monte de plus de 30 % sur la moyenne des 4 précédentes
  const ref = cur.sec > last.sec ? cur : last, base = prev4.slice(), aS = base.reduce((s, w) => s + w.sec, 0) / 4, aM = avg(main);
  const upS = aS >= 2400 ? ref.sec / aS - 1 : 0, upM = aM > (disc === 'route' ? 8 : 150) ? ref[main] / aM - 1 : 0, up = Math.max(upS, upM);
  const mx = Math.max(1, ...W.map(w => w.sec));
  const bars = W.map((w, k) => `<div class="ldBar${k === 7 ? ' cur' : ''}" title="${dshortL(w.a)} : ${fmtHM(w.sec)} · ${fmtV(w[main])} ${lab}"><i style="height:${Math.max(4, Math.round(w.sec / mx * 100))}%"></i><span>${w.sec >= 600 ? Math.round(w.sec / 360) / 10 : ''}</span></div>`).join('');
  const msg = up > 0.3 ? `<p class="ldWarn">⚠ Hausse de ${Math.round(up * 100)} % par rapport à la moyenne de tes 4 semaines précédentes. Au-delà de 10 à 30 %, le risque de blessure grimpe : garde la semaine prochaine stable ou un peu plus légère.</p>`
    : `<p class="stats" style="margin:6px 0 0">Charge régulière : la hausse reste sous 30 % de ta moyenne récente. Monte par petites marches, avec une semaine plus légère toutes les 3 ou 4 semaines.</p>`;
  return `<h2>Charge d'entraînement</h2><div class="card ldCard"><div class="kpis"><div class="kpi"><b>${fmtHM(cur.sec)}</b><span>cette semaine (moyenne ${fmtHM(aS)})</span></div><div class="kpi"><b>${fmtV(cur[main])}</b><span>${lab} cette semaine (moyenne ${fmtV(aM)})</span></div></div>
    <div class="ldBars" role="img" aria-label="Heures de course par semaine, 8 dernières semaines">${bars}</div><div class="stats" style="font-size:11px">Heures de course par semaine, sur 8 semaines${disc === 'route' ? '' : ' · en trail, le dénivelé compte autant que les kilomètres'}</div>${msg}</div>`;
}
const dshortL = d => new Date(d).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' });
extend('renderHist', 'charge d\'entraînement par semaine', function (next) {
  const r = next();
  safe(() => { const el = $('t-hist'), first = el && el.querySelector('.card'); if (!first || el.querySelector('.ldCard')) return; const html = loadHTML(store.get('history', [])); if (html) first.insertAdjacentHTML('afterend', html); });
  return r;
});

/* ---------- Réglages ---------- */
(function () { // style graphique de la 3D
  const amb = $('sAmb'), card = amb && amb.closest('.card'); if (!card || $('sArt')) return;
  card.insertAdjacentHTML('beforeend', `<div style="margin-top:10px"><b>🎨 Style graphique (essai)</b><div class="stats" style="margin:2px 0 6px">Couchant peint : lumière dorée, ombres longues ; sur route, une route côtière pavée au bord de la mer.</div>
    <select id="sArt"><option value="peint">Couchant peint</option><option value="classique">Classique</option></select></div>`);
  $('sArt').value = artStyle(); $('sArt').onchange = e => { settings.artStyle = e.target.value; saveSettings(); };
})();
(function () {
  const amb = $('sAmb'), card = amb && amb.closest('.card'); if (!card || $('sFuel')) return;
  card.insertAdjacentHTML('beforeend', `<div style="margin-top:10px"><b>🍌 Longues sorties</b>
    <label class="w3Keep"><input type="checkbox" id="sFuel"> Rappels pour boire, manger et prendre des électrolytes (séances et courses de plus d'une heure)</label>
    <label class="w3Keep"><input type="checkbox" id="sLr"> Écran sobre et économie de batterie pour les séances de 90 min et plus</label></div>`);
  $('sFuel').checked = fuelOn(); $('sLr').checked = lrAuto();
  $('sFuel').onchange = e => { settings.fuel = e.target.checked; saveSettings(); };
  $('sLr').onchange = e => { settings.lrMode = e.target.checked ? 'auto' : 'off'; saveSettings(); };
})();
