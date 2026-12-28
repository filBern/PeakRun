/* PeakRun · Expérience coureur : pouls cible, vue géante, bilan, énergie, ambiance */
/* ================= Expérience coureur =================
   Pouls cible (vitesse ajustée pour rester dans une zone), vue géante, fantôme en séance, bilan avec courbes,
   énergie et attaques en course, choix de l'ambiance 3D.
   Le pilotage passe toujours par setTarget (bornes clampS / clampI) et STOP reste à un geste. */

/* ---------- Zones de pouls ---------- */
const HZ_DEF = [['Récupération', 0.5, 0.68, '#6aa0ff'], ['Endurance', 0.68, 0.78, '#4cc38a'], ['Tempo', 0.78, 0.87, '#f2c14e'], ['Seuil', 0.87, 0.93, '#ff8a3d'], ['Maximum', 0.93, 1.05, '#ff5a5a']];
const hzMax = () => { const h = settings.hr || {}; return +h.max || (hrCfg().cap ? Math.round(hrCfg().cap + 8) : 190); };
const hzZones = () => { const M = hzMax(); return HZ_DEF.map(([n, a, b, c], k) => ({ k, n, lo: Math.round(M * a), hi: Math.round(M * b), c })); };
const hzOf = bpm => { if (!bpm) return null; const Z = hzZones(); return Z.find(z => bpm < z.hi) || Z[Z.length - 1]; };
const hzCfg = () => Object.assign({ zone: 1, lo: null, hi: null, auto: false }, settings.hz || {});
const hzRange = () => { const c = hzCfg(), z = hzZones()[c.zone] || hzZones()[1]; return { lo: c.lo || z.lo, hi: c.hi || z.hi, n: c.lo ? 'Zone perso' : z.n }; };
const HZS = { ema: 0, hiT: 0, loT: 0, said: 0 };
function hzTick(dt) {
  if (!run.hz || !run.w || run.paused || ctl.bike) return;
  const s = curSeg(); if (!s || isRep(s) || s.d < 60) return; // jamais pendant une répétition ni un segment court
  const b = hrNow(); if (!b) return;
  HZS.ema = HZS.ema ? HZS.ema + (b - HZS.ema) * Math.min(1, dt / 8) : b;
  const { lo, hi } = run.hz;
  if (HZS.ema > hi) { HZS.hiT += dt; HZS.loT = 0; } else if (HZS.ema < lo) { HZS.loT += dt; HZS.hiT = 0; } else { HZS.hiT = 0; HZS.loT = 0; }
  if (isDemo()) { // sans tapis : l'app ne pilote rien, elle te le dit
    if ((HZS.hiT >= 15 || HZS.loT >= 25) && Date.now() - HZS.said > 45000) { HZS.said = Date.now(); safe(() => Voice.say(HZS.hiT ? 'Au-dessus de ta zone : ralentis un peu.' : 'Sous ta zone : tu peux accélérer un peu.')); }
    return;
  }
  if ((performance.now() - (run.spdT || 0)) / 1000 < SPEED_GAP || queue.length) return; // au moins 20 s entre deux changements
  const a = run.hzAdj || 0; let step = 0;
  if (HZS.hiT >= 15 && a > -2.5) step = HZS.ema > hi + 6 ? -0.5 : -0.3;
  else if (HZS.loT >= 25 && a < 1.5) step = 0.2;
  if (!step) return;
  const base = s.s + run.adjS + (run.ivAdj || 0); let na = Math.round((a + step) * 10) / 10;
  if (base + na < 3) na = Math.round((3 - base) * 10) / 10; if (clampS(base + na) < base + na) na = Math.round((clampS(base + na) - base) * 10) / 10;
  if (na === a) return;
  run.hzAdj = na; run.spdT = performance.now(); HZS.hiT = 0; HZS.loT = 0;
  log('pouls cible : ' + Math.round(HZS.ema) + ' bpm (zone ' + lo + '–' + hi + ') → ' + (na > 0 ? '+' : '') + na + ' km/h');
  queue.push(() => curSeg() && setTarget(segSpeed(curSeg()), null));
  if (Date.now() - HZS.said > 60000) { HZS.said = Date.now(); safe(() => Voice.ok() && Voice.say(step < 0 ? 'Pouls au-dessus de ta zone : on ralentit un peu.' : 'Pouls sous ta zone : on accélère un peu.')); }
}
function hzSheet() {
  let sh = $('hzSheet'); if (!sh) { sh = document.createElement('div'); sh.id = 'hzSheet'; sh.className = 'sheet hide'; sh.innerHTML = '<div class="sheetBox" id="hzBox"></div>'; document.body.appendChild(sh); }
  const c = hzCfg(), Z = hzZones(), R = hzRange();
  $('hzBox').innerHTML = `<h3 style="margin:0 0 6px">❤ Pouls cible</h3>
    <p class="hint" style="margin:0 0 10px">Le tapis ajuste la vitesse pour te garder dans la zone : il ralentit si ton pouls reste au-dessus 15 s, il accélère un peu s'il reste en dessous 25 s. Au moins ${SPEED_GAP} s entre deux changements, jamais pendant une répétition rapide. Il faut la ceinture cardio.</p>
    <label class="ql">Fréquence cardiaque maximale</label><input id="hzMaxIn" type="number" inputmode="numeric" min="140" max="230" value="${hzMax()}" style="width:100%">
    <label class="ql">Zone visée</label><div class="rdList">${Z.slice(0, 4).map(z => `<button data-z="${z.k}" class="${!c.lo && c.zone === z.k ? 'primary' : ''}"><i style="width:12px;height:12px;border-radius:50%;background:${z.c};flex:none"></i><span>${z.n}<small>${z.lo} à ${z.hi} bpm</small></span></button>`).join('')}</div>
    <label class="ql">Ou ta zone à toi (bpm)</label><div class="row"><input id="hzLo" type="number" inputmode="numeric" placeholder="min" value="${c.lo || ''}"><input id="hzHi" type="number" inputmode="numeric" placeholder="max" value="${c.hi || ''}"></div>
    <label class="ql" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="hzAuto" style="width:auto" ${c.auto ? 'checked' : ''}> L'activer tout seul sur les séances sans répétitions rapides (faciles, longues, marche en côte)</label>
    <div class="row" style="margin-top:12px">${run.w ? `<button class="primary" id="hzGo">${run.hz ? 'Mettre à jour' : 'Activer pour cette séance'}</button>${run.hz ? '<button id="hzOff">Couper</button>' : ''}` : ''}<button id="hzClose">${run.w ? 'Fermer' : 'Enregistrer'}</button></div>
    <div class="stats" style="margin-top:8px">Zone actuelle : ${R.n}, ${R.lo} à ${R.hi} bpm.</div>`;
  const save = () => { const mx = +$('hzMaxIn').value, lo = +$('hzLo').value, hi = +$('hzHi').value;
    settings.hr = { ...(settings.hr || {}), max: mx >= 140 && mx <= 230 ? mx : undefined };
    settings.hz = { ...hzCfg(), lo: lo > 60 && hi > lo ? lo : null, hi: lo > 60 && hi > lo ? hi : null, auto: $('hzAuto').checked }; saveSettings(); };
  $('hzBox').querySelectorAll('[data-z]').forEach(b => b.onclick = () => { settings.hz = { ...hzCfg(), zone: +b.dataset.z, lo: null, hi: null }; $('hzLo').value = ''; $('hzHi').value = ''; saveSettings(); hzSheet(); });
  $('hzClose').onclick = () => { save(); sh.classList.add('hide'); render(); };
  if ($('hzGo')) $('hzGo').onclick = () => { save(); hzStart(true); sh.classList.add('hide'); };
  if ($('hzOff')) $('hzOff').onclick = () => { hzStop(); sh.classList.add('hide'); };
  sh.classList.remove('hide');
}
function hzStart(say) {
  const R = hzRange(); run.hz = { lo: R.lo, hi: R.hi }; HZS.ema = 0; HZS.hiT = 0; HZS.loT = 0;
  if (say) { toast(`❤ Pouls cible : ${R.lo} à ${R.hi} bpm. ${HR.dev ? '' : 'Jumelle ta ceinture cardio pour qu\'il agisse.'}`, 5000); safe(() => Voice.ok() && Voice.say('Pouls cible activé.')); }
  render();
}
function hzStop() { const had = run.hzAdj; run.hz = null; run.hzAdj = 0; if (had && run.w) { run.spdT = performance.now(); queue.push(() => curSeg() && setTarget(segSpeed(curSeg()), null)); } toast('Pouls cible coupé : retour aux vitesses prévues.'); render(); }

/* ---------- Fantôme en séance : ta dernière fois sur la même séance ---------- */
function ghostFor(w) {
  const h = store.get('history', []), tr = store.get('tracks', {});
  const p = h.find(x => !x.est && !x.bike && ((w.id && x.id === w.id) || x.name === w.name) && tr[x.date] && tr[x.date].length > 3);
  return p ? { date: p.date, pts: tr[p.date] } : null;
}
function ghostDist(g, t) { // distance (m) de la dernière fois au même temps écoulé
  const P = g.pts; if (t <= P[0][0]) return P[0][1]; if (t >= P[P.length - 1][0]) return P[P.length - 1][1];
  let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m][0] <= t) a = m; else b = m; }
  const f = (t - P[a][0]) / Math.max(1, P[b][0] - P[a][0]); return P[a][1] + (P[b][1] - P[a][1]) * f;
}
function ghostTxt() {
  if (!run.ghost || !run.w || run.total < 20) return '';
  const diff = run.dist * 1000 - ghostDist(run.ghost, run.total);
  if (Math.abs(diff) < 15) return '👻 À égalité avec ta dernière fois';
  return `👻 ${Math.round(Math.abs(diff))} m ${diff > 0 ? 'd\'avance sur' : 'de retard sur'} ta dernière fois`;
}

/* ---------- Démarrage d'une séance : fantôme, pouls cible automatique ---------- */
(function () {
  extend('startWorkout', 'fantôme de la dernière fois et pouls cible automatique', async function (sw0, w) {
    const was = run.w; const r = await sw0(); if (was || !run.w) return r;
    run.hzAdj = 0; run.hz = null; run.ghost = run.w.bike ? null : safe2(() => ghostFor(run.w)) || null; run.ghostSaid = 0;
    if (!run.w.bike && hzCfg().auto && !run.w.segs.some(isRep)) hzStart(false);
    return r;
  });
})();

/* ---------- Vue géante ---------- */
function giantEl() {
  let g = $('giant'); if (g) return g;
  g = document.createElement('div'); g.id = 'giant'; g.className = 'hide';
  g.innerHTML = `<div class="gTop"><span id="gSeg"></span><button id="gExit">Vue normale</button></div>
    <div class="gMain"><div class="gBig" id="gLeft">0:00</div><div class="gLbl" id="gLeftL">reste dans ce segment</div></div>
    <div class="gRow"><div><b id="gSpd">0,0</b><span id="gSpdL"></span></div><div><b id="gHr">--</b><span id="gHrL">❤ pouls</span></div></div>
    <div class="gNext" id="gNext"></div>
    <div class="gCtl"><button id="gPause">Pause</button><button class="danger" id="gStop">STOP</button></div>`;
  document.body.appendChild(g);
  $('gExit').onclick = () => { run.giant = false; settings.giant = false; saveSettings(); render(); };
  $('gStop').onclick = () => $('btnStop').click();
  $('gPause').onclick = () => $('btnPause').click();
  return g;
}
function giantRender() {
  const on = !!(run.w && run.giant && !w3.on), g = on ? giantEl() : $('giant'); if (!g) return;
  g.classList.toggle('hide', !on); document.body.classList.toggle('giantOn', on); if (!on) return;
  const s = curSeg(), n = run.w.segs[run.idx + 1], left = s ? Math.max(0, s.d - run.segT) : 0;
  $('gSeg').textContent = (s ? s.n || '' : '') + (run.paused ? ' · en pause' : '');
  $('gLeft').textContent = fmtTime(Math.ceil(left));
  const v = ctl.speed || 0; $('gSpd').textContent = fmt1(toDisp(v)); $('gSpdL').textContent = uS() + (v >= 3 ? ' · ' + paceTxt(3600, v) : '') + ' · ' + fmt1(ctl.incline) + ' %';
  const b = hrNow(), z = hzOf(b); $('gHr').textContent = b || '--';
  $('gHrL').textContent = b ? (z ? z.n : '') + (run.hz ? ` · cible ${run.hz.lo}–${run.hz.hi}` : '') : (HR.dev ? 'pas de signal' : '❤ pouls');
  g.style.background = z ? `radial-gradient(120% 90% at 50% 30%, ${z.c}55, transparent 70%), #0d0f12` : '#0d0f12';
  $('gNext').textContent = [n ? 'Ensuite : ' + (n.n || '') + ' · ' + fmt1(toDisp(segSpeed(n))) + ' ' + uS() + (segInc(n) ? ' · ' + fmt1(segInc(n)) + ' %' : '') : 'Dernier segment', ghostTxt()].filter(Boolean).join('   ·   ');
  $('gPause').textContent = run.paused ? 'Reprendre' : 'Pause';
}

/* ---------- Boutons sur l'écran de course ---------- */
function xpRowEl() {
  let r = $('xpRow'); if (r) return r;
  const f = $('btnFocus'); if (!f) return null;
  r = document.createElement('div'); r.id = 'xpRow'; r.className = 'xpRow hide';
  r.innerHTML = '<button id="xpGiant">🔍 Vue géante</button><button id="xpHz">❤ Pouls cible</button>';
  f.after(r);
  const gl = document.createElement('div'); gl.id = 'ghostLine'; const sn = $('segNext'); if (sn) sn.after(gl);
  $('xpGiant').onclick = () => { run.giant = true; settings.giant = true; saveSettings(); render(); };
  $('xpHz').onclick = hzSheet;
  return r;
}
(function () {
  extend('render', 'boutons Vue géante et Pouls cible ; écart avec le fantôme', function (r0) {
    const out = r0();
    safe(() => {
      const r = xpRowEl(); if (r) r.classList.toggle('hide', !run.w);
      if (run.w && run.giant == null) run.giant = !!settings.giant;
      const hb = $('xpHz'); if (hb) { hb.classList.toggle('on', !!run.hz); hb.textContent = run.hz ? `❤ ${run.hz.lo}–${run.hz.hi}${run.hzAdj ? ' (' + (run.hzAdj > 0 ? '+' : '') + fmt1(toDisp(run.hzAdj)) + ')' : ''}` : '❤ Pouls cible'; }
      const gl = $('ghostLine'); if (gl) gl.textContent = ghostTxt();
      giantRender();
    });
    return out;
  });
})();

/* ---------- Bilan : courbes et comparaison avec la dernière fois ---------- */
function xpSeries(pts) { // [t, m, alt, hr, kmh?, inc?] → séries lissées
  if (!pts || pts.length < 3) return null;
  const out = [];
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dt = Math.max(1, b[0] - a[0]);
    const v = b[4] != null ? b[4] : (b[1] - a[1]) / dt * 3.6, inc = b[5] != null ? b[5] : null;
    out.push({ t: b[0], v: Math.max(0, Math.min(25, v)), hr: b[3] || 0, inc }); }
  return out;
}
function xpChartHTML(cur, prev) {
  // Trois graphiques séparés, alignés sur le même temps, chacun avec son échelle : vitesse, pouls, pente.
  const S = xpSeries(cur); if (!S) return '';
  const P = prev ? xpSeries(prev) : null, T = Math.max(S[S.length - 1].t, P ? P[P.length - 1].t : 0) || 1;
  const W = 600, L = 46, R = 10, PW = W - L - R, X = t => (L + t / T * PW).toFixed(1);
  const nice = (lo, hi, n) => { const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw || 1))), st = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= raw) || raw; const a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = []; for (let v = a; v <= b + 1e-9; v += st) out.push(+v.toFixed(2)); return out; };
  const fmtT = t => Math.round(t / 60) + ' min';
  const tStep = [60, 120, 300, 600, 900, 1200, 1800].find(k => T / k <= 7) || 3600, tTicks = []; for (let t = 0; t <= T + 1; t += tStep) tTicks.push(t);
  const panel = (title, unit, ticks, series, opts = {}) => {
    const H = opts.h || 120, top = 8, bot = opts.axis ? 22 : 6, ph = H - top - bot, lo = ticks[0], hi = ticks[ticks.length - 1] || 1;
    const Y = v => (top + ph - (v - lo) / ((hi - lo) || 1) * ph).toFixed(1);
    const grid = ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" stroke-opacity=".12"/><text x="${L - 6}" y="${+Y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".7">${Number.isInteger(v) ? v : v.toFixed(1)}</text>`).join('');
    const vgrid = tTicks.map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="${top}" y2="${top + ph}" stroke="currentColor" stroke-opacity=".07"/>` + (opts.axis ? `<text x="${X(t)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".7">${fmtT(t)}</text>` : '')).join('');
    const paths = series.map(sr => { const pts = sr.pts.filter(p => p[1] != null); if (pts.length < 2) return '';
      const d = pts.map((p, j) => (j ? 'L' : 'M') + X(p[0]) + ' ' + Y(Math.max(lo, Math.min(hi, p[1])))).join(' ');
      return sr.fill ? `<path d="${d} L${X(pts[pts.length - 1][0])} ${Y(lo)} L${X(pts[0][0])} ${Y(lo)} Z" fill="${sr.color}" fill-opacity=".25" stroke="${sr.color}" stroke-width="1.5"/>`
        : `<path d="${d}" fill="none" stroke="${sr.color}" stroke-width="${sr.w || 2}"${sr.dash ? ' stroke-dasharray="5 5" opacity=".6"' : ''} stroke-linejoin="round"/>`; }).join('');
    const leg = series.filter(sr => sr.lab).map(sr => `<span><i style="background:${sr.color};${sr.dash ? 'opacity:.6' : ''}"></i>${sr.lab}</span>`).join('');
    return `<div class="xpPanel"><div class="xpHd"><b>${title}</b> <span>${unit}</span>${leg ? `<div class="xpLeg">${leg}</div>` : ''}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title} en ${unit}">${grid}${vgrid}${paths}</svg></div>`;
  };
  const vs = S.map(p => [p.t, toDisp(p.v)]), vMax = Math.max(...vs.map(p => p[1]), 4);
  const hasHr = S.some(p => p.hr), hasPh = P && P.some(p => p.hr), hasInc = S.some(p => p.inc != null);
  const showOrder = [];
  const hrs = S.map(p => p.hr).filter(Boolean).concat(hasPh ? P.map(p => p.hr).filter(Boolean) : []);
  const panels = [['v']]; if (hasHr || hasPh) panels.push(['hr']); if (hasInc) panels.push(['inc']);
  const last = panels[panels.length - 1][0];
  let out = panel('Vitesse', uS(), nice(0, vMax * 1.05, 4), [{ pts: vs, color: '#e07b2e', w: 2.5 }], { axis: last === 'v' });
  if (hasHr || hasPh) out += panel('Pouls', 'bpm', nice(Math.min(...hrs) - 5, Math.max(...hrs) + 5, 4), [
    ...(hasPh ? [{ pts: P.filter(p => p.hr).map(p => [p.t, p.hr]), color: '#d64545', dash: true, lab: 'la dernière fois' }] : []),
    ...(hasHr ? [{ pts: S.filter(p => p.hr).map(p => [p.t, p.hr]), color: '#d64545', lab: hasPh ? 'aujourd\'hui' : '' }] : [])], { axis: last === 'hr' });
  if (hasInc) out += panel('Pente', '%', nice(0, Math.max(2, ...S.filter(p => p.inc != null).map(p => p.inc)), 2), [{ pts: S.filter(p => p.inc != null).map(p => [p.t, p.inc]), color: '#7d8a94', fill: true }], { h: 90, axis: true });
  return `<div class="xpChart">${out}</div>`;
}
function xpCompare(cur, prevPts, prevH) {
  const eff = pts => { const L = pts.filter(p => p[3] > 0); if (L.length < 6) return null; const t = pts[pts.length - 1][0] - pts[0][0], m = pts[pts.length - 1][1] - pts[0][1]; const hr = L.reduce((a, p) => a + p[3], 0) / L.length; return t > 120 && m > 200 ? { mpb: m / (hr * t / 60), hr: Math.round(hr) } : null; };
  const a = eff(cur), b = prevPts ? eff(prevPts) : null; if (!a) return '';
  const fmtM = x => x.toFixed(2).replace('.', ',');
  if (!b) return `<div class="endNote">❤ Ton cœur : ${fmtM(a.mpb)} m par battement en moyenne (${a.hr} bpm). La prochaine fois sur cette séance, je te dirai si ça s'améliore.</div>`;
  const d = (a.mpb / b.mpb - 1) * 100, when = prevH ? ' (' + new Date(prevH).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }) + ')' : '';
  return `<div class="endNote">❤ ${fmtM(a.mpb)} m par battement, contre ${fmtM(b.mpb)} la dernière fois${when}. ${Math.abs(d) < 2 ? 'Même efficacité : régulier.' : d > 0 ? `+${Math.round(d)} % : ton cœur travaille moins pour la même course, tu progresses 💪` : `${Math.round(d)} % : journée plus difficile (fatigue, chaleur, sommeil ?). Rien d'inquiétant sur une séance.`} <span class="stats" style="font-size:12px">(pouls moyen ${a.hr} contre ${b.hr})</span></div>`;
}
(function () {
  extend('showEndSheet', 'bilan : courbes et mètres par battement', function (se0, w, res, prev) {
    const out = se0();
    safe(() => {
      const tr = store.get('tracks', {}), pp = prev && tr[prev.date] ? tr[prev.date] : null;
      const html = xpChartHTML(res.pts, pp) + xpCompare(res.pts || [], pp, prev && prev.date);
      if (!html) return;
      const anchor = $('endBox').querySelector('.kpis'); if (anchor) anchor.insertAdjacentHTML('afterend', html); else $('endBox').insertAdjacentHTML('beforeend', html);
    });
    return out;
  });
})();


/* ---------- Courses : énergie et attaques ---------- */
const ATK = { sec: 30, boost: 1.5, cost: 30, min: 35 };
function enTick(dt) {
  if (!race.active || race.state !== 'run' || race.paused || race.o.kind === 'session') return;
  if (race.en == null) race.en = 100;
  const sdt = dt * XRATE, b = hrNow(), cap = hrCfg().cap || hzMax() - 8;
  let eff; const g = Race.gradeAt(race.course, Math.min(race.d, race.course.D - 1)); // effort : pouls par rapport au seuil, sinon vitesse « à plat » par rapport à ton allure de course
  if (b) eff = b / cap * 1.06; else eff = (race.v || 0) * (1 + 0.045 * Math.max(0, g)) / Math.max(5, settings.p.race);
  let d = eff > 1 ? -Math.min(3, (eff - 1) * 30) : eff < 0.94 ? Math.min(1.2, (0.94 - eff) * 12 + 0.25) : 0.05;
  const SM = race.smO === race.o ? race.sm : (race.smO = race.o, race.sm = typeof cmStatMul === 'function' ? safe2(cmStatMul) : null); // tes stats de coureur
  if (SM) d *= d < 0 ? (g >= 3 ? SM.climb : SM.flat) : SM.regen;
  if (race.atk) d = Math.min(0, d) - 0.9; // pendant une attaque, on ne récupère pas
  race.en = Math.max(0, Math.min(100, race.en + d * sdt));
  if (race.en < 15 && !race.redSaid) { race.redSaid = true; toast('🔋 Énergie dans le rouge : relâche un peu pour récupérer.', 5000); safe(() => Voice.ok() && Voice.say('Tu es dans le rouge : relâche un peu.')); }
  if (race.en > 40) race.redSaid = false;
  if (race.atk && race.t >= race.atk.until) atkEnd();
}
function atkStart() {
  if (!race.active || race.state !== 'run' || race.paused || race.atk) return; // permise même à vide : la jauge sert à te comprendre, pas à t'empêcher
  const base = ctl.mode === 2 && ctl.target ? ctl.target : race.setS, v = clampS(base + ATK.boost);
  if (v <= base + 0.2) return toast('Tu es déjà à la vitesse maximale du tapis.');
  const pos0 = [race.d, ...race.cpus.map(c => c.d)].sort((a, b) => b - a).indexOf(race.d) + 1;
  const fin = race.course.D - race.d <= 800;
  race.atk = { until: fin ? Infinity : race.t + ATK.sec * XRATE, prev: base, pos0, fin }; race.en = Math.max(0, (race.en ?? 100) - ATK.cost * (race.sm ? race.sm.atk : 1));
  const g = Race.gradeAt(race.course, Math.min(race.d + 8, race.course.D - 1));
  race.setS = v; race.manual = { b: apBucket(g), g, t: race.t, v, learned: true }; race.lastSentS = v; race.lastSendT = race.t;
  queue.push(() => setTarget(v, null)); beep();
  safe(() => Voice.say(fin ? 'Sprint final ! Jusqu\'à la ligne.' : 'Attaque ! Trente secondes.', true)); raceHUD();
}
function atkEnd() {
  const A = race.atk; race.atk = null; if (!A || !race.active) return;
  const pos = [race.d, ...race.cpus.map(c => c.d)].sort((a, b) => b - a).indexOf(race.d) + 1, gain = A.pos0 - pos;
  if (AP.on) { race.manual = null; race.lastSendT = race.t - SPEED_GAP * XRATE; } // le pilote reprend tout de suite
  else { race.setS = clampS(A.prev); race.lastSentS = race.setS; race.lastSendT = race.t; queue.push(() => setTarget(race.setS, null)); }
  toast(gain > 0 ? `⚡ Attaque réussie : ${gain} place${gain > 1 ? 's' : ''} gagnée${gain > 1 ? 's' : ''} !` : '⚡ Fin de l\'attaque : récupère.', 4000);
  safe(() => Voice.say(gain > 0 ? 'Attaque réussie. Récupère maintenant.' : 'Fin de l\'attaque. Récupère.', true));
}
function atkBtn() {
  const after = $('aPlus'); if (!after) return null;
  let b = $('aAtk'); if (!b) { b = document.createElement('button'); b.id = 'aAtk'; b.textContent = '⚡ Attaque'; after.after(b); b.onclick = atkStart; }
  return b;
}
(function () {
  extend('raceTick', 'énergie en course', function (t0, dt) { const r = t0(); safe(() => enTick(dt)); return r; });
  extend('raceHUD', 'énergie, attaque et fantôme dans le panneau de course', function (h0) {
    const r = h0();
    safe(() => {
      if (!arena.open || arena.mode !== 'race' || !race.active) return;
      const inf = $('aInfo'), sess = race.o && race.o.kind === 'session', E = race.en ?? 100;
      if (inf && race.state === 'run' && !sess) {
        const col = E > 60 ? '#4cc38a' : E > 30 ? '#f2c14e' : '#ff5a5a';
        inf.insertAdjacentHTML('beforeend', `<div style="margin-top:4px">🔋 Énergie <b>${Math.round(E)}</b>${race.atk ? (race.atk.fin ? ' · 🏁 sprint final' : ' · ⚡ attaque ' + Math.max(0, Math.ceil((race.atk.until - race.t) / XRATE)) + ' s') : ''}<div class="enBar"><i style="width:${E}%;background:${col}"></i></div></div>`);
      }
      if (inf && race.ghost && race.state === 'run') { const gd = Race.ghostAt(race.ghost.track, race.t); if (gd != null) { const diff = race.d - gd, sec = Math.round(Math.abs(diff) / Math.max(1.2, (race.v || 8) / 3.6)); inf.insertAdjacentHTML('beforeend', `<div>👻 <b style="color:${diff >= 0 ? '#4cc38a' : '#ff8a8a'}">${diff >= 0 ? '−' : '+'}${fmtTime(sec)}</b> ${diff >= 0 ? 'd\'avance' : 'de retard'} · ${race.ghost.last ? 'ta dernière fois' : race.ghost.who ? esc(race.ghost.who) : 'ton record'}</div>`); } }
      const b = atkBtn(); if (b) { b.classList.toggle('hide', sess || race.o.kind === 'pacer'); b.disabled = race.state !== 'run' || race.paused || !!race.atk; const finZ = race.course && race.course.D - race.d <= 800; b.textContent = race.atk ? (race.atk.fin ? '🏁 Sprint !' : '⚡ ' + Math.max(0, Math.ceil((race.atk.until - race.t) / XRATE)) + ' s') : finZ ? '🏁 Sprint final' : E < 20 ? '⚡ Attaque (à vide)' : '⚡ Attaque'; }
    });
    return r;
  });
  extend('startRace', 'énergie pleine au départ', async function (s0) { race.en = 100; race.atk = null; race.redSaid = false; return s0(); });
})();

/* ---------- Ambiance 3D au choix ---------- */
// « auto » : la météo de la course ; « carte » : la lumière d'origine de la carte ; sinon ciel:heure (anciens choix encore reconnus)
const AMB_OLD = { jour: 'clear:day', coucher: 'clear:sunset', nuit: 'clear:night', pluie: 'rain:day', brouillard: 'fog:dawn', neige: 'snow:day' };
const ambKey = () => { const a = AMB_OLD[settings.amb] || settings.amb || 'auto', [s, t] = a.split(':'); return a === 'carte' || (WX_SKY[s] && WX_TOD[t]) ? a : 'auto'; };
const ambName = k => k === 'auto' ? 'Au hasard (météo de la course)' : k === 'carte' ? 'La lumière de la carte' : WX_SKY[k.split(':')[0]][1] + ' · ' + WX_TOD[k.split(':')[1]][1];
(function () { extend('openArena', 'ambiance 3D choisie dans les réglages', function (o0, course, runners, focus, mode, wx) { const a = ambKey(); return o0(course, runners, focus, mode, a === 'auto' || (wx && wx.fix) ? wx : a === 'carte' ? null : { sky: a.split(':')[0], tod: a.split(':')[1] }); }); })(); // une météo choisie pour la course passe avant
function ambSelectHTML(id) { const c = ambKey(), op = (v, t) => `<option value="${v}" ${c === v ? 'selected' : ''}>${t}</option>`; return `<select id="${id}">${op('auto', '🎲 ' + ambName('auto'))}${op('carte', '🗺 ' + ambName('carte'))}${Object.entries(WX_SKY).map(([k, [ic, l]]) => `<optgroup label="${ic} ${l}">${Object.entries(WX_TOD).map(([t, [i2, l2]]) => op(k + ':' + t, `${ic} ${l} · ${i2} ${l2}`)).join('')}</optgroup>`).join('')}</select>`; }
function ambBind(id) { const s = $(id); if (s) s.onchange = e => { settings.amb = e.target.value; saveSettings(); document.querySelectorAll('.ambSel').forEach(x => { if (x !== e.target) x.value = settings.amb; }); toast('Ambiance des courses et séances 3D : ' + ambName(ambKey()) + '.'); }; }
// qualité de la 3D : choix du réglage, sinon haute sur ordinateur et moyenne sur tablette ou téléphone
function gfxLevel() {
  const g = settings.gfx === 'simple' ? 'basse' : settings.gfx;
  if (['haute', 'moyenne', 'basse'].includes(g)) return g;
  return matchMedia('(pointer: coarse)').matches ? 'moyenne' : 'haute';
}
(function () {
  const lp = $('sLoop'); const card = lp && lp.closest('.card');
  if (card && !$('sAmb')) { card.insertAdjacentHTML('afterend', `<div class="card" style="font-size:14px"><b>🌤 Ambiance 3D</b><div class="stats" style="margin:4px 0 8px">Pour les courses et les séances en 3D. Toutes les cartes acceptent toutes les météos (sauf la neige dans le désert). « Au hasard » garde la météo propre à chaque course.</div>${ambSelectHTML('sAmb')}<div style="margin-top:10px"><b>🎬 Qualité de l'image</b><div class="stats" style="margin:2px 0 6px">Haute : halo des lumières, ombres douces dans les recoins, flou du lointain, relief. Moyenne : sans les ombres des recoins. Basse : rendu direct, sans ombres ni petits décors. L'app baisse d'elle-même si l'image saccade.</div><select id="sGfx" onchange="settings.gfx=this.value;saveSettings()">${[['auto', 'Automatique'], ['haute', 'Haute'], ['moyenne', 'Moyenne'], ['basse', 'Basse']].map(([v, l]) => `<option value="${v}" ${(settings.gfx === 'simple' ? 'basse' : settings.gfx || 'auto') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>`); $('sAmb').classList.add('ambSel'); ambBind('sAmb'); }
  extend('renderRaces', "choix de l'ambiance en haut de l'onglet Courses", function (r0) {
    const r = r0();
    safe(() => { const t = $('t-race'); if (!t || $('rAmb')) return; t.insertAdjacentHTML('afterbegin', `<div class="card" style="display:flex;gap:10px;align-items:center;font-size:14px;margin-bottom:10px"><span style="flex:none">🌤 Ambiance</span>${ambSelectHTML('rAmb')}</div>`); $('rAmb').classList.add('ambSel'); ambBind('rAmb'); });
    return r;
  });
})();
safe(() => { renderAll(); render(); });
