/* PeakRun · Écran de l'entraîneur intégré (js/44-moteur.js)
   Création du plan (texte libre et champs, avec aperçu en direct), carte du plan, bilan automatique chaque semaine et ajustements rapides.
   Tout se calcule sur l'appareil. Le bilan ne se fait jamais pendant une séance ou une course. */
const mtPlan = () => { const P = store.get('aiPlan', null); return P && P.src === 'moteur' ? P : null; };
const mtState = () => Moteur.measure(store.get('history', []) || []);
const mtBusy = () => !!(run.w || race.active || (typeof isDemo === 'function' && isDemo()));
const MT_SENS = { genou: 'Genou', mollet: 'Mollet, tendon d\'Achille', tibia: 'Tibia', dos: 'Dos', hanche: 'Hanche', cheville: 'Cheville' };
const mtNow = P => { const n = Math.floor((Date.parse(aiDayISO(new Date())) - Date.parse(P.start)) / 864e5); return { w: Math.floor(n / 7) + 1, k: ((n % 7) + 7) % 7 }; };
const mtFd = d => new Date(d + (String(d).length === 10 ? 'T12:00' : '')).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' });

// demande de départ : le plan en cours, sinon le questionnaire du profil
function mtReq0() {
  const P = mtPlan(), q = store.get('quest', null) || {}; if (P) return { ...P.req, text: P.req.text || '' };
  const h = store.get('history', []) || [];
  return { goal: q.goal && !q.keepTQ ? q.goal : '', disc: discOf(), level: q.level ?? 1, days: q.days || [1, 3, 5], maxMin: q.maxMin || 60, maxWe: q.maxMin || 60, weeks: q.weeks || 12, date: q.goalDate || '', mus: 0, aim: 'force', musMin: 45, bike: 0, sens: [], other: [], abs: [], no: [], db: musDB().length > 0, text: q.goalText || (store.get('aiReq', {}) || {}).req || '', hasBike: !!(settings.bikeFtp || h.some(x => x.bike)) };
}
function mtMerge(q, R) { // ce que le texte dit passe avant les champs
  const o = { ...q }; for (const k of ['goal', 'disc', 'km', 'dplus', 'date', 'weeks', 'target', 'level', 'days', 'nRun', 'longDay', 'maxMin', 'maxWe', 'mus', 'musDays', 'aim', 'bike', 'poids', 'db', 'banc', 'elas']) if (R[k] != null) o[k] = R[k];
  if (R.maxMin && !R.maxWe) o.maxWe = Math.max(o.maxWe || 0, R.maxMin); if (R.weeks && !R.date) o.date = ''; if (R.other.length) o.other = R.other; if (R.sens.length) o.sens = [...new Set([...(o.sens || []), ...R.sens])]; if (R.abs.length) o.abs = R.abs; if (R.no) o.no = R.no;
  if (R.goal && R.km == null) { o.km = null; } if (R.aim === 'masse' && !o.mus) o.mus = 2; if (R.nRun && !R.days && (o.days || []).length < R.nRun) for (const k of [5, 1, 3, 2, 6, 4, 0]) if (o.days.length < R.nRun && !o.days.includes(k) && !(o.no || []).includes(k)) o.days = [...o.days, k].sort((a, b) => a - b);
  return o;
}
function mtChips(R) { // ce que l'app a compris, en mots courts
  const L = [], D = k => T(Coach.DAYS[k]); if (R.goal) L.push(Coach.GOALS[R.goal].label); if (R.km) L.push(R.km + ' km'); if (R.dplus) L.push(R.dplus + ' m D+'); if (R.target) L.push('visé : ' + fmtTime(R.target)); if (R.date) L.push((R.approx ? 'vers le ' : 'le ') + mtFd(R.date)); if (R.weeks) L.push(R.weeks + ' semaines');
  if (R.nRun) L.push('course ' + R.nRun + ' fois'); if (R.days) L.push('course : ' + R.days.map(D).join(', ')); if (R.longDay != null) L.push('longue le ' + D(R.longDay)); if (R.no) L.push('pas le ' + R.no.map(D).join(', ')); if (R.maxMin) L.push(R.maxMin + ' min max'); if (R.maxWe) L.push('longue de ' + R.maxWe + ' min max');
  if (R.mus) L.push('muscu ' + R.mus + ' fois'); if (R.aim === 'masse') L.push('prise de muscle'); if (R.bike) L.push('vélo ' + R.bike + ' fois'); R.other.forEach(o => L.push(o.nm + (o.k != null ? ' · ' + D(o.k) : ''))); R.sens.forEach(s => L.push('sensible : ' + MT_SENS[s].toLowerCase())); R.abs.forEach(a => L.push('absent du ' + mtFd(a.a) + ' au ' + mtFd(a.b))); if (R.db) L.push('haltères'); if (R.banc) L.push('banc'); if (R.elas) L.push('élastiques'); return L;
}

/* ---------- Enregistrer ---------- */
function mtSave(req, old) { // old : plan en cours à mettre à jour ; sinon un plan neuf
  const st = mtState(), now = new Date().toISOString(); let P;
  if (old) { const n = mtNow(old), cw = Math.max(1, n.w); P = Moteur.adjust(old, st, done, { cw, today: Math.max(0, n.k), req }); P.notes = Moteur.notes({ ...Moteur.build(req, st, { start: old.start }), gen: P.gen }, st); P.title = Coach.GOALS[req.goal].label; }
  else { const start = Coach.mondayISO(new Date()), B = Moteur.build(req, st, { start, skipPast: true }); P = { id: Date.now().toString(36), src: 'moteur', v: 1, start, title: Coach.GOALS[B.q.goal].label, notes: Moteur.notes(B, st), weeks: B.weeks, gen: B.gen, req: { ...req, goal: B.q.goal }, created: now, adjW: 1, pSig: Moteur.pSig(), reviews: [] }; store.set('moves', null); }
  store.set('aiPlan', P); store.set('mtUndo', null);
  // le reste de l'app (carte, muscu, courses) lit aussi le questionnaire : on le garde à jour
  const q = store.get('quest', null) || {}; store.set('quest', { ...q, id: q.id || PID, goal: P.req.goal, disc: P.req.disc, level: req.level, days: (req.days || []).length >= 2 ? req.days.slice(0, 5) : [1, 3, 5], maxMin: req.maxMin, weeks: P.weeks.length, start: P.start, goalDate: req.date || null, goalText: req.text || '', keepTQ: undefined });
  store.set('aiReq', { ...(store.get('aiReq', {}) || {}), date: req.date || '', req: req.text || '' }); safe(() => { CR_CACHE = null; });
  rebuildProgram(); viewW = null; renderAll(); safe(render); safe(() => stat('plan-moteur')); return P;
}

/* ---------- Écran de création ---------- */
function mtSheet() { let sh = $('mtSheet'); if (!sh) { sh = document.createElement('div'); sh.id = 'mtSheet'; sh.className = 'sheet hide'; sh.innerHTML = '<div class="sheetBox" id="mtBox" style="max-height:92vh;overflow:auto"></div>'; document.body.appendChild(sh); } return sh; }
function mtOpen(fresh) {
  if (run.w || race.active) return toast('Termine d\'abord la séance en cours.');
  const P = mtPlan(), ended = P && mtNow(P).w > P.weeks.length; let q = mtReq0(); if (ended) { q.date = ''; q.abs = []; q.easyW = []; q.push = 1; }
  const st = mtState(), upd = P && !ended && !fresh; if (q.text && !P) q = mtMerge(q, Moteur.read(q.text)); if (!q.goal) q.goal = q.disc === 'route' ? '10k' : 'trailc';
  const opt = (v, l, s) => `<option value="${v}" ${String(s) === String(v) ? 'selected' : ''}>${esc(l)}</option>`, M = m => m >= 120 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 : '') : m + ' min', near = (L, v) => L.includes(v) ? L : [...L, v].sort((a, b) => a - b), D7 = Coach.DAYS.map(d => T(d)[0].toUpperCase()), OT = ['Pilates', 'Yoga', 'Natation', 'Vélo dehors', 'Soccer', 'Hockey', 'Escalade', 'Ski', 'Autre sport'];
  mtSheet();
  const draw = () => {
    const gs = Object.entries(Coach.GOALS).filter(([, g]) => g.disc === 'both' || (q.disc === 'route' ? !g.trail : g.trail)); if (!gs.some(([k]) => k === q.goal)) q.goal = q.disc === 'route' ? '10k' : 'trailc'; const race = Moteur.KM[q.goal] > 0 && q.goal !== 'debut';
    $('mtBox').innerHTML = `<h3 style="margin:0 0 4px">${upd ? 'Modifier ton plan' : 'Ton plan sur mesure'}</h3><div class="qh" style="margin-bottom:8px">Calculé sur cet appareil, à partir de tes réponses et de ton historique. Rien n'est envoyé.</div>
    <label class="ql" for="mtText">Raconte ton projet en tes mots (facultatif)</label><textarea id="mtText" rows="3" maxlength="1500" style="width:100%" placeholder="Ex. : trail de 18 km le 23 mai, course 4 fois, muscu 2 fois, pilates le mardi, sortie longue le samedi, genou sensible…">${esc(q.text || '')}</textarea><div id="mtGot" class="mtChips"></div>
    <h4>Objectif</h4><div class="discPick" id="mtDisc" role="radiogroup">${[['route', '🏙 Route'], ['trail', '🌲 Trail']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${q.disc === k}" class="${q.disc === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>
    <label class="ql" for="mtGoal">Ton objectif</label><select id="mtGoal">${gs.map(([k, g]) => opt(k, g.label, q.goal)).join('')}</select>
    ${race ? `<div class="mt2"><div><label class="ql" for="mtKm">Distance (km)</label><input id="mtKm" inputmode="decimal" value="${q.km || ''}" placeholder="${Moteur.KM[q.goal]}"></div>${q.disc === 'trail' ? `<div><label class="ql" for="mtDp">Dénivelé (m)</label><input id="mtDp" inputmode="numeric" value="${q.dplus || ''}" placeholder="facultatif"></div>` : ''}<div><label class="ql" for="mtTgt">Temps visé</label><input id="mtTgt" value="${q.target ? fmtTime(q.target) : ''}" placeholder="h:mm:ss"></div></div>` : ''}
    <div class="mt2"><div><label class="ql" for="mtDate">Date de l'objectif</label><input type="date" id="mtDate" value="${q.date || ''}"></div><div ${q.date ? 'style="opacity:.4"' : ''}><label class="ql" for="mtWeeks">Sinon, durée</label><select id="mtWeeks" ${q.date ? 'disabled' : ''}>${near([4, 6, 8, 10, 12, 16, 20, 24], q.weeks || 12).map(n => opt(n, n + ' semaines', q.weeks || 12)).join('')}</select></div></div>
    <label class="ql" for="mtLevel">Ton niveau</label><select id="mtLevel">${Coach.LEVELS.map((l, k) => opt(k, l, q.level)).join('')}</select>
    <h4>Course</h4><label class="ql">Jours où tu peux courir</label><div class="days7" id="mtDays">${D7.map((d, k) => `<label>${d}<input type="checkbox" data-k="${k}" aria-label="${Coach.DAYS[k]}" ${q.days.includes(k) ? 'checked' : ''}></label>`).join('')}</div>
    <div class="mt2"><div><label class="ql" for="mtN">Courses par semaine</label><select id="mtN">${[2, 3, 4, 5, 6].filter(n => n <= Math.max(2, q.days.length)).map(n => opt(n, n, Math.min(q.nRun || q.days.length, q.days.length))).join('')}</select></div><div><label class="ql" for="mtLong">Sortie longue le</label><select id="mtLong">${opt('', 'Peu importe', q.longDay ?? '')}${q.days.map(k => opt(k, Coach.DAYS[k], q.longDay ?? '')).join('')}</select></div></div>
    <div class="mt2"><div><label class="ql" for="mtMax">Durée max, semaine</label><select id="mtMax">${near([20, 30, 45, 60, 75, 90, 120], q.maxMin).map(n => opt(n, M(n), q.maxMin)).join('')}</select></div><div><label class="ql" for="mtMaxW">Durée max, fin de semaine</label><select id="mtMaxW">${near([20, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360], q.maxWe || q.maxMin).map(n => opt(n, M(n), q.maxWe || q.maxMin)).join('')}</select></div></div>
    <h4>Muscu et vélo</h4><div class="mt2"><div><label class="ql" for="mtMus">Muscu par semaine</label><select id="mtMus">${[0, 1, 2, 3, 4].map(n => opt(n, n ? n + ' fois' : 'Aucune', q.mus || 0)).join('')}</select></div><div><label class="ql" for="mtBike">Vélo par semaine</label><select id="mtBike">${[0, 1, 2, 3].map(n => opt(n, n ? n + ' fois' : 'Aucun', q.bike || 0)).join('')}</select></div></div>
    ${q.mus ? `<div class="mt2"><div><label class="ql" for="mtAim">But de la muscu</label><select id="mtAim">${[['force', 'Mieux courir'], ['masse', 'Prendre du muscle'], ['prev', 'Éviter les blessures']].map(([k, l]) => opt(k, l, q.aim || 'force')).join('')}</select></div><div><label class="ql" for="mtMusM">Durée d'une séance</label><select id="mtMusM">${near([20, 30, 45, 60, 75], q.musMin || 45).map(n => opt(n, n + ' min', q.musMin || 45)).join('')}</select></div></div><label class="ql">Ton matériel</label><div class="mtPick" id="mtEq">${[['db', 'Haltères'], ['banc', 'Banc'], ['elas', 'Élastiques']].map(([k, l]) => `<button type="button" aria-pressed="${!!q[k]}" class="${q[k] ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>` : ''}
    <h4>À respecter</h4><label class="ql">Zone sensible</label><div class="mtPick" id="mtSens">${Object.entries(MT_SENS).map(([k, l]) => `<button type="button" aria-pressed="${q.sens.includes(k)}" class="${q.sens.includes(k) ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>
    <label class="ql">Autre activité chaque semaine</label>${[0, 1].map(j => { const o = q.other[j] || {}; return `<div class="mt2" style="margin-bottom:6px"><select data-ot="${j}" aria-label="Activité ${j + 1}">${opt('', 'Aucune', o.nm || '')}${(o.nm && !OT.includes(o.nm) ? [o.nm, ...OT] : OT).map(x => opt(x, x, o.nm)).join('')}</select><select data-od="${j}" aria-label="Jour de l'activité ${j + 1}">${opt('', 'Peu importe', o.k ?? '')}${Coach.DAYS.map((d, k) => opt(k, d, o.k ?? '')).join('')}</select></div>`; }).join('')}
    <h4>Aperçu</h4><div id="mtPrev"></div>
    <div class="row" style="margin-top:14px;position:sticky;bottom:-16px;background:var(--card);padding:10px 0"><button id="mtCancel">Annuler</button><button class="primary" id="mtOk">${upd ? 'Mettre à jour mon plan' : 'Créer mon plan'}</button></div>
    ${upd ? '<div class="row" style="margin-top:4px"><button id="mtNew">Repartir à neuf</button></div>' : ''}
    <div class="qh" style="margin-top:10px">Ce plan est un guide général, pas un avis médical. En cas de douleur, de problème de santé ou de grossesse, parles-en d'abord à un professionnel.</div>`;
    bind(); got(); prev();
  };
  const got = () => { const R = Moteur.read(q.text), L = mtChips(R); $('mtGot').innerHTML = L.length ? '<b>Compris :</b> ' + L.map(x => `<span>${esc(x)}</span>`).join('') : ''; };
  const fuse = () => { const s = q.text; q = mtMerge(q, Moteur.read(s)); q.text = s; };
  let B = null, tp;
  const prev = () => { try { B = Moteur.build(q, st, { start: upd ? P.start : Coach.mondayISO(new Date()) }); } catch (e) { log('Moteur : ' + e.message); $('mtPrev').innerHTML = '<div class="qh">Aperçu impossible avec ces réponses.</div>'; B = null; return; }
    const mx = Math.max(60, ...B.gen.map(x => x.v)), wi = Math.min(B.weeks.length - 1, 1), hm = m => m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min', C = ['#4c9cc6', '#3ddc84', '#ff8a3d', '#b58cff', '#8a94a0'], v5 = settings.p.inter / 1.02, dv = st.v5 ? Math.max(0.92, Math.min(1.1, st.v5 / v5)) : 1;
    $('mtPrev').innerHTML = `<div class="mtBars" role="img" aria-label="Volume de course par semaine">${B.gen.map((x, i) => `<i style="height:${Math.max(4, Math.round(x.v / mx * 100))}%;background:${C[B.F.ph[i]]};${B.F.dl[i] ? 'opacity:.5' : ''}" title="S${i + 1} : ${x.v} min"></i>`).join('')}</div>
      <div class="stats" style="font-size:13px"><b>${B.weeks.length} semaines</b> · de ${hm(B.gen[0].v)} à ${hm(Math.max(...B.gen.map(x => x.v)))} de course par semaine</div>
      ${B.q.far ? '<div class="mtOut">🗓 Ton objectif est loin : voici d\'abord 24 semaines de base.</div>' : ''}${Moteur.outlook(B, st).map(([k, x]) => `<div class="mtOut">${k === 'ok' ? '✅' : '⚠️'} <span>${esc(x)}</span></div>`).join('')}
      <div class="ql">Une semaine du plan</div><div class="mtWeek">${mtWeekHTML(B.weeks[wi])}</div>
      ${!upd && Math.abs(dv - 1) >= 0.03 ? `<label class="mtPace"><input type="checkbox" id="mtPace" data-f="${dv.toFixed(3)}" checked> <span>Ajuster mes allures d'après mes courses récentes (${dv > 1 ? '+' : '−'}${Math.round(Math.abs(dv - 1) * 100)} %)</span></label>` : ''}`; };
  const later = () => { clearTimeout(tp); tp = setTimeout(prev, 120); };
  const bind = () => {
    const on = (id, f, re) => { const e = $(id); if (e) e.onchange = () => { f(e.value); re ? keep(draw) : later(); }; }, keep = f => { const y = $('mtBox').scrollTop; f(); $('mtBox').scrollTop = y; };
    let tt; $('mtText').oninput = e => { q.text = e.target.value; clearTimeout(tt); tt = setTimeout(got, 250); }; $('mtText').onchange = () => { fuse(); keep(draw); };
    $('mtDisc').querySelectorAll('button').forEach(b => b.onclick = () => { q.disc = b.dataset.v; q.km = q.dplus = q.target = null; keep(draw); });
    on('mtGoal', v => { q.goal = v; q.km = q.target = q.dplus = null; }, 1); on('mtKm', v => { const x = num(v); q.km = x >= 1 && x <= 250 ? x : null; }); on('mtDp', v => { const x = num(v); q.dplus = x > 0 && x < 15000 ? x : null; }); on('mtTgt', v => { const p = v.trim().split(':').map(Number); q.target = p.some(isNaN) || p.length < 2 ? null : p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] < 10 && (q.km || Moteur.KM[q.goal]) > 12 ? p[0] * 3600 + p[1] * 60 : p[0] * 60 + p[1]; });
    on('mtDate', v => { q.date = v; if (v && Date.parse(v) < Date.now() + 7 * 864e5) { toast('Choisis une date dans au moins une semaine.'); q.date = ''; } }, 1); on('mtWeeks', v => { q.weeks = +v; }); on('mtLevel', v => { q.level = +v; }); on('mtN', v => { q.nRun = +v; }); on('mtLong', v => { q.longDay = v === '' ? null : +v; }); on('mtMax', v => { q.maxMin = +v; }); on('mtMaxW', v => { q.maxWe = +v; }); on('mtMus', v => { q.mus = +v; }, 1); on('mtBike', v => { q.bike = +v; }); on('mtAim', v => { q.aim = v; }); on('mtMusM', v => { q.musMin = +v; });
    $('mtDays').querySelectorAll('input').forEach(c => c.onchange = () => { const n0 = q.days.length, full = !q.nRun || q.nRun >= n0; q.days = [...$('mtDays').querySelectorAll('input:checked')].map(x => +x.dataset.k); q.no = (q.no || []).filter(k => !q.days.includes(k)); if (full) q.nRun = Math.min(6, Math.max(2, q.days.length)); if (!q.days.includes(q.longDay)) q.longDay = null; keep(draw); });
    $('mtBox').querySelectorAll('#mtEq button').forEach(b => b.onclick = () => { q[b.dataset.v] = !q[b.dataset.v]; keep(draw); }); $('mtSens').querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.dataset.v; q.sens = q.sens.includes(k) ? q.sens.filter(x => x !== k) : [...q.sens, k]; keep(draw); });
    const oth = () => { q.other = [0, 1].map(j => ({ nm: $('mtBox').querySelector(`[data-ot="${j}"]`).value, k: $('mtBox').querySelector(`[data-od="${j}"]`).value })).filter(o => o.nm).map(o => ({ nm: o.nm, k: o.k === '' ? null : +o.k })); later(); }; $('mtBox').querySelectorAll('[data-ot],[data-od]').forEach(e => e.onchange = oth);
    $('mtCancel').onclick = () => $('mtSheet').classList.add('hide'); if ($('mtNew')) $('mtNew').onclick = () => { if (confirm('Repartir à neuf ? Ton plan actuel sera remplacé. Tes séances faites restent dans l\'historique.')) mtOpen(true); };
    $('mtOk').onclick = () => { if (q.days.length < 2) return toast('Choisis au moins 2 jours de course.'); prev(); if (!B) return toast('Plan impossible avec ces réponses : vérifie la date et les jours.');
      const c = $('mtPace'), f = c && c.checked ? +c.dataset.f : 1; if (f !== 1) safe(() => applyAdvice(f)); delete q.hasBike; const same = upd && P.req.goal === q.goal; const R = mtSave(q, same ? P : null); $('mtSheet').classList.add('hide'); goTab('prog'); toast(same ? 'Plan mis à jour.' : 'Plan prêt : ' + R.weeks.length + ' semaines.', 4000); };
  };
  draw(); $('mtSheet').classList.remove('hide'); $('mtBox').scrollTop = 0;
}
const mtDur = d => d.segs ? Math.round(d.segs.reduce((a, x) => a + x.d, 0) / 60) + ' min' : d.bk ? Math.round(d.bk.reduce((a, x) => a + x.d, 0) / 60) + ' min' : '';
function mtWeekHTML(W, P, w) {
  const I = { facile: '🏃', longue: '🛤', interval: '⚡', dplus: '⛰', muscu: '🏋️', velo: '🚴', autre: '⭐', course: '🏁', repos: '😴' };
  return W.days.map((d, k) => { const id = P && 'ai-' + P.id + '-' + w + '-' + k, ok = id && (done[id] || (d.mus && !d.segs && musLog().some(x => x.id === id))); return `<div class="${d.type === 'repos' ? 'off' : ''}"><b>${T(Coach.DAYS[k]).slice(0, 3)}</b><span>${I[d.type] || ''} <i>${esc(d.title)}</i>${d.mus && d.segs ? ` <small>🏋️ <i>${esc(d.mnm)}</i></small>` : ''}${d.plus ? ` <small>⭐ <i>${esc(d.plus)}</i></small>` : ''}</span><em>${ok ? '✓' : mtDur(d)}</em></div>`; }).join('');
}

/* ---------- Carte du plan ---------- */
function mtCard(el, P) {
  const n = mtNow(P), cw = Math.max(1, n.w), ended = cw > P.weeks.length, W = P.weeks[Math.min(cw, P.weeks.length) - 1], rv = (P.reviews || []).slice(-1)[0], mx = Math.max(60, ...P.gen.map(x => x.v)), U = store.get('mtUndo', null);
  el.innerHTML = `<div class="card" style="margin-bottom:10px"><div style="display:flex;gap:10px;align-items:center"><span style="font-size:24px">🧭</span><div style="flex:1"><b>Ton plan</b><div class="stats" style="font-size:13px"><span>${esc(P.title)}</span>${P.req.date ? ' · <span>' + 'objectif le ' + mtFd(P.req.date) + '</span>' : ''}</div></div></div>
    <div class="mtBars sm" role="img" aria-label="Volume de course par semaine">${P.gen.map((x, i) => `<i class="${i + 1 === cw ? 'now' : i + 1 < cw ? 'past' : ''}" style="height:${Math.max(5, Math.round(x.v / mx * 100))}%"></i>`).join('')}</div>
    ${ended ? '<div class="stats" style="margin-top:6px"><b>Plan terminé, bravo !</b> Prêt pour la suite ?</div>' : `<div class="stats" style="font-size:13px"><b>${n.w < 1 ? 'Commence lundi' : 'Semaine ' + cw + ' sur ' + P.weeks.length}</b> · <span>${esc(W.phase)}</span> · <span>${P.gen[cw - 1].v} min de course</span></div><div class="stats" style="font-size:13px;margin-top:2px">${esc(W.focus)}</div>`}
    ${rv ? `<details ${Date.now() - Date.parse(rv.date) < 4 * 864e5 ? 'open' : ''} style="margin-top:8px"><summary class="stats" style="font-size:13px">📋 Bilan de la semaine ${rv.w}</summary>${rv.lines.map(x => `<div class="stats" style="font-size:13px;margin-top:4px">${esc(x)}</div>`).join('')}${U && U.id === P.id && U.cw === cw ? '<button id="mtUndo" style="margin-top:8px">Garder le plan d\'avant</button>' : ''}</details>` : ''}
    ${ended ? '' : `<details style="margin-top:6px"><summary class="stats" style="font-size:13px">Séances de la semaine</summary><div class="mtWeek" style="margin-top:6px">${mtWeekHTML(W, P, cw)}</div></details>`}
    <details style="margin-top:6px"><summary class="stats" style="font-size:13px">Pourquoi ce plan</summary>${(P.notes || []).map(x => `<div class="stats" style="font-size:13px;margin-top:4px">${esc(x)}</div>`).join('')}</details>
    <div class="sbtn" style="margin-top:8px">${ended ? '<button class="primary" id="mtNext">Plan suivant</button>' : '<button class="primary" id="mtAdj">Ajuster</button><button id="mtEdit">Modifier</button>'}<button id="mtOff">Retirer</button></div></div>`;
  const b = (id, f) => { if ($(id)) $(id).onclick = f; };
  b('mtNext', () => mtOpen(true)); b('mtAdj', mtAdjust); b('mtEdit', () => mtOpen()); b('mtUndo', () => { const P2 = mtPlan(); if (!P2 || !U) return; store.set('aiPlan', { ...P2, weeks: U.weeks, gen: U.gen, req: U.req }); store.set('mtUndo', null); rebuildProgram(); renderAll(); toast('Plan d\'avant remis.'); });
  b('mtOff', () => { if (!confirm('Retirer ce plan ? Tes séances faites restent dans l\'historique.')) return; store.set('aiPlan', null); store.set('mtUndo', null); rebuildProgram(); viewW = null; renderAll(); render(); });
}
/* ---------- Ajustement rapide : une phrase ou un bouton ---------- */
function mtAdjust() {
  if (mtBusy()) return toast('Termine d\'abord la séance en cours.'); const P = mtPlan(); if (!P) return; mtSheet(); const S = P.req.sens || []; let sens = S.slice();
  $('mtBox').innerHTML = `<h3 style="margin:0 0 6px">Qu'est-ce qui a changé ?</h3><div class="qh" style="margin-bottom:10px">La suite du plan se recalcule tout de suite. Les séances déjà faites ne bougent pas.</div>
    <div class="mtAct"><button data-a="tired">😮‍💨 <b>Je suis fatigué</b><small>Cette semaine devient légère</small></button><button data-a="more">💪 <b>C'est trop facile</b><small>On monte un peu plus vite</small></button><button data-a="less">🥵 <b>C'est trop dur</b><small>Moins de volume pour la suite</small></button></div>
    <h4>Zone sensible</h4><div class="mtPick" id="mtS2">${Object.entries(MT_SENS).map(([k, l]) => `<button type="button" aria-pressed="${sens.includes(k)}" class="${sens.includes(k) ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div><button id="mtSOk" style="margin-top:8px">Appliquer</button>
    <h4>Absence</h4><div class="mt2"><div><label class="ql" for="mtA1">Du</label><input type="date" id="mtA1"></div><div><label class="ql" for="mtA2">Au</label><input type="date" id="mtA2"></div></div><button id="mtAOk" style="margin-top:8px">Ajouter l'absence</button>
    <h4>En tes mots</h4><input id="mtT2" style="width:100%" placeholder="Ex. : je pars du 3 au 10 février, mollet sensible"><button id="mtTOk" style="margin-top:8px">Appliquer</button>
    <div class="qh" style="margin-top:12px">En cas de douleur qui dure ou s'aggrave, arrête et consulte un professionnel.</div><div class="row" style="margin-top:12px"><button id="mtX">Fermer</button></div>`;
  const go = (o, msg) => { const n = mtNow(P), cw = Math.max(1, n.w), P2 = Moteur.adjust(P, mtState(), done, { cw, today: Math.max(0, n.k), ...o }); store.set('mtUndo', { id: P.id, cw, weeks: P.weeks, gen: P.gen, req: P.req }); store.set('aiPlan', P2); rebuildProgram(); viewW = null; renderAll(); $('mtSheet').classList.add('hide'); toast(msg, 4500); };
  const cw = Math.max(1, mtNow(P).w), easy = [...(P.req.easyW || []), cw];
  $('mtBox').querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a; a === 'tired' ? go({ req: { easyW: easy } }, 'Semaine allégée : récupère bien.') : a === 'more' ? go({ req: { push: Math.min(1.25, (P.req.push || 1) * 1.08) }, f: 1.06 }, 'La suite monte un peu plus vite.') : go({ req: { push: Math.max(0.7, (P.req.push || 1) * 0.92) }, f: 0.88 }, 'La suite est plus légère.'); });
  $('mtS2').querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.dataset.v; sens = sens.includes(k) ? sens.filter(x => x !== k) : [...sens, k]; b.classList.toggle('on'); b.setAttribute('aria-pressed', sens.includes(k)); });
  $('mtSOk').onclick = () => go({ req: { sens }, f: sens.length > S.length ? 0.92 : 1 }, sens.length ? 'Séances adaptées à ta zone sensible.' : 'Zone sensible retirée.');
  $('mtAOk').onclick = () => { const a = $('mtA1').value, b = $('mtA2').value; if (!a || !b || b < a) return toast('Choisis deux dates, dans l\'ordre.'); go({ req: { abs: [...(P.req.abs || []), { a, b }] } }, 'Absence prévue dans le plan.'); };
  $('mtTOk').onclick = () => { const R = Moteur.read($('mtT2').value), req = {}; if (R.abs.length) req.abs = [...(P.req.abs || []), ...R.abs]; if (R.sens.length) req.sens = [...new Set([...S, ...R.sens])]; if (R.tired) req.easyW = easy; if (R.no) { req.no = [...new Set([...(P.req.no || []), ...R.no])]; } for (const k of ['days', 'nRun', 'maxMin', 'maxWe', 'mus', 'bike', 'longDay']) if (R[k] != null) req[k] = R[k]; if (R.other.length) req.other = R.other;
    if (!Object.keys(req).length) return toast('Je n\'ai pas compris. Essaie avec une date, un jour ou une zone du corps.', 5000); go({ req, f: R.sens.length ? 0.92 : 1 }, 'Compris : ' + mtChips(R).concat(R.tired ? ['semaine allégée'] : []).join(' · ')); };
  $('mtX').onclick = () => $('mtSheet').classList.add('hide'); $('mtSheet').classList.remove('hide'); $('mtBox').scrollTop = 0;
}

/* ---------- Bilan automatique au début de chaque semaine ---------- */
function mtTick() {
  const P = mtPlan(); if (!P || mtBusy()) return false; const n = mtNow(P), cw = n.w; if (cw < 2 || cw > P.weeks.length || cw <= (P.adjW || 1)) return false;
  const st = mtState(), rv = Moteur.review(P, cw - 1, store.get('history', []) || [], done, musLog()); if (st.last > 13 && rv.act !== 'retour') { rv.act = 'reprise'; rv.f = 0.65; }
  const P2 = Moteur.adjust(P, st, done, { cw, today: n.k, rv }); P2.reviews = [...(P.reviews || []).slice(-11), { w: cw - 1, date: new Date().toISOString(), lines: rv.lines, act: rv.act, am: rv.am, pm: rv.pm }];
  store.set('mtUndo', { id: P.id, cw, weeks: P.weeks, gen: P.gen, req: P.req }); store.set('aiPlan', P2); return true;
}
extend('rebuildProgram', 'entraîneur intégré : bilan de la semaine, et vitesses recalculées quand tes allures ou ton tapis changent', function (next) {
  safe(() => { mtTick(); const P = mtPlan(); if (P && !mtBusy() && P.pSig !== Moteur.pSig()) store.set('aiPlan', Moteur.retime(P, done, Math.max(1, mtNow(P).w))); }); return next();
});
extend('renderAICard', 'entraîneur intégré : sa carte dans le Programme', function (next) {
  let el = $('aiCard'); if (!el) { const ph = $('planHead'); if (!ph) return; el = document.createElement('div'); el.id = 'aiCard'; ph.parentNode.insertBefore(el, ph); }
  const P = store.get('aiPlan', null); if (P && P.src === 'moteur') return mtCard(el, P);
  if (P) { next(); const c = el.querySelector('.sbtn'); if (c && !$('mtGo')) { c.insertAdjacentHTML('beforeend', '<button id="mtGo">Passer à l\'entraîneur intégré</button>'); $('mtGo').onclick = () => mtOpen(true); } return; }
  el.innerHTML = `<div class="card" style="margin-bottom:10px"><div style="display:flex;gap:10px;align-items:center"><span style="font-size:24px">🧭</span><div style="flex:1"><b>Ton plan sur mesure</b><div class="stats" style="font-size:13px">Course, muscu et vélo, d'après ton objectif, ton horaire et ton historique. Il s'ajuste tout seul chaque semaine.</div></div><button class="primary" id="mtNew0">Créer</button></div><details style="margin-top:8px"><summary class="stats" style="font-size:12px">J'ai déjà un plan fait par Claude</summary><button id="aiNew" style="margin-top:6px">Importer</button></details></div>`;
  $('mtNew0').onclick = () => mtOpen(); $('aiNew').onclick = () => aiOpen('new');
});
safe(() => { rebuildProgram(); renderAll(); });
// questionnaire du profil rempli : le plan se crée ou se met à jour tout de suite
if (store.get('mtAsk', 0)) { store.set('mtAsk', 0); setTimeout(() => safe(() => { const P0 = store.get('aiPlan', null); if (P0 && P0.src !== 'moteur') return;
  const q = store.get('quest', null) || {}, P = mtPlan(), r = mtMerge({ ...mtReq0(), goal: q.goal, disc: q.disc, level: q.level, days: q.days, nRun: P && P.req.nRun <= q.days.length ? P.req.nRun : null, maxMin: q.maxMin, maxWe: Math.max(q.maxMin, P ? P.req.maxWe || 0 : 0), weeks: q.weeks, date: q.goalDate || '', text: q.goalText || '' }, Moteur.read(q.goalText || '')); r.text = q.goalText || ''; mtSave(r, P && P.req.goal === r.goal ? P : null); toast(P ? 'Plan mis à jour.' : 'Ton plan est prêt, dans l\'onglet Programme.', 5000); }), 900); }
