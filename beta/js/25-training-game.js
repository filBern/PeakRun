/* PeakRun · Entraînement et jeu liés
   Tes séances bâtissent ton coureur (Grimpe, Vitesse, Endurance, Puissance) et ces stats agissent sur l'énergie en course.
   Étoiles de séance, défis, test de référence de 12 min, records de muscu, équilibre dur/facile,
   et la carte de saison transmise à Claude pour le bilan. Le pilotage du tapis ne change pas. */

/* ---------- Records de muscu ---------- */
const MUSPR = new Map();
function musPRs(e, L) { // exercices où cette séance bat ta meilleure charge (ou plus de répétitions à la même charge)
  const key = e.date + ':' + L.length; if (MUSPR.has(key)) return MUSPR.get(key);
  const out = [];
  for (const d of e.det || []) {
    const [ex, kg, reps] = d; if (!(kg > 0) || out.includes(ex)) continue;
    let best = null, bestR = 0;
    for (const o of L) { if (!(o.date < e.date)) continue; for (const q of o.det || []) if (q[0] === ex && q[1] > 0) { if (best == null || q[1] > best) { best = q[1]; bestR = +q[2] || 0; } else if (q[1] === best) bestR = Math.max(bestR, +q[2] || 0); } }
    if (best != null && (kg > best || (kg === best && (+reps || 0) > bestR))) out.push(ex);
  }
  MUSPR.set(key, out); return out;
}

/* ---------- Tes stats de coureur : 6 dernières semaines, les plus récentes comptent plus ---------- */
const CMSTAT = { g: ['🧗', 'Grimpe', 'moins d\'énergie dépensée en montée'], v: ['⚡', 'Vitesse', 'attaques moins coûteuses'], e: ['🌲', 'Endurance', 'moins d\'énergie dépensée sur le plat'], p: ['💪', 'Puissance', 'récupération d\'énergie plus rapide'] };
const CMSTATK = { cotes: 'g', vallons: 'g', rando: 'g', fract: 'v', seuil: 'v', allure: 'v', test: 'v', facile: 'e', longue: 'e', dosados: 'e' };
let CMSTMEMO = null;
function cmStats() {
  const h = store.get('history', []) || [], L = safe2(() => musLog()) || [], key = (h[0] && h[0].date) + ':' + h.length + ':' + (L[0] && L[0].date) + ':' + L.length + ':' + new Date().toDateString();
  if (CMSTMEMO && CMSTMEMO.key === key) return CMSTMEMO.v;
  const now = Date.now(), D = 42 * 864e5, P = settings.p, o = { g: 0, v: 0, e: 0, p: 0 };
  const wt = d => { const a = (now - Date.parse(d)) / D; return a < 0 || a > 1 ? 0 : 1 - a * 0.5; };
  for (const x of h) {
    const w = wt(x.date); if (!w) continue; const min = (x.sec || 0) / 60;
    if (x.bike) { o.e += w * min / 15; o.p += w * min / 30; continue; }
    o.e += w * (min / 10 + (min >= 45 ? 3 : 0));
    o.g += w * ((x.dplus || 0) / 40 + (CMSTATK[x.kind] === 'g' ? 2 : 0));
    const kmh = x.km && x.sec ? x.km / (x.sec / 3600) : 0;
    o.v += w * ((CMSTATK[x.kind] === 'v' ? min * 0.25 : kmh >= P.tempo * 0.95 ? min * 0.15 : 0) + (x.rank ? 3 : 0));
  }
  for (const e of L) {
    const w = wt(e.date); if (!w || e.id === 'pilates') continue;
    o.p += w * ((e.sets || 0) / 4 + 2 * (safe2(() => musPRs(e, L)) || []).length);
    if (/^(jtrail|jforce|plyo)$/.test(e.id)) o.g += w * 1.5;
  }
  const lv = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.min(10, Math.floor(v / 12))]));
  CMSTMEMO = { key, v: { lv, pts: o } }; return CMSTMEMO.v;
}
function cmStatMul() { const S = cmStats().lv; return { flat: 1 - 0.025 * S.e, climb: 1 - 0.03 * S.g, regen: 1 + 0.04 * S.p, atk: 1 - 0.03 * S.v, lv: S }; }

/* ---------- Affichage sur la carte ---------- */
function cmHeadHTML(M) {
  const ph = CMPH[M.ph || cmPhase(M.act)] || CMPH.base, g = cmGoal(), j = g ? Math.ceil((g - Date.now()) / 864e5) : null, S = cmStats().lv;
  const bar = v => `<span class="cmBar"><i style="width:${v * 10}%"></i></span>`;
  const T = store.get('cmTests', []) || [], l = T[T.length - 1], p = T[T.length - 2];
  return `<div class="stats" style="margin-top:2px">🗓 Phase ${ph.nm} : ${esc(ph.txt)}${j != null && j >= 0 ? ` · J-${j} avant ton objectif` : ''}${l ? ` · ⏱ dernier test ${fmt1(toDisp(l.kmh))} ${uS()}${p ? ` (${l.kmh >= p.kmh ? '+' : ''}${fmt1(toDisp(l.kmh - p.kmh))})` : ''}` : ''}</div>
    <div class="cmStats">${Object.entries(CMSTAT).map(([k, D]) => `<span title="${esc(D[2])}">${D[0]} ${D[1]} <b>${S[k]}</b>${bar(S[k])}</span>`).join('')}</div>
    <div class="stats" style="font-size:12px">Tes stats viennent de tes séances des 6 dernières semaines. En course : ${Object.entries(CMSTAT).filter(([k]) => S[k] > 0).map(([k, D]) => D[2] + ' (−' + Math.round((k === 'p' ? 4 : k === 'e' ? 2.5 : 3) * S[k]) + ' %)').join(', ').replace('récupération d\'énergie plus rapide (−', 'récupération d\'énergie plus rapide (+') || 'monte tes stats pour économiser ton énergie'}.</div>`;
}
function cmNodeExtra(M, n) {
  const eff = cmEff(n); if (!eff || M.done[n.id]) return '';
  const k = n.t === 'run' ? CMSTATK[n.kind] : n.t === 'test' ? 'v' : n.t === 'mus' ? 'p' : null;
  let t = `Effort : <b style="color:${CMEFF[eff][0]}">${CMEFF[eff][1]}</b>`;
  if (M.lastEff === 'dur' && eff === 'dur') t += ' · ⚠ deux séances dures de suite : −1 forme';
  else if (M.lastEff === 'dur' && eff === 'facile') t += ' · ✓ bonne récup après ta séance dure : +1 forme';
  if (k) t += ` · fait monter ${CMSTAT[k][0]} ${CMSTAT[k][1]}${n.t === 'mus' && /^(jtrail|jforce|plyo)$/.test(n.mus) ? ' et 🧗 Grimpe' : ''}`;
  if (n.ch) t += `<br>🎯 Défi « ${CMCH[n.ch][1]} » : ${esc(CMCH[n.ch][2])}. Réussi : +${cMoney(120 * CDIV[crGet().cur.div].cash)} et +1 forme.`;
  if (n.t === 'run' || n.t === 'test') t += '<br>★ séance faite · ★★ au moins 90 % · ★★★ complète sans baisser la vitesse';
  return `<div class="stats">${t}</div>`;
}

/* ---------- Équilibre : alterner dur et facile ---------- */
extend('crMapClear', 'équilibre : deux séances dures d\'affilée coûtent de la forme, une récup après une dure en rapporte', function (next, C, id) {
  const M = C && C.cur && C.cur.map, n = M && cmNode(M, id), eff = n && cmEff(n), prev = M && M.lastEff; let note = '';
  if (M && eff && !M.done[id]) {
    if (eff === 'dur' && prev === 'dur') { cmForm(M, -1); note = '⚠ Deux séances dures de suite : −1 forme. Glisse une case facile entre les deux.'; }
    else if (prev === 'dur' && eff === 'facile') { cmForm(M, 1); note = '✓ Bonne récup après une séance dure : +1 forme.'; }
  }
  const r = next();
  safe(() => { const M2 = C.cur.map; if (M2 && eff) M2.lastEff = eff; if (note) { crNews(C, note); setTimeout(() => toast(note, 4500), 1200); } crSave(C); });
  return r;
});

/* ---------- Bilan avec Claude : la carte et tes stats ---------- */
const AI_MAP = `Dans l'app, le programme est une carte de saison : chaque case est une séance que le coureur choisit parmi deux ou trois. Les séances de ton plan garnissent les cases du même type (facile, côtes, fractionné, seuil, vallons, longue, muscu). Le profil contient « carteDeSaison » : sa route, ses étoiles par séance (3 = complète sans baisser la vitesse, 1 = écourtée), les défis réussis, les types de course qu'il a évités depuis 4 semaines, ses stats de coureur de 0 à 10 et ses tests de 12 min. Sers-t'en : ramène en douceur les types évités s'ils servent l'objectif, fais progresser ce qui est réussi en 3 étoiles, raccourcis ou simplifie ce qui reste à 1 étoile, et alterne dur et facile (deux séances dures d'affilée coûtent de la forme dans le jeu).`;
extend('aiSysText', 'Claude connaît la carte de saison', function (next) { return next() + '\n\n' + AI_MAP; });
extend('aiContext', 'bilan : route sur la carte, étoiles, défis, stats et tests', function (next) {
  const ctx = next();
  safe(() => {
    const C = crGet(), M = C && C.cur && crMap(C); if (!M) return;
    const h = (store.get('history', []) || []).filter(x => !x.bike && Date.now() - Date.parse(x.date) < 28 * 864e5);
    ctx.carteDeSaison = {
      saison: C.season, etape: M.act + 1, phase: (CMPH[M.ph || cmPhase(M.act)] || CMPH.base).nm, forme: M.form || 0,
      route: M.path.slice(1).map(id => cmNode(M, id)).filter(Boolean).slice(-12).map(n => cmNodeName(n).replace(/^\S+\s/, '')),
      seances: h.filter(x => x.st).slice(0, 12).map(x => ({ date: String(x.date).slice(0, 10), seance: x.name, etoiles: x.st, defisReussis: x.chs && x.chs.length ? x.chs.map(c => CMCH[c] ? CMCH[c][1] : c) : undefined })),
      typesEvites4Semaines: (typeof cmKinds === 'function' ? cmKinds() : Object.keys(CMRUN)).filter(k => !h.some(x => x.kind === k)),
      stats: Object.fromEntries(Object.entries(cmStats().lv).map(([k, v]) => [CMSTAT[k][1], v])),
      tests12min: (store.get('cmTests', []) || []).slice(-4).map(t => ({ date: t.date.slice(0, 10), kmh: t.kmh }))
    };
  });
  return ctx;
});
safe(() => crMapRefresh());
