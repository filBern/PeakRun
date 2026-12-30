/* PeakRun · Statistiques anonymes (GoatCounter)
   Des compteurs, jamais de profil : aucune donnée de l'appareil (nom, pouls, poids, allures, séances) n'est envoyée.
   GoatCounter reconnaît une visite unique sans cookie, avec une empreinte qui change toutes les 4 heures.
   Rien n'est envoyé si le joueur décoche « Partager des statistiques anonymes », si le navigateur demande
   « Ne pas suivre », hors du site en ligne, ou pendant les tests automatiques. */
(function () {
  const SITE = 'https://filbern.goatcounter.com/count';
  const on = () => { try { return localStorage.getItem('peakrun.stats') !== '0'; } catch (e) { return false; } };
  const live = location.hostname === 'filbern.github.io' && !navigator.webdriver && navigator.doNotTrack !== '1' && window.doNotTrack !== '1';
  const beta = (/\/beta\//.test(location.pathname) ? '/beta' : '') + '/' + APP;
  const sent = new Set();
  function hit(path, title, event) {
    if (!live || !on()) return;
    const q = new URLSearchParams({ p: path, t: title || path, e: event ? 'true' : 'false', s: [screen.width, screen.height, devicePixelRatio || 1].join(','), b: '0', rnd: Math.random().toString(36).slice(2) });
    if (!event && document.referrer && !document.referrer.includes(location.host)) q.set('r', document.referrer.split('?')[0]);
    try { const i = new Image(); i.referrerPolicy = 'no-referrer'; i.src = SITE + '?' + q.toString(); } catch (e) {}
  }
  // Un événement = un compteur ; « once » l'envoie au plus une fois par ouverture de l'app
  window.stat = function (name, once) { if (once) { if (sent.has(name)) return; sent.add(name); } hit(beta + '/' + name, name, true); };
  hit(beta + '/app/' + (typeof LANG !== 'undefined' ? LANG : 'fr'), 'PeakRun' + (beta ? ' bêta' : ''), false); // la visite

  const bucket = s => s < 1200 ? 'moins-20-min' : s < 2400 ? '20-40-min' : 'plus-40-min';
  const devKind = () => { if (typeof isDemo === 'function' && isDemo()) return 'demo'; const l = ((ctl.t && (ctl.t.label || ctl.t.name)) || '').toLowerCase();
    return /vélo|bike/.test(l) ? 'velo' : /ifit|proform|nordic|i_tl/.test(l) ? 'tapis-ifit' : /audio/.test(l) ? 'cable-audio' : /foulée|stryd|pod/.test(l) ? 'capteur-foulee' : 'tapis-autre'; };
  extend('setStatus', 'statistiques : type d\'appareil jumelé', function (next, ...a) { const r = next(...a); safe(() => { if (ctl.ready) stat('appareil/' + devKind(), true); }); return r; });
  extend('endWorkout', 'statistiques : séance terminée', function (next, ok) { safe(() => { if (ok && run.w) stat('seance-terminee/' + bucket(run.total || 0)); }); return next(ok); });
  extend('finishRace', 'statistiques : course terminée', function (next, ...a) { safe(() => stat('course-terminee' + (race.o && race.o.kind === 'pacer' ? '/lievre' : ''))); return next(...a); });
  extend('aiApply', 'statistiques : plan de Claude', function (next, ...a) { const r = next(...a); safe(() => stat('plan-claude')); return r; });
  if (typeof stravaUploadRun === 'function') extend('stravaUploadRun', 'statistiques : envoi Strava', function (next, ...a) { safe(() => stat('strava-envoi')); return next(...a); });
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-cmgo],.repGo,#castGo,#repRand,#btnFree,#btnPacer,[data-mstart]'); if (!t) return;
    safe(() => stat(t.matches('[data-cmgo]') ? 'carte-case' : t.matches('.repGo') ? 'repertoire-seance' : t.id === 'repRand' ? 'repertoire-hasard' : t.id === 'castGo' ? 'projecteur' : t.matches('[data-mstart]') ? 'muscu' : t.id === 'btnFree' ? 'course-libre' : 'lievre'));
  }, true);
  window.addEventListener('keydown', e => { if ((run.w || race.active) && !/^(INPUT|SELECT|TEXTAREA)$/.test((e.target || {}).tagName || '')) safe(() => stat('manette-clavier', true)); });
  window.addEventListener('gamepadconnected', () => safe(() => stat('manette-jeu', true)));

  // Réglages › Tes données : la case pour refuser
  function box() {
    const c = document.querySelector('.privCard'); if (!c || $('sStats')) return;
    const l = document.createElement('label'); l.className = 'chk'; l.style.cssText = 'display:flex;gap:8px;align-items:flex-start;margin:8px 0';
    l.innerHTML = '<input type="checkbox" id="sStats"> <span>Partager des statistiques anonymes (nombre de joueurs, séances terminées, appareils utilisés). Aucune donnée personnelle, aucun cookie.</span>';
    c.querySelector('.row').before(l);
    $('sStats').checked = on(); $('sStats').onchange = e => { try { localStorage.setItem('peakrun.stats', e.target.checked ? '1' : '0'); } catch (x) {} toast(e.target.checked ? 'Merci ! Statistiques anonymes activées.' : 'Statistiques désactivées : plus rien n\'est envoyé.'); };
  }
  extend('goTab', 'Réglages : case des statistiques', function (next, t) { const r = next(t); if (t === 'set') safe(box); return r; });
  safe(box);
})();
