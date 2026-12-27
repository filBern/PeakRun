// PeakRun : mode hors ligne. La page vient du réseau quand il y en a (mises à jour immédiates), sinon de la copie locale.
const V = 'peakrun-122', SHELL = ['./', './index.html', './manifest.webmanifest', './favicon-32.png', './icon-192.png', './confidentialite.html', './css/app.css', './version.js', './js/00-extend.js', './js/01-fitpro.js', './js/02-program.js', './js/03-race-engine.js', './js/04-coach.js', './js/05-core.js', './js/06-ble.js', './js/07-workout.js', './js/08-race.js', './js/09-career.js', './js/10-progress.js', './js/11-muscu.js', './js/12-strava.js', './js/13-home.js', './js/14-offline.js', './js/15-layout.js', './js/16-menu.js', './js/18-icons.js', './js/19-bike.js', './js/20-trail-catalog.js', './js/20-road-catalog.js', './js/21-claude-plan.js', './js/22-runner-xp.js', './js/23-season-map.js', './js/24-seasons.js', './js/25-training-game.js', './js/26-cast.js', './js/27-race-moments.js', './js/28-race-sound.js', './js/29-repertoire.js', './js/30-simplifier.js', './js/31-ux.js', './js/32-manette.js', './js/33-langue.js', './js/34-stats.js', './js/35-securite.js', './js/36-lancement.js', './js/37-import.js', './js/38-illustrations.js', './js/39-arrivee.js', './js/40-velos.js', './js/41-seance-3d.js', './js/42-ultra.js', './i18n/en.js', './js/00-i18n.js', './world3d.js', './world-fx.js', './world-city.js', './world-track.js', './world-coast.js', './fx/postprocessing/EffectComposer.js', './fx/postprocessing/RenderPass.js', './fx/postprocessing/ShaderPass.js', './fx/postprocessing/MaskPass.js', './fx/postprocessing/Pass.js', './fx/postprocessing/UnrealBloomPass.js', './fx/postprocessing/OutputPass.js', './fx/shaders/CopyShader.js', './fx/shaders/LuminosityHighPassShader.js', './fx/shaders/OutputShader.js', './three.module.min.js', './icon.png', './fonts/bc-700.woff2', './fonts/bc-800.woff2', './fonts/dm-400.woff2', './fonts/dm-700.woff2'];
const CN = V + ':' + self.registration.scope;
self.addEventListener('install', e => { e.waitUntil(caches.open(CN).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.endsWith(':' + self.registration.scope) && k !== CN).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return; // YouTube, Strava, etc. : jamais en cache
  const net = () => fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CN).then(c => c.put(r, cp)); } return res; });
  // réseau d'abord (3,5 s max), copie locale si pas de réseau
  e.respondWith(new Promise(ok => {
    let done = false; const fb = () => caches.match(r, { ignoreSearch: true }).then(m => { if (!done && m) { done = true; ok(m); } });
    const t = setTimeout(fb, 3500);
    net().then(res => { clearTimeout(t); if (!done) { done = true; ok(res); } }).catch(() => { clearTimeout(t); caches.match(r, { ignoreSearch: true }).then(m => { if (!done) { done = true; ok(m || Response.error()); } }); });
  }));
});
