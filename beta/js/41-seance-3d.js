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
