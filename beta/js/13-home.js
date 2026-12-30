/* PeakRun · Profils, questionnaire, accueil Carrière, vestiaire, cérémonie, nouveautés */
/* ================= Profils et questionnaire ================= */
function renderProfChip() { $('btnProf').textContent = '👤 ' + PROFILE.name + ' ▾'; }
function switchProfile(id) { gstore.set('active', id); location.reload(); }
function renderProfList() {
  $('profList').innerHTML = profiles.map(p => {
    const q = makeStore(pfxOf(p.id)).get('quest', null);
    const st2 = makeStore(pfxOf(p.id)), ap = st2.get('aiPlan', null), sub = ap ? (ap.src === 'moteur' ? 'Plan sur mesure · ' : ap.src === 'import' ? 'Mon programme · ' : 'Plan de Claude · ') + ap.weeks.length + ' sem.' : q && q.goal && !q.keepTQ ? Coach.GOALS[q.goal].label + ' · ' + q.weeks + ' sem.' : 'Aucun plan';
    return `<div class="prow"><div class="t"><b>${esc(p.name)}</b>${p.id === PID ? ' <span style="display:inline;color:var(--acc)">· actif</span>' : ''}<span>${esc(sub)}</span></div>
      ${p.id === PID ? '' : `<button data-sw="${p.id}">Choisir</button>`}<button data-ed="${p.id}">Modifier</button>${p.id === 'main' ? '' : `<button data-del="${p.id}" aria-label="Supprimer le profil" title="Supprimer le profil">✕</button>`}</div>`;
  }).join('');
  $('profList').querySelectorAll('[data-sw]').forEach(b => b.onclick = () => switchProfile(b.dataset.sw));
  $('profList').querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { $('profSheet').classList.add('hide'); openQuest(b.dataset.ed); });
  $('profList').querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const p = profiles.find(x => x.id === b.dataset.del);
    if (!confirm(T('Supprimer le profil de ' + p.name + ' et toute sa progression ?'))) return;
    const pfx = pfxOf(p.id); try { Object.keys(localStorage).filter(k => k.startsWith(pfx)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    profiles = profiles.filter(x => x.id !== p.id); gstore.set('profiles', profiles);
    if (p.id === PID) switchProfile('main'); else renderProfList();
  });
}
$('btnProf').onclick = () => { if (run.w || race.active) return toast('Termine d\'abord la séance en cours.'); renderProfList(); $('profSheet').classList.remove('hide'); };
$('btnProfClose').onclick = () => $('profSheet').classList.add('hide');
$('btnNewProf').onclick = () => { $('profSheet').classList.add('hide'); openQuest(null); };

function openQuest(id) {
  const isNew = !id, p = isNew ? { id: 'p' + Date.now().toString(36), name: '' } : profiles.find(x => x.id === id);
  const st = makeStore(pfxOf(p.id)), q0 = st.get('quest', null) || {};
  const days = q0.days || [1, 3, 5];
  const opt = (v, l, sel) => `<option value="${v}" ${sel ? 'selected' : ''}>${esc(l)}</option>`;
  $('questBox').innerHTML = `<h3>${isNew ? 'Nouveau profil' : 'Profil de ' + esc(p.name)}</h3>
    <div class="qh">Quelques questions pour bâtir un plan sur mesure. Tout reste sur cet appareil.</div>
    <label class="ql">Prénom</label><input id="qName" value="${esc(p.name)}" placeholder="Ex. : Alex">
    <div id="qBody">
    <h4>Objectif</h4>
    <label class="ql">Type de course visé</label>
    <div class="discPick" id="qDisc" role="radiogroup"><button type="button" role="radio" data-disc="route">🏙 Route</button><button type="button" role="radio" data-disc="trail">🌲 Trail</button></div>
    <div class="qh" id="qDiscHint"></div>
    <label class="ql">Ton objectif, en tes mots</label>
    <textarea id="qGoalTxt" rows="4" style="width:100%" maxlength="1500" placeholder="Ex. : courir un trail de 18 km en mai, prendre du muscle, perdre du poids, revenir d'une blessure, préparer un 10 km en moins d'une heure… Ajoute tes contraintes : jours, autres sports, matériel, douleurs.">${esc(q0.goalText || (st.get('aiReq', {}) || {}).req || '')}</textarea>
    <div class="qh">L'app le lit pour bâtir ton plan : course, vélo et muscu, sans connexion.</div>
    <label class="ql">Objectif principal</label><select id="qGoal"></select>
    <label class="ql">Course objectif (facultatif)</label><select id="qRoute"></select>
    <label class="ql">Date de l'objectif (facultatif)</label><input type="date" id="qDate" value="${q0.goalDate || ''}">
    <label class="ql">Sinon, durée du plan</label><select id="qWeeks">${[6, 8, 10, 12, 16, 20, 24].map(n => opt(n, n + ' semaines', (q0.weeks || 12) === n)).join('')}</select>
    <h4>Ton point de départ</h4>
    <label class="ql">Niveau actuel</label><select id="qLevel">${Coach.LEVELS.map((l, k) => opt(k, l, (q0.level ?? 1) === k)).join('')}</select>
    <label class="ql">Temps sur 5 km (facultatif)</label><input id="qT5" inputmode="numeric" placeholder="mm:ss, ex. 28:30" value="${q0.t5 ? fmtTime(q0.t5) : ''}">
    <div class="qh">Sert à calculer tes allures. Sans temps, on estime d'après ton niveau ; tu pourras les corriger dans Réglages.</div>
    <h4>Ton horaire</h4>
    <label class="ql">Jours d'entraînement sur le tapis (2 à 5)</label>
    <div class="days7">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, k) => `<label>${d}<input type="checkbox" data-day="${k}" ${days.includes(k) ? 'checked' : ''}></label>`).join('')}</div>
    <label class="ql">Durée maximale d'une séance</label><select id="qMax">${[30, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360].map(n => opt(n, n >= 180 ? n / 60 + ' h' : n + ' min', (q0.maxMin || 60) === n)).join('')}</select>
    </div>
    <div class="row" style="margin-top:16px"><button id="qCancel">Annuler</button><button class="primary" id="qSave">${isNew ? 'Créer le profil' : 'Enregistrer'}</button></div>
    <div class="qh" style="margin-top:10px">Ce plan est un guide général, pas un avis médical. En cas de douleur, de problème de santé ou de grossesse, parles-en d'abord à un professionnel.</div>`;
  // route ou trail : les objectifs, les courses proposées et le programme suivent ce choix
  let disc = Coach.disc({ goal: q0.goal || '10k', disc: q0.disc });
  const fillDisc = () => {
    document.querySelectorAll('#qDisc [data-disc]').forEach(b => { const on = b.dataset.disc === disc; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    $('qDiscHint').textContent = disc === 'route' ? 'Programme axé sur l\'allure : intervalles, tempo et allure objectif. Les courses se déroulent en ville, sur route.' : 'Programme axé sur le dénivelé : côtes, montées et longues sorties en sentier. Les courses se déroulent en forêt.';
    const gs = Object.entries(Coach.GOALS).filter(([k, g]) => g.disc === 'both' || (disc === 'route' ? !g.trail : g.trail)), cur = $('qGoal').value || q0.goal || '10k';
    $('qGoal').innerHTML = gs.map(([k, g]) => opt(k, g.label, k === cur)).join(''); if (!gs.some(([k]) => k === cur)) $('qGoal').value = disc === 'route' ? '10k' : 'trailc';
    const rs = Object.entries(Program.ROUTES).filter(([k, r]) => !r.bike && r.km && (disc === 'route') === (r.cat === 'route' || r.cat === 'piste')).sort((a, b) => a[1].km - b[1].km), rc = $('qRoute').value || q0.goalRoute || '';
    $('qRoute').innerHTML = '<option value="">Aucune course précise</option>' + rs.map(([k, r]) => opt(k, r.name + ' · ' + r.km + ' km', k === rc)).join('');
  };
  document.querySelectorAll('#qDisc [data-disc]').forEach(b => b.onclick = () => { disc = b.dataset.disc; fillDisc(); });
  fillDisc();
  $('qCancel').onclick = () => $('questSheet').classList.add('hide');
  $('qSave').onclick = () => {
    const name = $('qName').value.trim(); if (!name) return toast('Entre un prénom.');
    const dsel = [...document.querySelectorAll('[data-day]')].filter(x => x.checked).map(x => +x.dataset.day);
    if (dsel.length < 2 || dsel.length > 5) return toast('Choisis de 2 à 5 jours.');
    const t5 = $('qT5').value.trim() ? parseDur($('qT5').value) : null;
    if (t5 != null && (t5 < 12 * 60 || t5 > 75 * 60)) return toast('Temps sur 5 km entre 12 et 75 minutes, au format mm:ss.');
    const start = Coach.mondayISO(new Date()), goalDate = $('qDate').value || null;
    let weeks = +$('qWeeks').value;
    if (goalDate) { weeks = Math.ceil((Date.parse(goalDate) - Date.parse(start) + 86400000) / (7 * 86400000)); if (weeks < 4) return toast('La date de l\'objectif doit être dans au moins 4 semaines.'); weeks = Math.min(40, weeks); }
    const q = { id: p.id, goal: $('qGoal').value, level: +$('qLevel').value, t5, days: dsel, maxMin: +$('qMax').value, weeks, start, goalDate, goalRoute: ($('qRoute') && $('qRoute').value) || null, disc, goalText: $('qGoalTxt').value.trim().slice(0, 1500) };
    if (q.goalText) { const AR = st.get('aiReq', {}) || {}; st.set('aiReq', { ...AR, req: q.goalText, date: goalDate || AR.date || '' }); }
    st.set('mtAsk', 1); // le plan se bâtit au chargement (js/45-plan.js)
    if (q.goal === 'debut' && q.level >= 2) q.level = 1;
    st.set('quest', q);
    // allures calculées (uniquement si le profil est nouveau ou si la personne le confirme)
    const sset = st.get('settings', {}), newP = Coach.paces(q);
    if (isNew || !sset.p || confirm(T('Recalculer les allures de ' + name + ' à partir de ces réponses ?'))) { sset.p = newP; st.set('settings', sset); st.set('rating', null); }
    saveProf(p, name, isNew);
  };
  $('questSheet').classList.remove('hide');
}
function saveProf(p, name, isNew) {
  p.name = name; safe(() => { CR_CACHE = null; }); // la carrière relit le choix route ou trail
  if (isNew) profiles.push(p);
  gstore.set('profiles', profiles);
  if (isNew || p.id === PID) switchProfile(p.id);
  else { $('questSheet').classList.add('hide'); toast('Profil enregistré.'); }
}
renderProfChip();

/* ===================== PeakRun, le jeu : accueil Carrière, Vestiaire, cérémonies =====================
   L'accueil réunit l'athlète, la prochaine épreuve (un seul objectif), l'entraînement du jour, le classement,
   le Journal du trail, les rivaux et le commanditaire. Rien ici ne change la vitesse du tapis ni les CPU.
   Le mode démo n'enregistre rien (crSave refuse déjà). */

/* ---------- Navigation : Carrière, Entraînement (Programme / Séances / Muscu), Courses, Vestiaire, Journal, Réglages ---------- */
const TAB_SECS = ['car', 'prog', 'lib', 'mus', 'bike', 'race', 'hist', 'set'], TRAIN_SUB = ['prog', 'lib', 'mus', 'bike'];
let trainSub = 'prog';
function goTab(t) {
  if (!TAB_SECS.includes(t)) t = 'car'; // l'ancien Vestiaire (retiré) mène à la Carrière : athlète, boutique et palmarès y sont
  const main = TRAIN_SUB.includes(t) ? 'prog' : t;
  if (['hist', 'set'].includes(main)) {
    const nav = $('tabs'), more = nav && nav.querySelector('[data-pr-more]');
    if (nav && more) {
      nav.classList.add('pr-more-open');
      more.setAttribute('aria-expanded', 'true');
      more.textContent = 'Fermer';
    }
  }
  if (main === 'prog') trainSub = t;
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === main));
  TAB_SECS.forEach(s => { const el = $('t-' + s); if (el) el.classList.toggle('hide', s !== t); });
  const gt = $('gTop'); if (gt) gt.classList.toggle('hide', t !== 'car');
  const tn = $('trainNav'); if (tn) { tn.classList.toggle('hide', main !== 'prog'); tn.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.sub === t)); }
  if (t === 'hist') safe(renderHist);
  if (t === 'mus') safe(renderMus);
  if (t === 'bike') safe(renderBike);
  if (t === 'car') safe(renderHome);
}

// fenêtre surgissante de jeu (niveau, récompense) : sons de récompense, se ferme seule
function gamePop(ic, title, txt, ms = 4200) {
  if (PRO) return; // PeakRun Program : le jeu avance en silence
  try {
    let el = $('gamePop'); if (!el) { el = document.createElement('div'); el.id = 'gamePop'; document.body.appendChild(el); el.onclick = () => el.classList.remove('on'); }
    el.innerHTML = `<div class="gpIc">${ic}</div><div class="gpT">${esc(title)}</div>${txt ? `<div class="gpS">${esc(txt)}</div>` : ''}`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    safe(() => { if (settings.voice !== false) Cue.win(); });
    clearTimeout(gamePop.t); gamePop.t = setTimeout(() => el.classList.remove('on'), ms);
  } catch (e) {}
}

$('bleHint').textContent = navigator.bluetooth ? "Allume le tapis, puis choisis-le dans la liste (souvent « I_TL… »). Ferme l'app iFit avant, sinon elle garde la connexion."
  : "Bluetooth web non disponible ici. Sur iPhone ou iPad, ouvre cette page dans l'app gratuite Bluefy. Le mode démo marche partout.";
rebuildProgram(); applyUnits();
if (!gstore.get('welcomed', false)) { $('welcomeSheet').classList.remove('hide'); }
$('btnWelcome').onclick = () => { gstore.set('welcomed', true); gstore.set('news', NEWS_V); $('welcomeSheet').classList.add('hide'); };
/* ---------- Nouveautés (une fois par version) ---------- */
const NEWS_V = '2026-12-30';
const NEWS = [
  ['🚪', 'Deux versions', 'PeakRun Career pour jouer, PeakRun Program pour s\'entraîner. Mêmes séances et mêmes données : touche le logo pour changer.'],
  ['📖', 'Une histoire de saison', 'Dans Career : une entraîneuse, un rival qui apprend de ses défaites, une légende sur le départ. Tes résultats et tes choix décident de la suite.'],
  ['📋', 'Ton propre programme', 'Dans Program : importe un PDF, un fichier Excel ou Word, un calendrier ou un texte collé, puis corrige chaque séance avant de commencer.'],
  ['🧭', 'Plan sur mesure', 'Raconte ton objectif en tes mots : l\'app bâtit ton plan, fait le bilan chaque semaine et l\'ajuste, sans connexion.'],
  ['📈', 'Progrès', 'Dans Program : volume, charge, efficacité cardiaque et temps possibles, du 5 km au marathon.'],
  ['🎬', 'Mode cinéma', 'Pendant une course en 3D, la caméra réagit aux moments forts et l\'écran s\'allège. Touche-le pour tout revoir.']
];
function showNews() {
  $('newsBox').innerHTML = `<h3>Quoi de neuf ? ✨</h3>${NEWS.map(([ic, t, d]) => `<div class="hrow"><div style="font-size:22px;width:30px;text-align:center;flex:none">${ic}</div><div class="t" style="white-space:normal"><b>${t}</b><span>${d}</span></div></div>`).join('')}<div class="row" style="margin-top:12px"><button class="primary" id="btnNews">Super !</button></div>`;
  $('newsSheet').classList.remove('hide');
  $('btnNews').onclick = () => { gstore.set('news', NEWS_V); $('newsSheet').classList.add('hide'); safe(newsBanner); };
}
$('btnShowNews').onclick = showNews;
$('btnTipAgain').onclick = () => { gstore.set('arenaTip', false); toast('L\'aide s\'affichera au début de ta prochaine course en 3D.'); };
// petite carte non bloquante (jamais par-dessus le bouton STOP) : la feuille s'ouvre seulement sur demande
function newsBanner() {
  const b = $('newsBan'); if (!b) return;
  if (gstore.get('news', '') === NEWS_V || !gstore.get('welcomed', false)) { b.classList.add('hide'); return; }
  b.classList.remove('hide'); b.innerHTML = `<div style="flex:1">✨ <b>Nouveautés</b> : ta semaine de muscu, supersets, progression par exercice, tes haltères…</div><button id="newsGo" class="primary">Voir</button><button id="newsX" aria-label="Fermer">✕</button>`;
  $('newsGo').onclick = () => { showNews(); }; $('newsX').onclick = () => { gstore.set('news', NEWS_V); newsBanner(); };
}
safe(newsBanner);

