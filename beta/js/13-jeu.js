/* PeakRun Career · Accueil du jeu : athlète, objectifs, défis, vestiaire, cérémonie (chargé seulement par /career/) */
/* ---------- Petits outils de jeu ---------- */
const cl01 = x => Math.max(0, Math.min(1, x));
function athAvatarSVG(a, size = 64) { // coureur stylisé aux couleurs de l'équipement choisi
  const sh = a.shirt || '#ff8a3d', so = a.shoes || '#f2f2f2', ve = a.vest, hat = a.hat;
  const hatC = hat === 'tuque' ? '#c0392b' : hat === 'bandeau' ? '#ffffff' : hat === 'couronne' ? '#e8c547' : '#222';
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="32" cy="32" r="31" fill="#ffffff10"/>
    <path d="M26 40 L20 52 M36 40 L44 50" stroke="#e9c4a2" stroke-width="5" stroke-linecap="round"/>
    <path d="M17 54 h8 M41 52 h8" stroke="${so}" stroke-width="5" stroke-linecap="round"/>
    <rect x="23" y="22" width="18" height="20" rx="7" fill="${sh}"/>${ve ? `<rect x="23" y="22" width="18" height="20" rx="7" fill="${ve}" opacity=".75"/><rect x="30" y="22" width="4" height="20" fill="${sh}"/>` : ''}
    <path d="M24 27 L15 35 M40 27 L48 21" stroke="${sh}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="32" cy="15" r="7" fill="#e9c4a2"/>
    ${hat === 'casquette' ? `<path d="M25 13 a7 6 0 0 1 14 0 z" fill="${hatC}"/><rect x="36" y="11.5" width="8" height="2.5" rx="1" fill="${hatC}"/>` : hat === 'tuque' ? `<path d="M25 14 a7 7 0 0 1 14 0 z" fill="${hatC}"/><circle cx="32" cy="6" r="2.6" fill="#fff"/>` : hat === 'bandeau' ? `<rect x="25" y="11" width="14" height="3" fill="${hatC}"/>` : hat === 'couronne' ? `<path d="M26 10 l2 -5 l4 4 l4 -4 l2 5 z" fill="${hatC}"/>` : ''}
    ${a.lamp ? `<circle cx="38" cy="12" r="2" fill="#fff6c0"/>` : ''}
  </svg>`;
}
/* ---------- L'entraînement nourrit la carrière (bourses d'entraînement, séances manquées) ---------- */
function crTrainSync() {
  if (isDemo() && !UNT_SAVE) return null;
  const C = crGet(), mult = 1 + 0.5 * C.cur.div, now = Date.now();
  if (!C.paid) { C.paid = []; C.trainT0 = new Date(now - 7 * 864e5).toISOString(); } // la première fois : la dernière semaine compte
  const t0 = Date.parse(C.trainT0), seen = new Set(C.paid), got = [];
  for (const x of store.get('history', [])) {
    if (Date.parse(x.date) < t0 || seen.has(x.date) || x.rank) continue; // les courses rapportent déjà leur bourse
    const plan = x.id && done[x.id];
    got.push([x.date, Math.round((x.bike ? 25 + (x.sec || 0) / 60 * 1.2 : 25 + 6 * (x.km || 0) + (x.dplus || 0) / 20) * mult * (plan ? 1.5 : 1)), plan ? 'plan' : 'run']);
  }
  for (const x of safe2(() => musLog()) || []) { if (Date.parse(x.date) < t0 || seen.has(x.date)) continue; got.push([x.date, Math.round((x.id === 'pilates' ? 40 : 50) * mult), 'mus']); }
  let changed = false, pop = null;
  if (got.length) {
    const sum = got.reduce((a, g) => a + g[1], 0), nP = got.filter(g => g[2] === 'plan').length, nM = got.filter(g => g[2] === 'mus').length;
    C.cash += sum; C.paid = C.paid.concat(got.map(g => g[0])).slice(-400); changed = true;
    crNews(C, `Bourse d'entraînement : +${cMoney(sum)} pour ${got.length} séance${got.length > 1 ? 's' : ''}${nP ? ` (dont ${nP} du programme, +50 %)` : ''}${nM ? `, muscu et pilates compris` : ''}.`);
    pop = ['💰', 'Entraînement payé', `+${cMoney(sum)} · ${got.length} séance${got.length > 1 ? 's' : ''}`];
  }
  // séances manquées la semaine passée : une note dans le Journal, rien de plus
  try { const w = todayWK.w - 1;
    if (C.missW == null) { C.missW = w; changed = true; } // pas de bilan rétroactif la première fois
    if (w >= 1 && w <= PLAN.WEEKS && C.missW !== w) { let nT = 0, nD = 0; for (let k = 0; k < 7; k++) { const s = PLAN.session(w, k); if (s && s.segs) { nT++; if (done[s.id]) nD++; } }
      C.missW = w; changed = true;
      if (nT && nD < nT) crNews(C, `Semaine ${w} du programme : ${nD} séance${nD > 1 ? 's' : ''} sur ${nT}. Le Journal note un léger manque de préparation : rien de grave, on reprend cette semaine.`);
      else if (nT) crNews(C, `Semaine ${w} du programme complète (${nT}/${nT}) : l'équipe technique est ravie.`); } } catch (e) {}
  for (const f of [crChalSync, crGoalSync]) { const r = safe2(() => f(C)); if (r) { changed = true; if (r.pop) pop = r.pop; } }
  if (changed) crSave(C);
  if (pop) setTimeout(() => gamePop(...pop), 400);
  return pop;
}
// forme du jour : seulement un indicateur
function athForm(C) {
  const fat = crFatigue(C), h = store.get('history', []), ml = safe2(() => musLog()) || [];
  const last = Math.max(0, ...h.map(x => Date.parse(x.date) || 0), ...ml.map(x => Date.parse(x.date) || 0)), idle = (Date.now() - last) / 864e5;
  let miss = 0; try { const w = todayWK.w - 1; if (w >= 1) for (let k = 0; k < 7; k++) { const s = PLAN.session(w, k); if (s && s.segs && !done[s.id]) miss++; } } catch (e) {}
  if (fat) return ['😮‍💨', 'En récupération', `encore ${fat.left} jour${fat.left > 1 ? 's' : ''} après ${fat.nm}`, '#ffb27a'];
  if (!last || idle > 6) return ['🧊', 'Un peu rouillé', last ? 'pas d\'entraînement depuis ' + Math.floor(idle) + ' jours : reprends en douceur' : 'ta première séance lancera ta préparation', '#8fb8ff'];
  if (miss >= 2) return ['🙂', 'Préparation correcte', miss + ' séances du programme manquées la semaine passée', '#e8c547'];
  return ['🔥', 'En forme', 'entraînement régulier, prêt pour la prochaine épreuve', '#3ddc84'];
}

// conseil d'avant-course selon le parcours (récit seulement)
function athTip(ev, crs) {
  const dpk = crs.dplus / Math.max(1, ev.km);
  let t;
  if (ev.fmt === 'kom' || dpk >= 30) t = `Parcours qui grimpe (${Math.round(dpk)} m par km) : garde des forces pour les côtes.`;
  else if (ev.km >= 21) t = 'Longue distance : pars prudemment, les ravitos sont là pour toi.';
  else if (ev.fmt === 'elim') t = 'Élimination : le dernier saute à chaque tour, ne traîne jamais en queue.';
  else t = 'Course rapide : reste au contact du peloton dès le départ.';
  return `<div class="stats" style="margin-top:6px">💬 ${esc(t)}</div>`;
}

/* ---------- Défis de rival (un par semaine, sur tes vraies séances) ---------- */
function crWeekData(t0, t1) {
  const h = store.get('history', []).filter(x => { const d = Date.parse(x.date); return d >= t0 && d < t1; });
  const ml = (safe2(() => musLog()) || []).filter(x => { const d = Date.parse(x.date); return d >= t0 && d < t1; });
  return { km: h.reduce((a, x) => a + (x.km || 0), 0), dp: h.reduce((a, x) => a + (x.dplus || 0), 0), n: h.length, long: Math.max(0, ...h.map(x => x.km || 0)), mus: ml.length };
}
const CHAL = {
  dp: ['⛰', v => `${Math.round(v)} m de D+`, v => Math.round(v) + ' m'],
  km: ['🏃', v => `${fmt1(toDisp(v))} ${uD()} sur le tapis`, v => fmt1(toDisp(v)) + ' ' + uD()],
  n: ['📅', v => `${v} séances de course`, v => String(v)],
  long: ['🫁', v => `une sortie d'au moins ${fmt1(toDisp(v))} ${uD()}`, v => fmt1(toDisp(v)) + ' ' + uD()],
  mus: ['💪', v => `${v} séances de muscu ou de pilates`, v => String(v)]
};
const wkStart = d => Date.parse(mondayKey(d) + 'T00:00');
function crChalVal(ch) { const w = crWeekData(ch.t0, ch.t0 + 7 * 864e5); return w[ch.k]; }
function crChalNew(C, t0) {
  const f = crField(C); if (!f.length) return null;
  const nem = safe2(() => crNem(C)), r = getRating(), riv = nem || f.slice().sort((p, q) => Math.abs(p.v - r) - Math.abs(q.v - r))[Race.hash('rv' + t0) % 3] || f[0];
  const avg = crWeekData(t0 - 28 * 864e5, t0), ks = Object.keys(CHAL), k = ks[Race.hash('ck' + t0 + C.season) % ks.length];
  const q = { dp: Math.max(150, Math.round(avg.dp / 4 * 1.2 / 50) * 50), km: Math.max(10, Math.round(avg.km / 4 * 1.15)), n: Math.min(6, Math.max(3, Math.round(avg.n / 4) + 1)),
    long: Math.max(8, Math.round(avg.long * 1.05 * 2) / 2), mus: Math.min(4, Math.max(2, Math.round(avg.mus / 4) + 1)) }[k];
  return { t0, id: riv.id, k, goal: q, $: Math.round(3 * CDIV[C.cur.div].cash) * 100, done: false };
}
function crChalSync(C) {
  const now = Date.now(), t0 = wkStart(now); let changed = false, pop = null;
  const ch = C.chal;
  if (ch && ch.t0 !== t0 && !ch.done) { const v = crChalVal(ch); crNews(C, `Défi raté : ${cNm(ch.id)} voulait ${CHAL[ch.k][1](ch.goal)} et tu t'es arrêté à ${CHAL[ch.k][2](v)}. Une nouvelle semaine commence.`); changed = true; }
  if (!ch || ch.t0 !== t0) { const n = crChalNew(C, t0); if (n) { C.chal = n; changed = true; crNews(C, `⚔ ${cNm(n.id)} te lance un défi : ${CHAL[n.k][1](n.goal)} d'ici dimanche. Prime : ${cMoney(n.$)}.`); } }
  const c = C.chal;
  if (c && !c.done && crChalVal(c) >= c.goal) { c.done = true; C.cash += c.$; changed = true; crNews(C, `Défi relevé ! ${CHAL[c.k][1](c.goal)} : ${cNm(c.id)} te doit ${cMoney(c.$)}.`); pop = ['⚔', 'Défi relevé', '+' + cMoney(c.$)]; }
  return changed ? { pop } : null;
}
function crChalHTML(C) {
  const c = C.chal; if (!c) return '';
  const v = crChalVal(c), p = Math.min(100, Math.round(100 * v / c.goal)), left = Math.max(0, Math.ceil((c.t0 + 7 * 864e5 - Date.now()) / 864e5));
  return `<div class="gcard"><div class="glabel">⚔ Défi de ${esc(cNm(c.id))}</div><div>${CHAL[c.k][0]} <b>${esc(CHAL[c.k][1](c.goal))}</b> cette semaine</div>
    <div class="gbar" style="margin:8px 0 4px"><i style="width:${Math.max(3, p)}%"></i></div>
    <div class="stats">${c.done ? '<b style="color:#3ddc84">✓ Défi relevé</b> · ' + cMoney(c.$) + ' empochés' : `${esc(CHAL[c.k][2](v))} sur ${esc(CHAL[c.k][2](c.goal))} · encore ${left} jour${left > 1 ? 's' : ''} · prime ${cMoney(c.$)}`}</div></div>`;
}

/* ---------- Objectifs de carrière à long terme (une prime chacun, une seule fois) ---------- */
function crGoalDay() { const q = store.get('quest', null); const g = q && q.goalDate ? new Date(q.goalDate + 'T23:59') : safe2(() => { const d = PLAN.dateOf(PLAN.WEEKS, 6); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59); }); return g; }
function crLTG(C) {
  const maxDiv = Math.max(C.div, C.cur.div, ...C.hall.map(h => h.div)), all = C.all || [], wins = all.filter(r => r.rank === 1).length, nPR = Object.keys(C.prs || {}).length;
  const gd = crGoalDay(), jx = gd ? Math.ceil((gd - Date.now()) / 864e5) : null;
  const podJ = all.some(r => r.km >= 15 && r.rank && r.rank <= 3 && (!gd || Date.parse(r.date) <= gd));
  return [
    { id: 'nat', ic: '🍁', nm: 'Monter en division Nationale', v: maxDiv >= 1 ? 1 : 0, of: 1, $: 1000 },
    { id: 'eli', ic: '⭐', nm: 'Monter en division Élite', v: maxDiv >= 2 ? 1 : 0, of: 1, $: 2500 },
    { id: 'pro', ic: '🏆', nm: 'Atteindre la division Pro', v: maxDiv >= 3 ? 1 : 0, of: 1, $: 6000 },
    { id: 'jday', ic: '🎯', nm: 'Un podium sur une épreuve de 15 km ou plus avant ton jour J' + (jx > 0 ? ` (J-${jx})` : ''), v: podJ ? 1 : 0, of: 1, $: 2000, miss: !podJ && jx != null && jx < 0 },
    { id: 'win1', ic: '🥇', nm: 'Gagner une épreuve', v: Math.min(1, wins), of: 1, $: 500 },
    { id: 'win10', ic: '🥇', nm: 'Gagner 10 épreuves', v: Math.min(10, wins), of: 10, $: 3000 },
    { id: 'champ', ic: '👑', nm: 'Être champion de ta division', v: C.hall.some(h => h.rank === 1) ? 1 : 0, of: 1, $: 4000 },
    { id: 'pr4', ic: '⚡', nm: 'Avoir un record en carrière sur 4 distances', v: Math.min(4, nPR), of: 4, $: 800 },
    { id: 'pr7', ic: '⚡', nm: 'Avoir un record en carrière sur les 7 distances', v: Math.min(7, nPR), of: 7, $: 2500 },
    { id: 'sp3', ic: '🤝', nm: 'Remplir 3 contrats de commanditaire', v: Math.min(3, C.spWon.length), of: 3, $: 1500 },
    { id: 's3', ic: '🗓', nm: 'Terminer 3 saisons', v: Math.min(3, C.hall.length), of: 3, $: 1500 }
  ];
}
function crGoalSync(C) {
  const first = !C.ltg; C.ltg = C.ltg || {}; let changed = first, pop = null;
  for (const g of crLTG(C)) {
    if (C.ltg[g.id] || g.v < g.of) continue;
    C.ltg[g.id] = new Date().toISOString(); changed = true;
    if (first) continue; // déjà atteint avant cette version : pas de prime rétroactive
    const $ = Math.round(g.$ * CDIV[C.cur.div].cash); C.cash += $;
    crNews(C, `🎯 Objectif de carrière atteint : ${g.nm.replace(/ \(J-\d+\)$/, '')}. Prime : ${cMoney($)}.`); pop = [g.ic, 'Objectif de carrière', '+' + cMoney($)];
  }
  return changed ? { pop } : null;
}
function crGoalRow(C, g) {
  const ok = !!C.ltg && !!C.ltg[g.id], p = Math.round(100 * g.v / g.of);
  return `<div style="margin:9px 0"><div style="display:flex;gap:8px;justify-content:space-between"><span>${g.ic} ${esc(g.nm)}</span><b style="white-space:nowrap;${ok ? 'color:#3ddc84' : ''}">${ok ? '✓' : g.miss ? 'raté' : g.of > 1 ? g.v + '/' + g.of : ''}</b></div>
    ${ok || g.miss ? '' : `<div class="gbar" style="margin-top:4px;height:6px"><i style="width:${Math.max(3, p)}%"></i></div><div class="stats">prime ${cMoney(g.$ * CDIV[C.cur.div].cash)}</div>`}</div>`;
}
function crGoalsHTML(C) {
  const L = crLTG(C), open = L.filter(g => !(C.ltg && C.ltg[g.id]) && !g.miss), done = L.filter(g => C.ltg && C.ltg[g.id]);
  return `<div style="font-weight:800;font-size:15px;margin-bottom:4px">🎯 Objectifs de carrière</div><div class="stats">Chacun rapporte une prime une seule fois. La prime grandit avec ta division.</div>
    ${open.map(g => crGoalRow(C, g)).join('')}${done.length ? `<b style="display:block;margin-top:10px">Réussis</b>${done.map(g => crGoalRow(C, g)).join('')}` : ''}${L.filter(g => g.miss && !(C.ltg && C.ltg[g.id])).map(g => crGoalRow(C, g)).join('')}`;
}

/* ---------- Accueil Carrière ---------- */
let homeCareerOpen = false;
function renderHome() {
  const box = $('t-car'); if (!box) return;
  safe(crTrainSync);
  const C = crGet(), D = CDIV[C.cur.div], R = crRank(C), nx = crNext(C), me = R.t[R.rank - 1], lv = levelOf(totalXP()), a = avatar(), F = athForm(C);
  const started = Object.keys(C.cur.res).length > 0, nm = (C.ath && C.ath.nm) || 'Ton athlète';
  const dis = !ctl.ready || run.w || race.active;
  // reprendre ce qui a été interrompu
  const rr = !run.w && !race.active && safe2(pendingRace), rs = !run.w && !rr && safe2(pendingResume);
  const resume = rr || rs ? `<div class="gcard gwide gresume"><div class="glabel">⏯ Reprendre</div><b>${esc(rr ? rr.o.title : rs.w.name)}</b>
      <div class="stats">${rr ? `Arrêtée à ${fmt1(toDisp(rr.d / 1000))} ${uD()} sur ${fmt1(toDisp(rr.o.course.D / 1000))} (${fmtTime(rr.t)})` : `Arrêtée à ${fmtTime(rs.total)} (segment ${rs.idx + 1}/${rs.w.segs.length})`}</div>
      <button class="primary gbig" id="hmResume">${ctl.ready ? 'Reprendre maintenant' : 'Jumeler le tapis pour reprendre'}</button></div>` : '';
  // prochaine épreuve
  let nextH;
  if (nx == null) nextH = `<div class="gcard gwide gnext"><div class="glabel">🏁 Saison ${C.season} terminée</div><div class="gtitle">${ord(R.rank)} sur ${R.of} · ${me.pts} pts</div>
      <div class="stats">La remise des prix t'attend : podium, montées et descentes, trophées.</div><button class="primary gbig" id="hmCere">🏆 Cérémonie de fin de saison</button></div>`;
  else {
    const ev = C.cur.evs.find(e => e.i === nx), o = safe2(() => crObj(C, ev)) || { k: 'top', x: 10 }, crs = crCourse(ev);
    const wx = ev.fmt === 'night' ? { ...wxPick('cr' + C.season + ':' + ev.i), tod: 'night' } : wxPick('cr' + C.season + ':' + ev.i);
    nextH = `<div class="gcard gwide gnext"><div class="glabel">🏁 Prochaine épreuve · ${ev.i + 1} sur ${C.cur.evs.length}</div>
      <div class="gtitle">${ev.fmt !== 'std' ? CFMT[ev.fmt][0] + ' ' : ''}${esc(ev.nm)}</div>
      <div class="stats">${CCAT[ev.cat][0]} · ${fmt1(toDisp(ev.km))} ${uD()} · ${Math.round(crs.dplus)} m D+ · ${WX_SKY[wx.sky][0]} ${WX_SKY[wx.sky][1]} · ${WX_TOD[wx.tod][0]} ${WX_TOD[wx.tod][1]} · ${crField(C).length} rivaux</div>
      <div class="gobj">🎯 <b>${esc(crObjTxt(o))}</b></div>${safe2(() => athTip(ev, crs))}
      <div class="row" style="margin-top:10px"><button class="primary gbig" data-crrun="${nx}" ${dis ? 'disabled' : ''}>▶ Courir</button></div>
      ${!ctl.ready ? '<div class="stats" style="margin-top:6px">Jumelle le tapis (ou essaie le mode démo) juste en dessous pour courir.</div>' : ''}</div>`;
  }
  // héros
  const hero = `<div class="ghero gwide">
    <div class="gav">${athAvatarSVG(a, 76)}<span class="glv">${lv.n}</span></div>
    <div style="flex:1;min-width:0"><div class="gname">${esc(nm)}</div>
      <div class="gsub">${D.ic} Division ${D.nm} · Saison ${C.season} · ${started ? ord(R.rank) + ' sur ' + R.of : 'saison à lancer'} · ${me.pts} pts</div>
      <div class="gsub"><span style="color:${F[3]}">${F[0]} ${F[1]}</span></div>
      <div class="stats" style="margin-top:2px">${esc(F[2])}</div></div>
    <button class="gedit" id="hmAth" title="Modifier ton athlète">✎</button></div>`;
  const top = $('gTop'); if (top) { top.innerHTML = `<div class="ghome">${hero}${resume}${nextH}</div>`; top.classList.toggle('hide', box.classList.contains('hide')); bindCareer(top); }
  box.innerHTML =
    '<details class="homeCareerDetails" id="homeCareerDetails"' + (homeCareerOpen ? ' open' : '') + '>' +
    '<summary>Voir les détails de carrière</summary><div class="homeCareerBody">' +
    (safe2(() => crChalHTML(C)) || '') + careerHTML(true).replace('<h2>Carrière</h2>', '') +
    '</div></details>';
  const details = $('homeCareerDetails');
  if (details) details.ontoggle = () => { if (details.isConnected) homeCareerOpen = details.open; };
  bindCareer(box);
  const on = (id, f) => { const el = $(id); if (el) el.onclick = f; };
  on('hmResume', () => { if (!ctl.ready) { $('setupBar').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; } if (rr) safe(resumeRace); else safe(resumeWorkout); });
  on('hmCere', () => showCeremony());
  on('hmAth', () => showAthSheet(false));
}

/* ---------- Vestiaire : équipement, badges, boutique, palmarès ---------- */
function renderGear() {
  const box = $('t-gear'); if (!box) return;
  const C = crGet(), a = avatar();
  box.innerHTML = `<h2 class="gh2">🎽 Ton athlète</h2><div class="card"><div style="display:flex;gap:14px;align-items:center"><div class="gav">${athAvatarSVG(a, 96)}</div>
      <div><div class="gname">${esc((C.ath && C.ath.nm) || 'Ton athlète')}</div><div class="stats">${CDIV[C.cur.div].ic} Division ${CDIV[C.cur.div].nm} · 💰 ${cMoney(C.cash)}</div><button id="vxAth" style="margin-top:8px">✎ Nom et couleurs</button></div></div></div>
    <div id="vxCard"></div>
    <h2 class="gh2">🛒 Boutique</h2><div class="card">${crShopHTML(C)}</div>
    <h2 class="gh2">🏅 Palmarès</h2><div class="card">${crHallHTML(C)}</div>`;
  safe(renderGameCard);
  bindCareer(box);
  $('vxAth').onclick = () => showAthSheet(false);
}

/* ---------- Création de l'athlète / bienvenue dans la nouvelle carrière ---------- */
function athNeedsOnboard() { try { if (isDemo()) return false; const l = +store.get('athLater', 0); if (l && Date.now() - l < 3 * 864e5) return false; const C = crGet(); return !C.ath; } catch (e) { return false; } }
function showAthSheet(first) {
  let sh = $('athSheet'); if (!sh) { sh = document.createElement('div'); sh.id = 'athSheet'; sh.className = 'sheet'; sh.innerHTML = '<div class="sheetBox gsheet" id="athBox"></div>'; document.body.appendChild(sh); }
  const C = crGet(), migrated = !!(C.legacy || C.hall.length || (C.all || []).length), fresh = !Object.keys(C.cur.res).length && !C.hall.length;
  const r = getRating(), sug = r >= 12.4 ? 2 : r >= 10.4 ? 1 : 0, lv = levelOf(totalXP()).n, av = avatar();
  let pick = av.shirt, div = C.cur.div;
  const draw = () => {
    const nx = crNext(C), ev = nx != null ? C.cur.evs.find(e => e.i === nx) : null, o = ev ? safe2(() => crObj(C, ev)) : null;
    $('athBox').innerHTML = `<div class="gintro">${first ? (migrated ? '<div class="glabel">Nouveauté</div><h3>Bienvenue dans la nouvelle carrière</h3><p class="stats">PeakRun devient un jeu de carrière : saisons, divisions, rivaux, Journal du trail. Ta progression est conservée.</p>' : '<div class="glabel">Saison 1</div><h3>Crée ton athlète</h3><p class="stats">Un coureur inconnu se présente au départ de sa première saison. 16 rivaux, 12 épreuves de 5 km à l\'ultra, et un seul objectif par course.</p>') : '<h3>Ton athlète</h3>'}</div>
      <div style="display:flex;gap:14px;align-items:center;margin:10px 0"><div class="gav">${athAvatarSVG({ ...av, shirt: pick }, 84)}</div>
        <div style="flex:1"><label class="stats">Nom affiché (reste sur cet appareil)</label><input id="athNm" maxlength="24" placeholder="Toi" value="${esc((C.ath && C.ath.nm) || '')}"></div></div>
      <div class="stats">Maillot</div><div class="chips">${GEAR.shirt.filter(([l0]) => typeof l0 === 'number' || !gearLocked(l0, lv)).map(([l0, v, l]) => { const lk = gearLocked(l0, lv); return `<button class="chip ${v === pick ? 'on' : ''}" ${lk ? 'disabled style="opacity:.45"' : `data-sh="${v}"`}><i style="background:${v}"></i>${esc(l)}${lk ? ' 🔒' + (typeof l0 === 'number' ? ' niv. ' + l0 : '') : ''}</button>`; }).join('')}</div><div class="stats" style="margin-top:4px">Les autres se gagnent en montant de niveau, en carrière ou à la boutique.</div>
      ${fresh && first ? `<div class="stats" style="margin-top:12px">Division de départ (selon ton niveau mesuré : ${fmt1(toDisp(r))} ${uS()})</div><div class="chips">${CDIV.slice(0, Math.max(sug, C.cur.div) + 1).map((D, d) => `<button class="chip ${d === div ? 'on' : ''}" data-dv="${d}">${D.ic} ${D.nm}${d === sug ? ' · conseillée' : ''}</button>`).join('')}</div>` : ''}
      ${first && o ? `<div class="gobj" style="margin-top:12px">Premier objectif : <b>${esc(ev.nm)}</b> · 🎯 ${esc(crObjTxt(o))}</div>` : ''}
      <div class="row" style="margin-top:14px"><button class="primary gbig" id="athGo">${first ? 'Commencer la saison' : 'Enregistrer'}</button>${first ? '<button id="athLater">Plus tard</button>' : '<button id="athX">Fermer</button>'}</div>`;
    $('athBox').querySelectorAll('[data-sh]').forEach(b => b.onclick = () => { pick = b.dataset.sh; const v = $('athNm').value; draw(); $('athNm').value = v; });
    $('athBox').querySelectorAll('[data-dv]').forEach(b => b.onclick = () => { div = +b.dataset.dv; const v = $('athNm').value; draw(); $('athNm').value = v; });
    if ($('athX')) $('athX').onclick = () => sh.classList.add('hide');
    if ($('athLater')) $('athLater').onclick = () => { store.set('athLater', Date.now()); sh.classList.add('hide'); };
    $('athGo').onclick = () => {
      const nmv = $('athNm').value.trim().slice(0, 24);
      if (isDemo()) { sh.classList.add('hide'); return toast('Mode démo : rien n\'est enregistré.'); }
      C.ath = { nm: nmv, t: (C.ath && C.ath.t) || new Date().toISOString() };
      if (fresh && first && div !== C.cur.div) { C.div = div; crStartSeason(C); }
      const a2 = avatar(); a2.shirt = pick; store.set('avatar', a2);
      if (first) crNews(C, migrated ? 'La nouvelle carrière commence : même athlète, nouveaux défis.' : `Un nouveau nom au départ en division ${CDIV[C.cur.div].nm} : ${nmv || 'un inconnu'} vise la saison ${C.season}.`);
      crSave(C); sh.classList.add('hide'); safe(renderAll); safe(renderHome); safe(renderGear);
      if (first) { safe(() => Cue.ding()); goTab('car'); }
    };
  };
  draw(); sh.classList.remove('hide');
}
function athOnboardCheck() {
  if (!athNeedsOnboard()) return;
  if (store.get('ipAsk', 0) || document.querySelector('.sheet:not(.hide)')) return setTimeout(athOnboardCheck, 1500); // après le mot de bienvenue
  showAthSheet(true);
}

/* ---------- Cérémonie de fin de saison ---------- */
function showCeremony() {
  if (isDemo()) return toast('Mode démo : rien n\'est enregistré.');
  const C = crGet(); if (crNext(C) != null) return;
  const R = crRank(C), top = R.t.slice(0, 3), div = C.cur.div, s = C.season, nm = (C.ath && C.ath.nm) || 'Toi';
  crEndSeason(C); crSave(C);
  const h = C.hall[C.hall.length - 1], champs = C.champs.filter(x => x.s === s);
  let sh = $('cereSheet'); if (!sh) { sh = document.createElement('div'); sh.id = 'cereSheet'; sh.className = 'sheet'; sh.innerHTML = '<div class="sheetBox gsheet" id="cereBox"></div>'; document.body.appendChild(sh); }
  const pod = [1, 0, 2].map(k => top[k] ? `<div class="gpod p${k + 1}"><div class="gpn">${top[k].me ? '<b>' + esc(nm) + '</b>' : esc(top[k].nm)}</div><div class="stats">${top[k].pts} pts</div><div class="gpb">${['🥇', '🥈', '🥉'][k]}</div></div>` : '').join('');
  $('cereBox').innerHTML = `<div class="glabel">Remise des prix · Saison ${s}</div><h3>${CDIV[div].ic} Division ${CDIV[div].nm}</h3>
    <div class="gpodium">${pod}</div>
    <div class="gcard" style="margin-top:12px"><div class="gtitle">${h.rank <= 3 ? ['🥇', '🥈', '🥉'][h.rank - 1] + ' ' : ''}Tu termines ${ord(h.rank)} sur ${h.of}</div>
      <div class="stats">${h.pts} pts · ${h.wins} victoire${h.wins > 1 ? 's' : ''} · prix ${cMoney(h.prize)}${h.spDone ? ' · objectif du commanditaire réussi' : ''}</div>
      <div style="margin-top:6px;font-weight:700;color:${h.up ? '#3ddc84' : h.down ? '#ff8080' : 'var(--tx)'}">${h.up ? '⬆ Montée en division ' + CDIV[div + 1].nm + ' !' : h.down ? '⬇ Descente en division ' + CDIV[div - 1].nm + '. On remonte la saison prochaine.' : 'Tu restes en division ' + CDIV[div].nm + '.'}</div></div>
    ${h.aw ? `<div class="gcard"><div class="glabel">🏅 Trophées</div>${h.aw.map(x => `<div>${esc(x)}</div>`).join('')}</div>` : ''}
    <div class="gcard"><div class="glabel">🏆 Champions</div>${champs.map(c => `<div>${CDIV[c.div].ic} ${CDIV[c.div].nm} : <b>${esc(c.nm === 'Toi' ? nm : c.nm)}</b></div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="primary gbig" id="cereGo">Saison ${C.season} : c'est parti !</button></div>`;
  sh.classList.remove('hide'); safe(() => Cue.win());
  $('cereGo').onclick = () => { sh.classList.add('hide'); crTab = 'cal'; goTab('car'); safe(renderAll); safe(renderHome); window.scrollTo({ top: 0, behavior: 'smooth' });
    const C2 = crGet(), ev = C2.cur.evs[0]; setTimeout(() => gamePop(CDIV[C2.cur.div].ic, 'Saison ' + C2.season + ' · ' + CDIV[C2.cur.div].nm, ev ? 'Première épreuve : ' + ev.nm : ''), 500); };
}

setTimeout(() => safe(athOnboardCheck), 700);
