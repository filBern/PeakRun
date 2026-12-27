/* PeakRun · Répertoire d'entraînements
   L'onglet Entraînement devient un répertoire de séances à piger à la pièce, filtrable par type et par durée
   (les deux filtres se combinent). Le programme de saison reste dans l'onglet Carrière. */
const REP_TYPES = [
  ['facile', '🏃', 'Facile'], ['cotes', '⛰', 'Côtes'], ['fract', '⚡', 'Fractionné'], ['seuil', '🔥', 'Seuil'],
  ['vallons', '〰️', 'Vallons'], ['marche', '🥾', 'Marche en côte'], ['allure', '🎯', 'Allure objectif'], ['longue', '🌲', 'Sortie longue'], ['ultra', '🏔', 'Ultra'], ['test', '⏱', 'Test'], ['mes', '⭐', 'Mes séances']
];
const REP_LEN = [['20', '≤ 20 min', 0, 20], ['30', '20–30 min', 20, 30], ['45', '30–45 min', 30, 45], ['60', '45–60 min', 45, 60], ['90', '60 min et +', 60, 1e9]];
const REP_TYPE_OF = {
  't-sprint': 'cotes', 't-jerk': 'cotes', 't-acc': 'cotes', 't-3min': 'cotes', 't-4min': 'cotes', 't-31': 'cotes', 't-pyra': 'cotes',
  't-3030': 'fract', 't-norv': 'fract', 't-uptempo': 'seuil', 't-beast': 'seuil', 't-escal': 'seuil',
  't-hikejog': 'marche', 't-rh': 'marche', 't-grimpe': 'marche', 't-rhr': 'marche',
  't-relance': 'vallons', 't-vallons': 'vallons', 't-strides': 'facile', 't-prog': 'longue', 't-fastfin': 'longue', 't-rhlong': 'longue',
  't-hike': 'marche', 't-ultra': 'ultra', 't-b2b': 'ultra',
  'r-easy': 'facile', 'r-strides': 'facile', 'r-prog': 'longue', 'r-400': 'fract', 'r-1000': 'fract', 'r-pyra': 'fract', 'r-tempo': 'seuil', 'r-cruise': 'seuil',
  'r-mp': 'allure', 'r-mplong': 'allure', 'r-hills': 'cotes', 'r-rwlong': 'ultra', 'r-b2b': 'ultra',
  'p-test': 'facile', 'p-easy': 'facile', 'p-pyr': 'cotes', 'p-cotes': 'cotes', 'p-tempo': 'seuil', 'p-hike': 'marche', 'p-fart': 'vallons'
};
let repF = Object.assign({ type: null, len: null, disc: null }, safe2(() => store.get('repF', null)) || {});
const repDisc = () => repF.disc || discOf(); // séances de trail ou de route : par défaut, la discipline du profil
const repDur = w => w.segs.reduce((a, s) => a + s.d, 0);
function repAll() {
  const out = [], seen = new Set(), add = (w, type) => {
    if (!w || !w.segs || !w.segs.length) return; const d = repDur(w), key = w.name + '|' + Math.round(d / 60);
    if (seen.has(key) || d < 120 || d > 4 * 3600) return; seen.add(key); out.push(Object.assign({}, w, { type, dur: d }));
  };
  // catalogue de la discipline choisie (trail ou route) : trois longueurs par séance (courte, normale, longue)
  const road = repDisc() === 'route', CAT = road ? (typeof ROAD !== 'undefined' ? ROAD : []) : (typeof TRAIL !== 'undefined' ? TRAIL : []);
  for (const T of CAT) {
    const ks = [...new Set([T.n[1], T.n[0], T.n[2]])];
    for (const k of ks) { const b = safe2(() => libBuild(T.id, k)); if (b) add({ id: 'p-' + b.id + '-' + k, name: b.name, segs: b.segs, why: b.why }, REP_TYPE_OF[T.id] || 'facile'); }
  }
  if (!road) for (const w of [...PRESETS, ...(safe2(pacePresets) || [])]) if (REP_TYPE_OF[w.id]) add(w, REP_TYPE_OF[w.id]);
  const t = typeof cmTestSess === 'function' && safe2(cmTestSess); if (t && t.segs) add({ id: 'p-test12', name: t.name || 'Test 12 min', segs: t.segs, why: t.why || 'Mesure ta forme : ajuste tes allures pour toutes les séances.' }, 'test');
  for (const w of custom) add(w, 'mes');
  return out.sort((a, b) => a.dur - b.dur);
}
function repLenOk(w) { if (!repF.len) return true; const L = REP_LEN.find(x => x[0] === repF.len), m = w.dur / 60; return !L || (m > L[2] + 0.5 && m <= L[3] + 0.5); }
const repMatch = w => (!repF.type || w.type === repF.type) && repLenOk(w);
function repStart(w) {
  if (!ctl.ready) { toast('Jumelle d\'abord ton tapis (ou essaie la démo), tout en haut.', 5000); const c = $('connectCard'); if (c) { c.classList.remove('hide'); c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
  if (run.w) return toast('Une séance est déjà en cours.');
  startWorkout(w);
}
function renderRep() {
  const sec = $('t-lib'); if (!sec) return;
  let box = $('rep'); if (!box) { box = document.createElement('div'); box.id = 'rep'; sec.prepend(box); }
  const all = repAll(), list = all.filter(repMatch), tLab = Object.fromEntries(REP_TYPES.map(x => [x[0], x]));
  const chip = (grp, v, lab, n) => `<button class="chip${repF[grp] === v ? ' on' : ''}${n === 0 ? ' zero' : ''}" data-rf="${grp}" data-v="${v == null ? '' : v}">${lab}${n != null ? ` <small>${n}</small>` : ''}</button>`;
  const types = REP_TYPES.filter(t => all.some(w => w.type === t[0]));
  box.innerHTML = `<div class="repHead"><div><b>Répertoire d'entraînements</b><span>Pige une séance à la pièce. Filtre par type, par durée, ou les deux.</span></div><button class="primary" id="repRand">Piger au hasard</button></div>
    <div class="repF"><span>Discipline</span><button class="chip${repDisc() === 'trail' ? ' on' : ''}" data-rd="trail">⛰ Trail</button><button class="chip${repDisc() === 'route' ? ' on' : ''}" data-rd="route">🛣 Route</button></div>
    <div class="repF"><span>Type</span>${chip('type', null, 'Tous')}${types.map(t => chip('type', t[0], t[1] + ' ' + t[2], all.filter(w => w.type === t[0] && repLenOk(w)).length)).join('')}</div>
    <div class="repF"><span>Durée</span>${chip('len', null, 'Toutes')}${REP_LEN.map(L => chip('len', L[0], L[1])).join('')}</div>
    <p class="repN">${list.length} séance${list.length > 1 ? 's' : ''}${repF.type || repF.len ? ` · <a href="#" id="repClear">effacer les filtres</a>` : ''}</p>
    <div class="repList">${list.length ? '' : '<p class="hint">Aucune séance avec ces deux filtres. Essaie une autre durée.</p>'}</div>`;
  const L = box.querySelector('.repList');
  for (const w of list) {
    const t = tLab[w.type] || ['', '🏃', ''], d = document.createElement('div'); d.className = 'repW'; d.dataset.type = w.type;
    d.innerHTML = `<div class="repHd" role="button" tabindex="0" aria-expanded="false"><span class="repTx"><b></b><small>${fmtDur(w.dur)} · ${fmt1(toDisp(segKm(w.segs)))} ${uD()} · D+ ≈ ${Math.round(segDplus(w.segs))} m · ${t[2]}</small></span></div><button class="repGo">▶ Démarrer</button>
      <div class="repMore"><div class="prof" style="height:40px">${profileHTML(w.segs, -1, 40)}</div><p class="stats why"></p><button class="repCopy">${w.type === 'mes' ? 'Modifier' : 'Copier et modifier'}</button></div>`;
    d.querySelector('b').textContent = w.name; const y = d.querySelector('.why'); if (w.why) y.textContent = '💡 ' + w.why; else y.remove();
    d.querySelector('.repGo').onclick = e => { e.preventDefault(); e.stopPropagation(); repStart(w); };
    const hd = d.querySelector('.repHd'), tog = () => { const o = !d.classList.contains('open'); d.classList.toggle('open', o); hd.setAttribute('aria-expanded', o); };
    hd.onclick = tog; hd.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } };
    d.querySelector('.repCopy').onclick = () => openEditor(w.type === 'mes' ? w : Object.assign({}, w, { id: 'p-' + w.id }));
    L.append(d);
  }
  box.querySelectorAll('[data-rf]').forEach(b => b.onclick = () => { const g = b.dataset.rf, v = b.dataset.v || null; repF[g] = repF[g] === v ? null : v; safe(() => store.set('repF', repF)); renderRep(); });
  box.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => { repF.disc = b.dataset.rd; repF.type = null; safe(() => store.set('repF', repF)); renderRep(); });
  const cl = $('repClear'); if (cl) cl.onclick = e => { e.preventDefault(); repF = { type: null, len: null, disc: repF.disc }; safe(() => store.set('repF', repF)); renderRep(); };
  $('repRand').onclick = () => {
    if (!list.length) return toast('Aucune séance avec ces filtres.');
    const w = list[Math.floor(Math.random() * list.length)], el = [...L.children].find(x => x.querySelector('b') && x.querySelector('b').textContent === w.name);
    L.querySelectorAll('.repW.open').forEach(x => x.classList.remove('open'));
    if (el) { el.classList.add('open'); el.classList.add('repPick'); setTimeout(() => el.classList.remove('repPick'), 1600); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    toast('🎲 ' + w.name + ' · ' + fmtDur(w.dur), 4000);
  };
}
extend('renderList', 'Entraînement : le répertoire filtrable remplace la longue liste', function (next) { safe(renderRep); });
extend('goTab', 'Entraînement ouvre le répertoire ; l\'ancien « Programme » mène à la carte de Carrière', function (next, t) {
  if (t === 'prog') t = 'car';
  next(t);
  if (t === 'car') { const p = $('t-prog'); if (p) p.classList.remove('hide'); } // plan de Claude et profil, sous la carrière
  if (t === 'lib') safe(renderRep);
});
safe(() => { if (typeof trainSub !== 'undefined' && trainSub === 'prog') trainSub = 'lib'; renderRep(); });
