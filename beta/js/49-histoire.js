/* PeakRun Career · L'histoire de la saison
   Quatre coureurs du peloton deviennent des personnages (rival, allié, légende, talent) et l'entraîneuse Odile tient le carnet.
   Les scènes naissent de tes vrais résultats et de tes choix ; les rivaux changent : ils apprennent, ralentissent, te suivent d'une division
   à l'autre, prennent leur retraite. Tout est dans C.story (carrière du profil). Rien ne s'ouvre pendant une course ou une séance,
   et rien ne touche la vitesse du tapis. Textes : i18n/histoire.js. */
const stL = typeof LANG !== 'undefined' && LANG === 'en' ? 1 : 0, stU = (k, o = {}) => (Array.isArray(ST_UI[k][0]) ? ST_UI[k][o.i] : ST_UI[k])[stL].replace(/\{(\w+)\}/g, (m, x) => o[x] ?? m);
const ST_ROLES = ['R', 'A', 'L', 'T'], ST_T = ['feu', 'glace', 'soleil'], stC = (C, r) => C.cast.find(c => c.id === (C.story && C.story.who[r])), stTemper = c => ST_T[Race.hash('tp' + c.id) % 3], stArch = c => T(Race.ARCH[c.arch].label);

/* ---------- Choisir et garder les personnages ---------- */
function stPick(C, r) { // le coureur de la division qui convient le mieux au rôle
  const me = getRating(), used = new Set(Object.values(C.story.who)), F = crField(C).filter(c => !used.has(c.id)); if (!F.length) return null;
  const sc = { R: c => Math.abs(c.v / me - 1.025) * 10 + (c.age > 7 ? 1 : 0), A: c => Math.abs(c.v / me - 0.975) * 10 + (c.age > 8 ? 1 : 0), L: c => -c.age - c.v / 40, T: c => c.age + Math.abs(c.v / me - 1) }[r];
  return F.sort((a, b) => sc(a) - sc(b))[0].id;
}
function stFollow(C, c) { // ce personnage te suit dans ta division : il prend la place d'un autre coureur, qui prend la sienne
  if (!c || c.ret || c.div === C.div) return; const used = new Set(Object.values(C.story.who)), o = C.cast.filter(x => !x.ret && x.div === C.div && !used.has(x.id)).sort((a, b) => Math.abs(a.v - c.v) - Math.abs(b.v - c.v))[0]; if (!o) return; o.div = c.div; c.div = C.div;
}
function stInit(C) {
  C.story = { v: 1, s: C.season, who: {}, rel: {}, q: [], n: {}, log: [], evo: [], duel: null, th: 'debut', ths: ['debut'] };
  for (const r of ST_ROLES) C.story.who[r] = stPick(C, r); stPush(C, 'open_debut'); return C.story;
}
const stGet = C => C.story && C.story.v === 1 ? C.story : stInit(C);
function stPush(C, k, x) { const S = C.story; if (!ST_TXT[k]) return; S.q.push({ k, s: C.season, who: { ...S.who }, tp: stC(C, 'R') ? stTemper(stC(C, 'R')) : 'feu', ...(x || {}) }); S.q = S.q.slice(-8); }
const stRel = (C, r, d) => { const id = C.story.who[r]; if (id) C.story.rel[id] = Math.max(-4, Math.min(6, (C.story.rel[id] || 0) + d)); };
function stEvo(C, k, r, o) { const c = stC(C, r); if (c) C.story.evo = [{ s: C.season, k, id: c.id, ...(o || {}) }, ...C.story.evo].slice(0, 24); }
const stSpeed = (c, f, lo, hi) => { const me = getRating(); c.v = +Math.max(me * lo, Math.min(me * hi, c.v * f)).toFixed(2); };

/* ---------- Après une épreuve : les rivaux réagissent, de nouvelles pages s'écrivent ---------- */
function stAfterRace(C, ev, me, rows) {
  const S = stGet(C), R = stC(C, 'R'), n = crMyRes(C).length, H = R && C.h2h[R.id], left = C.cur.evs.filter(e => !C.cur.res[e.i]).length, out = [], rk = id => { const r = rows.find(x => x.id === id); return r ? r.rank || 99 : null; }, mine = me.rank || 99;
  if (S.s !== C.season) { S.s = C.season; S.n = {}; } const once = (k, x) => { if (!S.n[k]) { S.n[k] = 1; stPush(C, x || k, { ev: ev.nm }); return true; } };
  // le duel promis
  if (S.duel) { const D = S.duel; { const c = C.cast.find(x => x.id === D.id), r = rk(D.id); if (c && r != null) { S.duel = null; const w = mine < r; stPush(C, (w ? 'duelw_' : 'duell_') + stTemper(c)); stRel(C, 'R', w ? 1 : 0); } } }
  // le rival apprend de ses défaites, ou se repose sur son avance
  if (R && H && H.s === C.season) {
    const tot = H.sw + H.sl; if (H.sw >= 2 && H.sw > H.sl && !S.n.learn) { S.n.learn = 1; const weak = (safe2(() => crAdapt(C)) || {}).weak || [], a = weak.includes('cotes') ? 'grimpeur' : weak.includes('seuil') ? 'finisseur' : R.arch === 'regulier' ? 'partant' : 'regulier'; if (R.arch !== a) { R.arch = a; stEvo(C, 'learn', 'R', { a }); stPush(C, 'learn_' + a); out.push(stU('ev_learn', { R: R.nm, a: stArch(R) })); } }
    const beat = rk(R.id) != null && mine < rk(R.id); if (rk(R.id) != null) { stSpeed(R, beat ? 1.008 : H.sl >= 3 && H.sl > H.sw + 1 ? 0.994 : 1.001, 0.92, 1.1); if (beat && tot >= 2 && !S.n.up) { S.n.up = 1; stEvo(C, 'up', 'R'); out.push(stU('ev_up', { R: R.nm })); } if (!beat && H.sl === 3 && H.sw === 0) { stEvo(C, 'calm', 'R'); out.push(stU('ev_calm', { R: R.nm })); } }
  }
  const Tt = stC(C, 'T'), A = stC(C, 'A'), L = stC(C, 'L'); if (Tt) stSpeed(Tt, (S.rel[Tt.id] || 0) > 0 ? 1.006 : 1.003, 0.85, 1.12); if (A) stSpeed(A, (S.rel[A.id] || 0) > 0 ? 1.004 : 1.001, 0.88, 1.06); if (L) L.v = +(L.v * 0.998).toFixed(2);
  // les pages de la saison, dans l'ordre
  if (n >= 1) once('first', mine <= 5 ? 'first_good' : mine <= 10 ? 'first_mid' : 'first_bad'); if (n >= 2 && A) once('ami'); if (n >= 3 && R && left > 0) once('duel', 'duel_' + stTemper(R)); if (n >= 4 && Tt) once('talent'); if (n >= 5 && L) once('banc');
  if (n >= 2 && ev.i >= C.cur.evs.length / 2 - 1) once('mid', crRank(C).rank <= 5 ? 'mid_good' : 'mid_bad'); if (left >= 1 && left <= 3 && n >= 2) once('final', crRank(C).rank <= 3 ? 'final_good' : 'final_mid');
  return out;
}

// les séances d'entraînement font aussi avancer l'histoire : chaque case franchie sur la carte compte
if (typeof crMapClear === 'function') extend('crMapClear', 'histoire : des pages arrivent aussi entre les courses', function (next, C) {
  safe(() => { const S = stGet(C); if (S.s !== C.season) { S.s = C.season; S.n = {}; } const p = S.n.step = (S.n.step || 0) + 1; for (const [k, m, r] of [['ami', 3, 'A'], ['talent', 9, 'T'], ['banc', 15, 'L']]) if (p >= m && !S.n[k] && stC(C, r)) { S.n[k] = 1; stPush(C, k); break; } }); return next();
});

/* ---------- Fin de saison : on tourne la page ---------- */
function stSeasonEnd(C) { // appelée une fois la nouvelle saison ouverte
  const S = stGet(C), h = C.hall[C.hall.length - 1] || {}, old = { ...S.who }, who0 = r => C.cast.find(c => c.id === old[r]), T0 = who0('T'), L0 = who0('L'), ranks = {}; S.q = S.q.filter(x => /^end_|^coda/.test(x.k)); S.duel = null; S.n = {}; S.s = C.season;
  const push = (k, x) => stPush(C, k, { s: h.s, who: old, ...(x || {}) });
  push(h.rank === 1 ? 'end_win' : h.up ? 'end_up' : h.down ? 'end_down' : 'end_stay');
  if (S.th === 'legende' && L0) { push('coda_legende'); if (!L0.ret) { L0.ret = h.s; C.cast.push(crTalent(C, L0.div, true, 'st' + C.season + L0.id)); } }
  if (S.th === 'releve' && T0) { const H = C.h2h[T0.id]; push(H && H.sl > H.sw ? 'coda_releve_l' : 'coda_releve_w'); }
  // rival et allié te suivent ; ceux qui partent à la retraite laissent une chaise vide
  let fresh = false; for (const r of ['R', 'A']) { const c = who0(r); if (!c || c.ret) { if (c) push('adieu', { x: c.id }); S.who[r] = null; S.who[r] = stPick(C, r); if (r === 'R') fresh = true; } else stFollow(C, c); }
  for (const r of ['L', 'T']) { const c = who0(r); if (r === 'T' || !c || c.ret || c.div !== C.div) { S.who[r] = null; S.who[r] = stPick(C, r); } }
  // le rival s'entraîne tout l'hiver selon votre bilan : ni largué, ni hors de portée
  const R = stC(C, 'R'); if (R) { const H = C.h2h[R.id] || { sw: 0, sl: 0 }, me = getRating(), goal = me * (1.015 + Math.max(-0.02, Math.min(0.03, (H.sw - H.sl) * 0.006))); R.v = +(R.v * 0.35 + goal * 0.65).toFixed(2); (R.vh = R.vh || []).length && (R.vh[R.vh.length - 1][1] = R.v); }
  const Lg = stC(C, 'L'), last = S.ths.slice(-2), can = [h.up && 'montee', h.down && 'chute', Lg && Lg.age >= 7 && C.season >= 3 && 'legende', h.rank <= 5 && !h.up && 'titre', 'releve', 'titre', 'montee'].filter(Boolean);
  S.th = can.find(x => ['montee', 'chute'].includes(x) && (x === 'montee' ? h.up : h.down)) || can.find(x => !last.includes(x) && !(x === 'montee' && !h.up) && !(x === 'titre' && h.rank > 5)) || 'releve'; S.ths = [...S.ths, S.th].slice(-6);
  if (fresh && R) stPush(C, 'newriv'); stPush(C, 'open_' + S.th);
}

/* ---------- Effets des choix ---------- */
const ST_FX = {
  ami: C => { stRel(C, 'A', 2); const A = stC(C, 'A'); if (A) stSpeed(A, 1.01, 0.88, 1.06); if (!C.bonus || !(C.bonus.left > 0)) C.bonus = { mult: 1.05, left: 2, nm: stU('bonus') }; }, ami_non: C => stRel(C, 'A', -1),
  talent: C => { stRel(C, 'T', 2); const c = stC(C, 'T'); if (c) stSpeed(c, 1.015, 0.85, 1.12); }, talent_non: C => stRel(C, 'T', -1), banc: C => stRel(C, 'L', 2), banc2: C => stRel(C, 'L', 1),
  duel: C => { stRel(C, 'R', 1); const id = C.story.who.R; if (id) C.story.duel = { id }; }, duel_non: C => stRel(C, 'R', -2)
};
extend('crObj', 'histoire : le duel accepté devient l\'objectif de l\'épreuve', function (next, C, ev) { const D = C.story && C.story.duel, c = D && C.cast.find(x => x.id === D.id); return c && !c.ret && c.div === C.cur.div ? { k: 'rival', id: c.id, nm: c.nm } : next(); });
extend('careerFinish', 'histoire : les personnages réagissent à la course', function (next, rows, me) {
  const k = race.o && race.o.career, demo = isDemo(); let h = next(); if (!k || demo) return h;
  safe(() => { const C = crGet(), ev = C.cur.evs.find(e => e.i === k.i); if (!ev || !C.cur.res[k.i] || !C.cur.res[k.i].me) return; const out = stAfterRace(C, ev, me, rows); crSave(C);
    if (out.length || C.story.q.length) h += `<div class="rbox stEnd" data-noi18n>${out.map(x => `<div>${esc(x)}</div>`).join('')}${C.story.q.length ? `<div><b>📖 ${stU('neu')}</b></div>` : ''}</div>`; });
  return h;
});
extend('crEndSeason', 'histoire : fin de chapitre, personnages de la saison suivante', function (next, C) { safe(() => stGet(C)); const r = next(); safe(() => stSeasonEnd(C)); return r; });

/* ---------- Portraits et décors dessinés ---------- */
function stFace(id, c, o = {}) { // portrait dessiné, toujours le même pour un même personnage
  const r = k => Race.hash('fc' + k + id), pk = (L, k) => L[r(k) % L.length], od = id === 'M', sk = od ? '#e3b493' : pk(['#f0c8a4', '#dba67c', '#b97d54', '#8a5636', '#6a3f28'], 's'), hc = od ? '#c9ccd2' : c && c.age >= 8 ? '#b9bcc2' : pk(['#2b1d17', '#5a3723', '#9a5b2a', '#d3a14c', '#1a1a22', '#7d2f22'], 'h'), top = od ? '#126c76' : (c && c.col) || '#ff8a3d', sty = od ? 5 : r('y') % 5, m = o.mood || 0;
  const back = ['', '<path d="M27 40Q22 84 34 92H86Q98 84 93 40Z" fill="H"/>', '<path d="M84 34q22 6 16 34q-3 12-12 16q8-22-8-36Z" fill="H"/>', '', '<circle cx="60" cy="42" r="37" fill="H"/>', '<circle cx="60" cy="13" r="12" fill="H"/>'][sty].replace(/H/g, hc);
  const front = ['<path d="M31 50Q29 18 60 17Q91 18 89 50Q84 34 66 33Q42 32 31 50Z" fill="H"/>', '<path d="M30 56Q27 17 60 16Q93 17 90 56Q86 38 60 32Q40 36 30 56Z" fill="H"/>', '<path d="M31 50Q30 17 61 17Q92 18 89 48Q76 30 52 32Q38 36 31 50Z" fill="H"/>', '<path d="M31 46Q31 21 60 20Q89 21 89 46Q80 33 60 33Q40 33 31 46Z" fill="H"/><path d="M30 41Q60 30 90 41V48Q60 37 30 48Z" fill="K"/>', '<path d="M32 46Q36 24 60 24Q84 24 88 46Q74 34 60 35Q46 34 32 46Z" fill="H"/>', '<path d="M31 48Q31 20 60 19Q89 20 89 48Q80 34 60 34Q40 34 31 48Z" fill="H"/>'][sty].replace(/H/g, hc).replace(/K/g, top);
  const br = m < 0 ? ['M42 48L55 52', 'M78 48L65 52'] : m > 0 ? ['M42 49Q48 44 55 48', 'M78 49Q72 44 65 48'] : ['M42 50Q48 47 55 49', 'M78 50Q72 47 65 49'], mo = m < 0 ? 'M51 76Q60 72 69 76' : m > 0 ? 'M49 73Q60 83 71 73' : 'M51 75Q60 78 69 75';
  return `<svg viewBox="0 0 120 130" aria-hidden="true" class="stFace">${back}<path d="M8 130Q12 101 45 98H75Q108 101 112 130Z" fill="${top}"/><path d="M8 130Q12 101 45 98L60 130Z" fill="#fff" opacity=".12"/><path d="M48 82V100Q60 110 72 100V82Z" fill="${sk}"/><path d="M48 90Q60 99 72 90V96Q60 104 48 96Z" fill="#000" opacity=".16"/><ellipse cx="31" cy="58" rx="5" ry="8" fill="${sk}"/><ellipse cx="89" cy="58" rx="5" ry="8" fill="${sk}"/><path d="M32 48Q32 24 60 24Q88 24 88 48V62Q86 90 60 93Q34 90 32 62Z" fill="${sk}"/><path d="M60 24Q88 24 88 48V62Q86 90 60 93Q80 76 74 44Q70 28 60 24Z" fill="#000" opacity=".08"/>${front}<path d="${br[0]}M${br[1].slice(1)}" stroke="${hc}" stroke-width="3" stroke-linecap="round" fill="none"/><ellipse cx="49" cy="58" rx="3" ry="4" fill="#1b2430"/><ellipse cx="71" cy="58" rx="3" ry="4" fill="#1b2430"/>${od ? '<g fill="none" stroke="#3a3f49" stroke-width="2"><circle cx="49" cy="58" r="9"/><circle cx="71" cy="58" r="9"/><path d="M58 58H62"/></g>' : ''}<path d="M60 60L57 68H61" stroke="#000" stroke-opacity=".25" stroke-width="2" fill="none" stroke-linecap="round"/><path d="${mo}" stroke="#7a3a33" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`;
}
const ST_SKY = { aube: ['#f7c6a0', '#e98f7b', '#7a5f8a', '#46466d', '#2b2f4d', '#ffe9c4'], jour: ['#dff1f0', '#a9d6d2', '#6fa9a2', '#3f7f7c', '#235a5c', '#fff6d8'], soir: ['#f3b267', '#d9694a', '#7c3f56', '#4b2c4a', '#2a1c36', '#ffe0a3'], pluie: ['#a9b9c2', '#7f949f', '#5b7180', '#3f5462', '#293a47', ''], nuit: ['#27405c', '#1b2f49', '#16263c', '#101c2e', '#0a1320', '#e8eefb'] };
function stScene(m) { const [a, b, c, d, e, s] = ST_SKY[m] || ST_SKY.jour, R = (k, y, h) => { let p = `M0 200V${y}`; for (let x = 0; x <= 400; x += 25) p += `L${x} ${(y - h * ((Race.hash(m + k + x) % 100) / 100)).toFixed(0)}`; return p + 'V200Z'; }; let x = ''; if (m === 'pluie') for (let i = 0; i < 46; i++) { const px = Race.hash('p' + i) % 420, py = Race.hash('q' + i) % 190; x += `<path d="M${px} ${py}l-5 16" stroke="#dfe9ee" stroke-opacity=".4" stroke-width="1.5"/>`; } if (m === 'nuit') for (let i = 0; i < 30; i++) x += `<circle cx="${Race.hash('e' + i) % 400}" cy="${Race.hash('f' + i) % 90}" r="${1 + i % 2 * .6}" fill="#fff" opacity=".7"/>`;
  return `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="stg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="200" fill="url(#stg)"/>${s ? `<circle cx="300" cy="${m === 'nuit' ? 42 : 78}" r="${m === 'nuit' ? 14 : 24}" fill="${s}"/>` : ''}<path d="${R(1, 132, 46)}" fill="${c}"/><path d="${R(2, 158, 36)}" fill="${d}"/><path d="${R(3, 184, 22)}" fill="${e}"/>${x}</svg>`; }

/* ---------- Lire une page ---------- */
const stName = (C, x, r) => { const c = C.cast.find(y => y.id === (r === 'X' ? x.x : (x.who || C.story.who)[r])); return c ? c.nm : '…'; };
const stFill = (C, x, t) => t.replace(/\{(ev|D|[RALTX])\}/g, (m, k) => k === 'ev' ? T(x.ev || '') : k === 'D' ? T(CDIV[C.div].nm) : stName(C, x, k));
function stSheet() { let s = $('stSheet'); if (!s) { s = document.createElement('div'); s.id = 'stSheet'; s.className = 'sheet hide'; s.setAttribute('data-noi18n', ''); s.innerHTML = '<div class="sheetBox stBox" id="stBox" role="dialog" aria-modal="true"></div>'; document.body.appendChild(s); } return s; }
function stPlay(x, replay, end) {
  if (run.w || race.active) return toast('Termine d\'abord la séance en cours.'); const C = crGet(), S = ST_TXT[x.k], B = (stSheet(), $('stBox')); if (!S) return; let i = 0, ans = null; const L = S.l.map(([w, ...t]) => [w, stFill(C, x, t[stL])]);
  const close = () => { if (!replay) { const S0 = C.story; S0.q = S0.q.filter(y => y !== x); S0.log = [{ k: x.k, s: x.s, who: x.who, ev: x.ev, x: x.x, tp: x.tp, c: x.c }, ...S0.log].slice(0, 80); crSave(C); } $('stSheet').classList.add('hide'); safe(renderHome); if (end) end(); };
  const draw = () => { const ln = ans || L[i], w = ln[0], c = w && w !== 'M' ? C.cast.find(y => y.id === (x.who || {})[w]) : null, last = ans || i === L.length - 1, ask = last && !ans && S.c && !(replay || x.c != null), bad = /pluie/.test(S.m) || (w === 'R' && /duel_feu|duell_/.test(x.k)) ? -1 : /aube|jour/.test(S.m) ? 1 : 0;
    B.innerHTML = `<div class="stArt">${stScene(S.m)}${w ? stFace(w === 'M' ? 'M' : (x.who || {})[w], c, { mood: w === 'M' && bad < 0 ? 0 : bad }) : ''}</div><div class="stTx"><div class="stH"><span>${stU('season', { n: x.s })} · ${esc(S.t[stL])}</span><button id="stSkip">${stU(last && !ask ? 'close' : 'skip')}</button></div>${w ? `<div class="stWho"><b>${w === 'M' ? 'Odile' : esc(c ? c.nm : '…')}</b> <span>${w === 'M' ? '' : stU(w)}</span></div>` : ''}<p class="${w ? '' : 'nar'}" aria-live="polite">${esc(ln[1])}</p>
      ${ask ? `<div class="stAsk">${S.c.map((o, j) => `<button data-c="${j}">${esc(o[stL])}</button>`).join('')}</div>` : `<div class="stGo"><span class="stDots">${L.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</span><button class="primary" id="stNext">${stU(last ? 'close' : 'next')}</button></div>`}</div>`;
    const go = () => { if (last && !ask) return close(); if (!last) { i++; draw(); } }; if ($('stNext')) { $('stNext').onclick = go; $('stNext').focus({ preventScroll: true }); }
    $('stSkip').onclick = () => { if (S.c && !ans && x.c == null && !replay) { i = L.length - 1; if (ask) { x.c = 1; safe(() => ST_FX[S.c[1][2]](C)); return close(); } return draw(); } close(); };
    B.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const o = S.c[+b.dataset.c]; x.c = +b.dataset.c; safe(() => ST_FX[o[2]](C)); ans = [o[3], stFill(C, x, o[4 + stL])]; draw(); }); };
  if (replay && S.c && x.c != null) { const o = S.c[x.c]; L.push([o[3], stFill(C, x, o[4 + stL])]); } draw(); $('stSheet').classList.remove('hide');
}
function stRead() { const C = crGet(), S = stGet(C); if (S.q.length) stPlay(S.q[0], false, () => { if (crGet().story.q.length) setTimeout(stRead, 150); }); }

/* ---------- Le carnet ---------- */
function stBook() {
  const C = crGet(), S = stGet(C), B = (stSheet(), $('stBox')), me = getRating(), rel = n => ST_UI.rel[n <= -2 ? 0 : n < 2 ? 1 : n < 4 ? 2 : 3][stL];
  const evo = e => { const c = C.cast.find(x => x.id === e.id); return c ? stU('ev_' + e.k, { R: c.nm, a: e.a ? T(Race.ARCH[e.a].label) : '' }) : ''; };
  B.innerHTML = `<div class="stTx stBk"><div class="stH"><h3>${stU('book')}</h3><button id="stSkip">${stU('close')}</button></div><h4>${stU('who')}</h4><div class="stCast">${ST_ROLES.map(r => { const c = stC(C, r); if (!c) return ''; const h = C.h2h[c.id], n = S.rel[c.id] || 0, d = (c.v / me - 1) * 100; return `<div class="stP"><div class="stAv">${stFace(c.id, c, { mood: n < -1 ? -1 : n > 1 ? 1 : 0 })}</div><div><b>${esc(c.nm)}</b> <em>${stU(r)}</em><div>${r === 'R' ? ST_UI[stTemper(c)][stL] + ' · ' : ''}${stU('strong', { a: stArch(c) })} · ${rel(n)}</div><div class="stLv"><span>${stU('lv')}</span><i style="--p:${Math.max(3, Math.min(97, 50 + d * 4)).toFixed(0)}%"><u></u></i><small>${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1).replace('.', stL ? '.' : ',')} %</small></div><small>${h && h.s === C.season && h.sw + h.sl ? stU('h2h', { w: h.sw, l: h.sl }) : stU('never')}</small>${S.evo.filter(e => e.id === c.id).slice(0, 2).map(e => `<small class="stE">↻ ${stU('season', { n: e.s })} : ${esc(evo(e))}</small>`).join('')}</div></div>`; }).join('')}</div>
    <h4>${stU('pages')}</h4><div class="stLog">${S.log.length ? S.log.map((x, j) => `<button data-p="${j}"><small>${stU('season', { n: x.s })}</small><b>${esc(ST_TXT[x.k] ? ST_TXT[x.k].t[stL] : '')}</b></button>`).join('') : `<p>${stU('none')}</p>`}</div></div>`;
  $('stSkip').onclick = () => $('stSheet').classList.add('hide'); B.querySelectorAll('[data-p]').forEach(b => b.onclick = () => stPlay(S.log[+b.dataset.p], true, stBook)); $('stSheet').classList.remove('hide'); B.scrollTop = 0;
}

/* ---------- Dans l'accueil et en course ---------- */
extend('renderHome', 'histoire : la page du moment, sous ton athlète', function (next) {
  const r = next(); safe(() => { const top = $('gTop'), g = top && top.querySelector('.ghome'); if (!g) return; const C = crGet(), S = stGet(C), x = S.q[0], X = x && ST_TXT[x.k], w = x ? (X.l.find(l => l[0]) || ['M'])[0] : 'M', c = w !== 'M' && x ? C.cast.find(y => y.id === x.who[w]) : null, R = stC(C, 'R'), old = $('stCard'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'stCard'; d.className = 'gcard gwide stCard' + (x ? ' new' : ''); d.setAttribute('data-noi18n', '');
    d.innerHTML = `${stScene(x ? X.m : 'soir')}<div class="stAv">${stFace(w === 'M' ? 'M' : x.who[w], c)}</div><div class="stCt"><small>${x ? stU('season', { n: x.s }) + ' · ' + stU('chap', { n: S.log.filter(y => y.s === x.s).length + 1 }) : stU('book')}</small><b>${x ? esc(X.t[stL]) : S.duel && R ? esc(stU('hookduel', { R: R.nm })) : stU('hook')}</b></div><div class="stBt">${x ? `<button class="primary" id="stGo">${stU('read')}</button>` : ''}<button id="stBk">${stU('open')}</button></div>`;
    const h = g.querySelector('.ghero'); h ? h.after(d) : g.prepend(d); if ($('stGo')) $('stGo').onclick = stRead; $('stBk').onclick = stBook; }); return r;
});
extend('showCeremony', 'histoire : l\'épilogue suit la remise des prix', function (next) { const r = next(); safe(() => { const b = $('cereGo'); if (!b) return; const f = b.onclick; b.onclick = e => { f && f(e); setTimeout(() => { if (!run.w && !race.active && !document.querySelector('.sheet:not(.hide)')) stRead(); }, 4600); }; }); return r; });
const stSay = c => { const C = crGet(), r = ST_ROLES.find(k => C.story && C.story.who[k] === c.id); return r === 'R' ? ST_RACE[stTemper(C.cast.find(x => x.id === c.id) || c)] : ST_RACE[r]; };
extend('startRace', 'histoire : répliques remises à zéro', function (next) { Object.assign(RM, { st: {}, stT: 0, stN: 0 }); return next(); });
extend('raceTick', 'histoire : tes personnages te parlent en course', function (next) {
  const r = next(); safe(() => {
    if (!race.active || race.state !== 'run' || !race.o || race.o.kind !== 'career') return; const now = performance.now(), C = crGet(), W = C.story && C.story.who; if (!W || !RM.st) return;
    if (!RM.st.go && race.d > 25) { RM.st.go = 1; const c = race.cpus.find(x => x.id === W.R); if (c) { rmShow('« ' + stSay(c)[0][stL] + ' »', c.name, 'st', true); RM.stT = now; } }
    for (const k of ST_ROLES) { const c = race.cpus.find(x => x.id === W[k]); if (!c || c.time != null) continue; const g = race.d - c.d, a = RM.st[k]; if (Math.abs(g) < 6) continue; const s = g > 0; if (a === undefined) { RM.st[k] = s; continue; }
      if (s !== a) { RM.st[k] = s; const q = k + s; if (race.d > 200 && !RM.st[q] && RM.stN < 5 && now - RM.stT > 25000) { RM.st[q] = 1; RM.stN++; RM.stT = now; rmShow('« ' + stSay(c)[s ? 1 : 2][stL] + ' »', c.name, s ? 'up' : 'down', true); } } } }); return r;
});
safe(() => { if ($('t-car') && !$('t-car').classList.contains('hide')) renderHome(); });
