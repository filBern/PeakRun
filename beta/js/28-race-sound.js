/* PeakRun · Son de course (aucun fichier : tout est fabriqué à partir de bruit filtré)
   Tes pas, qui changent selon le sol (neige, gravier, asphalte) et suivent ta cadence ; ton souffle, qui s'accélère avec l'effort ;
   la foule au départ, à l'arrivée et aux ravitos ; le vent en hauteur. Réglage dans Réglages › Ambiance 3D. */
const RS = { ac: null, on: false, next: 0, breathNext: 0, nodes: null, timer: 0 };
function rsCtx() {
  if (RS.ac) { if (RS.ac.state === 'suspended') RS.ac.resume(); return RS.ac; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const C = RS.ac = new AC(), N = C.sampleRate * 2, b = C.createBuffer(1, N, C.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;
  RS.noise = b; RS.master = C.createGain(); RS.master.connect(C.destination);
  return C;
}
const rsVol = () => (settings.snd === false ? 0 : (settings.sndVol ?? 0.7));
function rsLoop(filterType, freq, q) { // bruit continu filtré (foule, vent)
  const C = RS.ac, s = C.createBufferSource(); s.buffer = RS.noise; s.loop = true;
  const f = C.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q || 0.7;
  const g = C.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(RS.master); s.start(); return { s, f, g };
}
function rsBurst(t, type, freq, q, dur, vol, attack = 0.004) { // un petit bruit bref (un pas, un souffle)
  const C = RS.ac, s = C.createBufferSource(); s.buffer = RS.noise;
  const f = C.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(RS.master); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
function rsSurface() { const c = race.course || {}; if ((c.cat === 'route' || c.track) && !(arena.world && arena.world.snowy)) return 'asphalt'; return arena.world && (arena.world.winter || arena.world.snowy) ? 'snow' : 'gravel'; }
function rsStart() {
  const C = rsCtx(); if (!C) return;
  if (!RS.nodes) RS.nodes = { crowd: rsLoop('bandpass', 900, 0.5), wind: rsLoop('lowpass', 380, 0.5), rain: rsLoop('bandpass', 3200, 0.35) };
  RS.on = true; RS.next = C.currentTime + 0.3; RS.breathNext = C.currentTime + 0.8;
  clearInterval(RS.timer); RS.timer = setInterval(rsTick, 60);
}
function rsStop() { RS.on = false; clearInterval(RS.timer); if (RS.nodes) for (const n of Object.values(RS.nodes)) n.g.gain.setTargetAtTime(0, RS.ac.currentTime, 0.3); }
function rsTick() {
  if (!RS.on || !RS.ac) return;
  if (!race.active || !arena.open) return rsStop();
  const C = RS.ac, now = C.currentTime, V = rsVol(); RS.master.gain.setTargetAtTime(V, now, 0.2);
  const run = race.state === 'run' && (race.v || 0) > 1 && !race.paused;
  if (run) { // pas : cadence de la foulée (2 pas par foulée)
    const v = race.v, cad = 2 * (v >= 6.3 ? 1.35 + v * 0.018 : 0.78 + v * 0.05), sf = rsSurface();
    while (RS.next < now + 0.12) {
      const t = Math.max(RS.next, now), j = 0.85 + Math.random() * 0.3;
      if (sf === 'snow') { rsBurst(t, 'bandpass', 1400 * j, 0.9, 0.16, 0.22); rsBurst(t + 0.02, 'highpass', 3500, 0.7, 0.08, 0.06); }
      else if (sf === 'gravel') { rsBurst(t, 'bandpass', 2600 * j, 1.2, 0.07, 0.2); rsBurst(t + 0.012, 'bandpass', 4200 * j, 1.5, 0.05, 0.08); }
      else { rsBurst(t, 'lowpass', 700 * j, 0.8, 0.06, 0.32, 0.002); rsBurst(t, 'highpass', 3000, 0.7, 0.025, 0.05, 0.001); }
      RS.next += 1 / cad;
    }
    // souffle : de plus en plus rapide et fort avec l'effort (énergie basse, pouls haut, grande vitesse)
    const hr = typeof HR !== 'undefined' && HR.bpm ? HR.bpm / Math.max(150, hrCfg().cap || 180) : 0;
    const eff = Math.min(1, Math.max(hr, (race.v || 0) / Math.max(8, settings.p.race * 1.1), race.en != null ? 1 - race.en / 100 * 0.7 : 0));
    if (RS.breathNext < now + 0.1) { const per = 2.6 - 1.5 * eff, t = Math.max(RS.breathNext, now);
      rsBurst(t, 'bandpass', 900, 0.6, per * 0.38, 0.03 + 0.07 * eff, 0.12); rsBurst(t + per * 0.45, 'bandpass', 650, 0.5, per * 0.42, 0.04 + 0.09 * eff, 0.08);
      RS.breathNext = t + per; }
  } else RS.next = now + 0.2;
  // foule : forte près des arches (départ, arrivée, ravitos), plus douce à chaque passage d'un tour
  const c = race.course, d = race.d || 0, pts = [0, c.D, ...(c.ravitos || [])]; let near = 1e9;
  if (c.loop && c.lapLen) { const e = d + (c.lapOff || 0); near = Math.min(e % c.lapLen, c.lapLen - (e % c.lapLen)); } else for (const p of pts) near = Math.min(near, Math.abs(d - p));
  const cg = Math.max(0, 1 - near / 70) * (race.state === 'done' ? 1.3 : 1) * 0.16;
  RS.nodes.crowd.g.gain.setTargetAtTime(cg, now, 0.5);
  if (cg > 0.05 && Math.random() < 0.04) { rsBurst(now, 'bandpass', 1800 + Math.random() * 900, 3, 0.5, cg * 0.9, 0.05); } // un « allez ! » dans la foule
  { const w = arena.world, wx = w && (w.wxR || w.wx); RS.nodes.rain.g.gain.setTargetAtTime(wx && wx.sky === 'rain' ? (0.055 + 0.012 * Math.sin(now * 0.7)) * (1 - (w.wxl && w.wxl.clear || 0)) : 0, now, 0.8); } // pluie
  // vent : plus fort en hauteur et avec la vitesse
  let alt = 0; safe(() => { alt = Race.elevAt(c, Math.min(d, c.D - 1)); });
  const wg = (0.012 + Math.min(0.06, Math.max(0, alt) / 900 * 0.06) + (race.v || 0) / 18 * 0.025) * (0.75 + 0.25 * Math.sin(now * 0.4));
  RS.nodes.wind.g.gain.setTargetAtTime(wg, now, 0.8); RS.nodes.wind.f.frequency.setTargetAtTime(300 + 200 * Math.sin(now * 0.23), now, 1);
}
extend('startRace', 'son de course : démarrage (le toucher sur le bouton permet le son sur iPad)', function (next) { safe(() => { if (rsVol() > 0) rsStart(); }); return next(); });
// réglage du son, avec l'ambiance 3D
(function () {
  const amb = $('sAmb'); const card = amb && amb.closest('.card'); if (!card || $('sSnd')) return;
  card.insertAdjacentHTML('beforeend', `<div style="margin-top:10px"><b>🔊 Son de course</b><div class="stats" style="margin:2px 0 6px">Tes pas selon le sol, ton souffle, la foule et le vent. Tes autres sons (musique, coach) continuent par-dessus.</div>
    <label style="display:flex;gap:10px;align-items:center;color:inherit"><input type="checkbox" id="sSnd" style="width:auto" ${settings.snd !== false ? 'checked' : ''}> Activé</label>
    <input type="range" id="sSndVol" min="0" max="1" step="0.05" value="${settings.sndVol ?? 0.7}" style="width:100%;margin-top:6px"></div>`);
  $('sSnd').onchange = e => { settings.snd = e.target.checked; saveSettings(); if (!settings.snd) rsStop(); };
  $('sSndVol').oninput = e => { settings.sndVol = +e.target.value; saveSettings(); };
})();
