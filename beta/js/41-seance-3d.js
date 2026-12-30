/* PeakRun · Séances en 3D ou en vue classique
   Les courses et les épreuves se courent toujours en 3D. Au choix aussi : la piste d'athlétisme de 400 m.
   Pour toutes les autres séances (programme, carte de saison,
   répertoire, test de 12 min, stages, vélo, plan de Claude), on propose au joueur la vue qu'il préfère ;
   il peut retenir son choix (Réglages › Séances). Le pilotage du tapis ne change pas. */
// la piste n'a de sens que pour une séance à plat : aucun segment au-dessus de 1 % d'inclinaison (et jamais à vélo)
function w3Flat(w) { return !w.bike && (w.segs || []).every(x => (+x.i || 0) <= 1); }
function w3Ask(w, classic) {
  let sh = $('w3Sheet'); if (!sh) { sh = document.createElement('div'); sh.id = 'w3Sheet'; sh.className = 'sheet'; sh.style.zIndex = 60; document.body.appendChild(sh); }
  sh.innerHTML = `<div class="sheetBox" role="dialog" aria-modal="true" aria-labelledby="w3T">
    <h3 id="w3T" style="margin-top:0">${esc(w.name || 'Séance')}</h3>
    <p class="stats" style="margin:0 0 12px">Comment veux-tu faire cette séance ?</p>
    <div class="w3Pick"><button class="primary" id="w3Go3d"><b>🏔 En 3D</b><span>${PRO ? 'Sur un parcours, avec ta dernière fois à tes côtés' : 'Sur un parcours, avec des partenaires d\'entraînement et ta dernière fois'}</span></button>
    <label class="w3Decor" style="display:block;margin:-2px 0 6px">Décor<select id="w3Map" style="width:100%">${decorOptions(settings.trailV)}</select></label>
    <label class="w3Decor" style="display:block;margin:-2px 0 6px"><span>Météo et heure</span>${ambSelectHTML('w3Amb')}</label>
    ${!w3Flat(w) ? '' : `<button id="w3GoTrack"><b>🏟 Sur la piste de 400 m</b><span>Au stade, en tours de piste : idéal pour les intervalles et les tests</span></button>`}
    <button id="w3GoClassic"><b>📊 Vue classique</b><span>Minuteur, segments et graphique, plus léger pour l'appareil</span></button></div>
    <label class="w3Keep"><input type="checkbox" id="w3Keep"> Retenir mon choix (modifiable dans Réglages)</label>
    <div class="row" style="margin-top:10px"><button id="w3X">Annuler</button></div></div>`;
  sh.classList.remove('hide');
  const done = v => { if ($('w3Keep').checked) { settings.w3pref = v; saveSettings(); } sh.classList.add('hide'); };
  $('w3Amb').classList.add('ambSel'); $('w3Amb').style.width = '100%'; ambBind('w3Amb'); noSnow($('w3Amb'), $('w3Map').value === 't:sable');
  $('w3Map').onchange = e => { const v = e.target.value; settings.trailV = v === 'trail' ? null : v.slice(2); saveSettings(); noSnow($('w3Amb'), v === 't:sable'); }; // même choix que dans l'onglet Course
  $('w3Go3d').onclick = () => { done('3d'); startWorkout3D({ ...w, view: '3d' }); };
  if ($('w3GoTrack')) $('w3GoTrack').onclick = () => { done('piste'); startWorkout3D({ ...w, view: '3d', track: true }); };
  $('w3GoClassic').onclick = () => { done('classic'); classic(); };
  $('w3X').onclick = () => sh.classList.add('hide');
  setTimeout(() => $('w3Go3d').focus(), 30);
}
extend('startWorkout', 'séance : proposer la 3D ou la vue classique', function (s0, w, ...a) {
  if (!w || w3.on || w.view || race.active || run.w || !ctl.ready) return s0(w, ...a); // déjà choisi, ou rien à proposer
  const pref = settings.w3pref;
  if (pref === '3d') return startWorkout3D({ ...w, view: '3d' });
  if (pref === 'piste') return startWorkout3D({ ...w, view: '3d', track: w3Flat(w) }); // séance en pente : parcours 3D habituel
  if (pref === 'classic') return s0(w, ...a);
  w3Ask(w, () => s0({ ...w, view: 'classic' }, ...a));
});
// Réglages : demander, toujours en 3D ou toujours en vue classique
(function () {
  const amb = $('sAmb'), card = amb && amb.closest('.card'); if (!card || $('sW3')) return;
  card.insertAdjacentHTML('beforeend', `<div style="margin-top:10px"><b>🏃 Séances d'entraînement</b><div class="stats" style="margin:2px 0 6px">Les courses et les épreuves sont toujours en 3D. Pour les séances :</div>
    <select id="sW3"><option value="">Me demander à chaque séance</option><option value="3d">Toujours en 3D</option><option value="piste">Sur la piste de 400 m quand la séance est à plat</option><option value="classic">Toujours en vue classique</option></select></div>`);
  $('sW3').value = settings.w3pref || '';
  $('sW3').onchange = e => { settings.w3pref = e.target.value || null; saveSettings(); };
})();

/* ---------- Graphique de la séance en 3D : pente en blocs, vitesse en ligne, sur le même temps ----------
   À gauche, les valeurs réelles du moment. La suite montre ce qui est prévu (avec tes corrections + et −) ; le passé montre ce que tu as vraiment couru.
   À vélo, la ligne donne la puissance. Les deux courbes ont chacune leur bande : rien ne se chevauche. */
const W3G = { log: [], key: '', w: null };
function w3Graph() {
  const box = $('aStrip'), w = run.w; if (!box || !w || !w.segs) return; const S = w.segs, bike = !!w.bike;
  if (W3G.w !== w) Object.assign(W3G, { w, log: [], key: '' });
  const V = s => bike ? s.s : clampS(segSpeed(s)), I = s => Math.max(0, bike ? s.i || 0 : clampI(segInc(s))), tot = S.reduce((a, s) => a + s.d, 0), cum = []; S.reduce((a, s) => (cum.push(a), a + s.d), 0);
  const now = Math.min(tot, (cum[run.idx] || 0) + Math.min(run.segT, S[run.idx] ? S[run.idx].d : 0)), vr = bike ? ctl.watts || 0 : ctl.speed || 0, ir = Math.max(0, ctl.incline || 0), L = W3G.log, la = L[L.length - 1];
  if (!run.paused && (!la || now - la[0] >= Math.max(1, tot / 700) || now < la[0])) L.push([now, vr, ir, run.idx]);
  const W = Math.max(220, box.clientWidth - 112), H = box.clientHeight || 104, key = [W, H, run.adjS, run.adjI, run.ivAdj || 0, S.length].join();
  const top = 17, vb = Math.round(H * 0.5), ib = H - 3, it = vb + 17, vs = S.map(V), vmx = Math.max(...vs), vmn = Math.min(...vs), lo = Math.max(0, vmn - Math.max(bike ? 25 : 1, (vmx - vmn) * 0.35)), hi = vmx + (bike ? 10 : 0.4), imx = Math.max(5, ...S.map(I));
  const X = t => t / tot * W, Yv = v => vb - (Math.max(lo, Math.min(hi * 1.06, v)) - lo) / (hi - lo) * (vb - top), Yi = i => ib - Math.min(1, i / imx) * (ib - it), f = n => n.toFixed(1);
  if (W3G.key !== key || !$('w3g')) { // le plan ne se redessine que s'il change
    W3G.key = key; let line = '', lab = '', lx = -99, lv = null;
    S.forEach((s, k) => { const a = X(cum[k]), b = X(cum[k] + s.d), y = Yv(V(s)); line += (k ? 'L' : 'M') + f(a) + ' ' + f(y) + 'L' + f(b) + ' ' + f(y); const t = bike ? Math.round(V(s)) + '' : fmt1(toDisp(V(s))).replace(/[.,]0$/, ''), mid = (a + b) / 2; if (b - a >= 30 && mid - lx >= 34 && t !== lv && mid < W - 12) { lab += `<text x="${f(mid)}" y="${f(y - 5)}" text-anchor="middle">${t}</text>`; lx = mid; lv = t; } });
    let ix = -99; S.forEach((s, k) => { const i = I(s), a = X(cum[k]), b = X(cum[k] + s.d), m = (a + b) / 2; if (i >= 3 && b - a >= 9 && m - ix >= 30 && !(k && I(S[k - 1]) === i)) { lab += `<text class="it" x="${f(m)}" y="${f(Math.max(it + 1, Yi(i) - 3))}" text-anchor="middle">${fmt1(i).replace(/[.,]0$/, '')} %</text>`; ix = m; } });
    box.innerHTML = `<div class="w3G" id="w3g" data-noi18n><div class="w3L"><div class="v"><small>${T(bike ? 'Puissance' : 'Vitesse')}</small><b id="w3gV"></b></div><div class="i"><small>${T('Pente')}</small><b id="w3gI"></b></div></div><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${T('Vitesse et pente de la séance')}"><rect id="w3gC" y="0" height="${H}" fill="#fff" opacity=".12"/>${S.map((s, k) => { const y = I(s) > 0 ? Yi(I(s)) : ib - 1.5; return `<rect class="b" x="${f(X(cum[k]) + 0.6)}" y="${f(y)}" width="${f(Math.max(1, X(s.d) - 1.2))}" height="${f(ib - y)}" rx="1.5"/>`; }).join('')}<path class="p" d="${line}"/><path class="ai" id="w3gAI"/><path class="ab" id="w3gAB"/><path class="a" id="w3gA"/>${lab}<line id="w3gN" y1="${top}" y2="${ib}"/><circle id="w3gD" r="5.5"/></svg></div>`;
  }
  let a = '', ai = '', pv = null; for (const p of L) { const br = !pv || p[0] < pv[0] || p[0] - pv[0] > Math.max(12, tot / 60); if (br && pv) ai += `L${f(X(pv[0]))} ${ib}Z`; a += (br ? 'M' : 'L') + f(X(p[0])) + ' ' + f(Yv(p[1])); ai += br ? `M${f(X(p[0]))} ${ib}L${f(X(p[0]))} ${f(Yi(p[2]))}` : `L${f(X(p[0]))} ${f(Yi(p[2]))}`; pv = p; } if (pv) ai += `L${f(X(pv[0]))} ${ib}Z`;
  $('w3gA').setAttribute('d', a || 'M0 0'); $('w3gAB').setAttribute('d', a || 'M0 0'); $('w3gAI').setAttribute('d', ai || 'M0 0'); const x = f(X(now)), s = S[run.idx], N = $('w3gN'), D = $('w3gD'), C = $('w3gC'); N.setAttribute('x1', x); N.setAttribute('x2', x); D.setAttribute('cx', x); D.setAttribute('cy', f(Yv(vr)));
  if (s) { C.setAttribute('x', f(X(cum[run.idx]))); C.setAttribute('width', f(X(s.d))); }
  $('w3gV').innerHTML = (bike ? Math.round(vr) : fmt1(toDisp(vr))) + `<i>${bike ? 'W' : uS()}</i>`; $('w3gI').innerHTML = fmt1(ir) + '<i>%</i>';
}
extend('stripDots', 'séance en 3D : graphique de vitesse et de pente à la place du seul relief', function (next, list) {
  const on = arena.mode === 'workout' && w3.on && run.w; $('arena').classList.toggle('w3s', !!on); if (!on) return next(list); safe(() => mapDots(list)); safe(w3Graph);
});
extend('closeArena', 'graphique de séance : remis à zéro', function (next, ...a) { Object.assign(W3G, { w: null, log: [], key: '' }); $('arena').classList.remove('w3s'); return next(...a); });
