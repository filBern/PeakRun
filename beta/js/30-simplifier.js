/* PeakRun · Simplification
   Moins de distractions : une seule progression (division + stats de coureur), trois façons de courir
   (Carrière, Course libre, Lièvre), moins de sous-onglets, de bannières et de réglages visibles d'emblée. */

// 1. Pas d'argent ni d'XP à l'écran : on retire les montants des messages
const noMoney = s => typeof s !== 'string' ? s : s
  .replace(/\s*\+?[\d\s\u202f\u00a0]+ \$ et /g, ' ')
  .replace(/\s*(·|,)?\s*(prime|prix|Prime)?\s*:?\s*\+?[\d\s\u202f\u00a0]+ \$( de prix| en poche| empochés)?/g, '')
  .replace(/\s*(·|,)?\s*\+\d+ XP/g, '')
  .replace(/\s+([.,!])/g, '$1').replace(/^\s*·\s*/, '').trim();
extend('gamePop', 'sans montants ni XP', function (next, ic, title, txt, ms) {
  if (/payé|bourse/i.test(title || '')) return; // la bourse d'entraînement n'existe plus à l'écran
  const t = noMoney(txt);
  return next(ic, noMoney(title), t, ms);
});
extend('toast', 'sans montants ni XP', function (next, m, ...r) { return next(noMoney(m), ...r); });
extend('crNews', 'le journal sans la bourse', function (next, C, txt) { if (/^Bourse d'entraînement/.test(txt)) return; return next(C, noMoney(txt)); });

// 2. et 4. Onglet Courses : Carrière, Course libre et Lièvre seulement
extend('renderRaces', 'Courses : trois façons de courir', function (next) {
  const r = next();
  safe(() => {
    const box = $('t-race'); if (!box) return;
    const drop = h => { let n = h.nextElementSibling; while (n && n.tagName !== 'H2') { const x = n; n = n.nextElementSibling; x.remove(); } h.remove(); };
    [...box.querySelectorAll('h2')].forEach(h => { if (/^(Saison \d|Ta progression|Course de la semaine|Défi de la semaine)/.test(h.textContent.trim())) drop(h); });
    const amb = $('rAmb'); if (amb) { const c = amb.closest('.card'); if (c) c.remove(); } // l'ambiance se choisit dans Réglages
    box.querySelectorAll(':scope > p.hint').forEach(p => p.remove());
    const nav = box.querySelector('.secnav'); if (nav) nav.querySelectorAll('.chip').forEach(b => { if (!/Carrière|Course libre|Lièvre/.test(b.textContent)) b.remove(); });
    const hc = [...box.querySelectorAll(':scope > h2')].find(h => h.textContent.trim() === 'Carrière'); // la carrière d'abord
    if (hc && nav) { const c = hc.nextElementSibling; nav.after(hc); if (c) hc.after(c); const b = [...nav.children].find(x => x.textContent === 'Carrière'); if (b) nav.prepend(b); }
  });
  return r;
});

// 3. Détails de carrière : Carte, Classement, Palmarès
if (typeof crTab !== 'undefined' && !['tab', 'hall'].includes(crTab)) crTab = 'tab';
extend('careerHTML', 'deux sous-onglets (la carte est déjà en haut de Carrière)', function (next, ...a) {
  if (!['tab', 'hall'].includes(crTab)) crTab = 'tab';
  const h = next(...a);
  return h.replace(/<button class="chip [^"]*" data-crt="(map|evs|cal|riv|news|goals|shop)">[^<]*<\/button>/g, '');
});
extend('crChalHTML', 'plus de défi payé des rivaux', function () { return ''; });
extend('crSpHTML', 'plus de commanditaires payants', function () { return ''; });
const noMoneyHTML = h => typeof h !== 'string' ? h : h
  .replace(/\+?[\d\u202f\u00a0 ]+ \$ à \+?[\d\u202f\u00a0 ]+ \$ selon tes étoiles, et /g, '')
  .replace(/\s*\+[\d\u202f\u00a0]+(?: \d{3})* \$ et /g, ' ')
  .replace(/\s*(·|,)?\s*\+?[\d\u202f\u00a0]+(?: \d{3})* \$/g, '')
  .replace(/Argent doublé et un atout/g, 'Un atout').replace(/ et argent ×1,5/g, '');
extend('crMapHTML', 'carte sans montants', function (next, ...a) { return noMoneyHTML(next(...a)); });
if (typeof crMapCardHTML === 'function') extend('crMapCardHTML', 'carte sans montants', function (next, ...a) { return noMoneyHTML(next(...a)); });

// 5. Bannières : plus de « Nouveautés » ; l'avertissement de sécurité jusqu'à la première séance
extend('newsBanner', 'pas de bannière Nouveautés', function () { const b = $('newsBan'); if (b) b.classList.add('hide'); });
function noticeOnce() { const n = $('notice'); if (n) n.classList.toggle('hide', (store.get('history', []) || []).length > 0); }
safe(noticeOnce); safe(newsBanner);

// 7. Réglages : l'essentiel en haut, le reste sous « Réglages avancés »
function setAdvanced() {
  const sec = $('t-set'); if (!sec) return;
  let adv = $('setAdv');
  if (!adv) { adv = document.createElement('details'); adv.id = 'setAdv'; adv.className = 'blk wide card'; adv.innerHTML = '<summary><b>Réglages avancés</b> <span class="stats">circuits, ambiance et qualité 3D, son, annonces, pilote automatique, Strava, hors ligne</span></summary><div class="advBody"></div>'; }
  const body = adv.querySelector('.advBody');
  const pick = [$('sLoop') && $('sLoop').closest('.card'), $('sAmb') && $('sAmb').closest('.card'), $('offlineSt') && $('offlineSt').closest('.card'), $('voiceCard'), $('apCard'), $('stravaCard')].filter(Boolean);
  for (const c of pick) { if (c.parentNode === body) continue; const blk = c.closest('.blk'); const h = blk && blk !== adv && blk.querySelector(':scope > h2'); if (h && blk.querySelectorAll(':scope > .card').length <= 1) { body.append(h); } body.append(c); if (blk && blk !== adv && !blk.querySelector('.card,input,button,select')) blk.remove(); }
  sec.querySelectorAll(':scope > .blk').forEach(b => { if (b !== adv && !b.textContent.trim()) b.remove(); });
  if (adv.parentNode !== sec || sec.lastElementChild !== adv) sec.append(adv);
}
extend('goTab', 'Réglages avancés repliés ; avertissement de sécurité', function (next, t) {
  const r = next(t);
  if (t === 'set') setTimeout(() => safe(setAdvanced), 0);
  safe(noticeOnce);
  return r;
});
safe(() => { renderRaces(); if (typeof renderHome === 'function' && $('t-car') && !$('t-car').classList.contains('hide')) renderHome(); if (typeof renderMus === 'function') renderMus(); });
