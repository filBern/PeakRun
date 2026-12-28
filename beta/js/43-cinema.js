/* PeakRun · Mise en scène : écran qui s'efface en course stable, caméra qui réagit
   L'écran complet revient au départ, en pause, à un toucher, quand ta place change, avant une côte et à la fin.
   Vitesse, distance restante, place, −, +, Attaque et Pause restent toujours là. Le pilotage du tapis ne change pas. */
const CIN = { wake: 0, board: 0, hill: 0 };
const cineOn = () => settings.cine !== false;
const cineCam = () => cineOn() && (settings.camV || 0) === 0 && !finCalm();
const CAM_NM = ['Caméra : cinématique', 'Caméra : derrière toi', 'Caméra : vue large', "Caméra : par-dessus l'épaule"];
function cineApply() { const w = arena.world; if (!w) return; const v = settings.camV || 0; w.camMode = Math.max(0, v - 1); if (w.cine) w.cine.on = cineOn(); w.cineCam = cineCam(); }
const cineWake = (ms = 6000) => { CIN.wake = Math.max(CIN.wake, performance.now() + ms); cineHUD(); };
function cineHUD() {
  const A = $('arena'); if (!A || !arena.open) return; const now = performance.now(), run = arena.mode === 'race' && race.active && race.state === 'run';
  const busy = !run || race.paused || race.rvHold || race.elim || race.t < 12 || now < CIN.wake || (race.en ?? 100) < 25 || (typeof HRG !== 'undefined' && HRG.adj < 0) || race.course.D - race.d <= 400 || document.body.classList.contains('casting');
  if (run && !busy) safe(() => { const a = gradeAhead(race.course, race.d), k = race.komT && race.komT.me; if ((a && a.next && a.next.g >= 3 && a.next.in <= 120) || (k && k.s != null && k.e == null)) CIN.hill = now + 3000; });
  const calm = cineOn() && !busy; A.classList.toggle('calm', calm); A.classList.toggle('cBoard', calm && now < CIN.board); A.classList.toggle('cHill', calm && now < CIN.hill);
}
extend('openArena', 'mise en scène : caméra et écran', async function (next, ...a) {
  const r = await next(...a); CIN.wake = CIN.board = CIN.hill = 0; $('arena').classList.remove('calm', 'cBoard', 'cHill', 'cFin');
  safe(() => { cineApply(); $('aCam').onclick = () => { settings.camV = ((settings.camV || 0) + 1) % 4; saveSettings(); cineApply(); toast(CAM_NM[settings.camV], 1500); }; });
  return r;
});
extend('raceHUD', "mise en scène : l'écran s'efface en course stable", function (next, ...a) { const r = next(...a); safe(() => { cineHUD(); const w = arena.world; if (w && w.cue) w.cue(race.atk ? 'attack' : 'calm'); }); return r; });
extend('rmShow', 'mise en scène : la caméra suit les dépassements', function (next, a, b, kind, ...z) {
  const t0 = RM.lastT, r = next(a, b, kind, ...z);
  if (RM.lastT !== t0) safe(() => { if (kind === 'up' || kind === 'down' || kind === 'warn') { CIN.board = performance.now() + 7000; if (kind !== 'warn' && arena.world && arena.world.cue) arena.world.cue('pass'); } else if (kind === 'km') cineWake(); if (kind === 'fin') $('arena').classList.toggle('cFin', cineOn()); });
  return r;
});
extend('finReveal', 'mise en scène : fin du plan d\'arrivée', function (next, ...a) { $('arena').classList.remove('cFin'); return next(...a); });
safe(() => {
  $('arena').addEventListener('pointerdown', () => cineWake(), { capture: true, passive: true });
  if (settings.camV == null && settings.cam) settings.camV = settings.cam + 1; // ancien choix de caméra gardé
  const g = $('sGfx'); if (!g || $('sCine')) return;
  g.insertAdjacentHTML('afterend', `<label style="display:flex;gap:10px;align-items:center;margin-top:12px"><input type="checkbox" id="sCine" style="width:22px;height:22px;flex:none" ${cineOn() ? 'checked' : ''}><b>Mise en scène cinéma</b></label><div class="stats" style="margin:2px 0 0">La caméra réagit aux côtes, aux attaques et aux dépassements, et l'écran s'allège en course stable. Touche l'écran pour tout revoir.</div>`);
  $('sCine').onchange = e => { settings.cine = e.target.checked; saveSettings(); cineApply(); };
});
