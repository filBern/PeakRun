/* PeakRun · Vélos et bases d'entraînement Bluetooth
   Un seul bouton « Jumeler mon vélo » reconnaît le protocole tout seul :
   1) vélo ProForm / NordicTrack iFit (protocole FitPro, voir 19-bike.js) ;
   2) norme Bluetooth FTMS « vélo d'intérieur » : la plupart des bases et vélos « compatibles Zwift »
      (Van Rysel, Wahoo récents, Tacx récents, Elite, Zwift Hub, Saris, JetBlack, Magene, Schwinn IC4…) ;
   3) Tacx d'avant FTMS : messages ANT FE-C transportés en Bluetooth ;
   4) Wahoo KICKR d'avant FTMS : extension Wahoo du service de puissance ;
   5) lecture seule : capteur de puissance (pédales, manivelles) ou capteur de vitesse et cadence.
   En course, la pente du parcours est envoyée à la base (mode simulation) : elle durcit dans les montées.
   En séance, la base tient elle-même la puissance cible (mode ERG) quand elle le permet.
   Sources : spécification Bluetooth FTMS 1.0 et Cycling Power / CSC, profil ANT+ FE-C, pilotes ouverts de QZ (qdomyos-zwift) et GoldenCheetah. */
const BIKE_SVC = { ftms: 0x1826, cp: 0x1818, csc: 0x1816, fec: '6e40fec1-b5a3-f393-e0a9-e50e24dcca9e' };
const BIKE_CH = { ibd: 0x2ad2, ctl: 0x2ad9, tm: 0x2acd, resRange: 0x2ad6, cpm: 0x2a63, csc: 0x2a5b, fecRx: '6e40fec2-b5a3-f393-e0a9-e50e24dcca9e', fecTx: '6e40fec3-b5a3-f393-e0a9-e50e24dcca9e', wahoo: 'a026e005-0a7d-4ab3-97fa-f1500f9feb8b' };
const BIKE_KIND = { ftms: 'base FTMS', fec: 'Tacx FE-C', wahoo: 'Wahoo KICKR', cp: 'capteur de puissance', csc: 'capteur de vitesse et cadence' };

class TrainerBle {
  constructor(dev) { this.dev = dev; this.trainer = true; this.kind = ''; this.d = { w: 0, cad: 0, kmh: null, t: 0 }; this.can = { sim: false, erg: false, res: false }; this.range = null; this.busy = Promise.resolve(); }
  async open(onGone) { this.dev.addEventListener('gattserverdisconnected', onGone); await this.bind(await this.dev.gatt.connect()); }
  async reopen() { await this.bind(this.dev.gatt.connected ? this.dev.gatt : await this.dev.gatt.connect()); }
  close() { try { this.dev.gatt.disconnect(); } catch (e) {} }
  async svc(srv, id) { try { return await srv.getPrimaryService(id); } catch (e) { return null; } }
  async ch(s, id) { try { return s && await s.getCharacteristic(id); } catch (e) { return null; } }
  async listen(c, fn) { c.addEventListener('characteristicvaluechanged', e => { try { fn(e.target.value); } catch (x) { log('vélo : donnée illisible (' + x.message + ')'); } }); await c.startNotifications(); }
  // reconnaît le protocole, du plus complet au plus simple
  async bind(srv) {
    const ftms = await this.svc(srv, BIKE_SVC.ftms), ibd = await this.ch(ftms, BIKE_CH.ibd);
    if (ibd) return this.bindFtms(ftms, ibd);
    if (ftms && await this.ch(ftms, BIKE_CH.tm)) throw new Error("C'est un tapis roulant : utilise le bouton « Jumeler mon tapis roulant ».");
    const fec = await this.svc(srv, BIKE_SVC.fec); if (fec) return this.bindFec(fec);
    const cp = await this.svc(srv, BIKE_SVC.cp), cpm = await this.ch(cp, BIKE_CH.cpm);
    if (cpm) { const wh = await this.ch(cp, BIKE_CH.wahoo); this.kind = wh ? 'wahoo' : 'cp'; await this.listen(cpm, v => this.parseCp(v)); if (wh) await this.bindWahoo(wh); return; }
    const csc = await this.svc(srv, BIKE_SVC.csc), cm = await this.ch(csc, BIKE_CH.csc);
    if (cm) { this.kind = 'csc'; await this.listen(cm, v => this.parseCsc(v)); return; }
    throw new Error("Cet appareil n'envoie ni puissance ni cadence (aucun protocole vélo reconnu).");
  }
  /* --- FTMS : données « vélo d'intérieur » et point de contrôle --- */
  async bindFtms(s, ibd) {
    this.kind = 'ftms'; await this.listen(ibd, v => this.parseIbd(v));
    const rr = await this.ch(s, BIKE_CH.resRange); if (rr) { try { const v = await rr.readValue(); this.range = [v.getInt16(0, true), v.getInt16(2, true)]; } catch (e) {} }
    this.cp = await this.ch(s, BIKE_CH.ctl); if (!this.cp) { log('vélo FTMS sans point de contrôle : lecture seule'); return; }
    await this.listen(this.cp, v => { if (v.getUint8(0) === 0x80) { const op = v.getUint8(1), ok = v.getUint8(2) === 1; if (!ok) { log('vélo : commande 0x' + op.toString(16) + ' refusée'); if (op === 0x11) this.can.sim = false; if (op === 0x05) this.can.erg = false; if (op === 0x04) this.can.res = false; } } });
    await this.w([0x00], 'prise de contrôle'); await this.w([0x07], 'départ');
    Object.assign(this.can, { sim: true, erg: true, res: true });
  }
  parseIbd(dv) {
    const f = dv.getUint16(0, true); let o = 2;
    if (!(f & 1)) { this.d.kmh = dv.getUint16(o, true) / 100; o += 2; }
    if (f & 2) o += 2;
    if (f & 4) { this.d.cad = dv.getUint16(o, true) / 2; o += 2; }
    if (f & 8) o += 2; if (f & 16) o += 3;
    if (f & 32) { this.d.res = dv.getInt16(o, true); o += 2; }
    if (f & 64) { this.d.w = Math.max(0, dv.getInt16(o, true)); o += 2; this.d.hasW = true; }
    this.d.t = performance.now();
  }
  /* --- Tacx FE-C : messages ANT (A4 · longueur · 4E · canal · page + 7 octets · somme) --- */
  async bindFec(s) {
    this.kind = 'fec'; const rx = await this.ch(s, BIKE_CH.fecRx); this.fw = await this.ch(s, BIKE_CH.fecTx);
    if (!rx || !this.fw) throw new Error('Tacx : caractéristiques FE-C absentes.');
    await this.listen(rx, v => this.parseFec(v)); Object.assign(this.can, { sim: true, erg: true, res: true });
  }
  parseFec(dv) {
    if (dv.byteLength < 13 || dv.getUint8(0) !== 0xa4) return; const b = k => dv.getUint8(4 + k), page = b(0);
    if (page === 0x19) { this.d.cad = b(2); this.d.w = b(5) | ((b(6) & 0x0f) << 8); this.d.hasW = true; this.d.t = performance.now(); }
    else if (page === 0x10) { this.d.kmh = (b(4) | (b(5) << 8)) / 1000 * 3.6; }
  }
  fecMsg(data) { const m = [0xa4, 0x09, 0x4f, 0x05, ...data]; m.push(m.reduce((a, x) => a ^ x, 0)); return m; }
  /* --- Wahoo KICKR (ancien) : déverrouillage, puis simulation, ERG --- */
  async bindWahoo(c) {
    this.wc = c; await this.listen(c, () => {});
    await this.w([0x20, 0xee, 0xfc], 'déverrouillage Wahoo');
    const kg = Math.round(((typeof BK !== 'undefined' ? BK.kg() : 75) + 9) * 100);
    await this.w([0x43, kg & 255, kg >> 8, 40, 0, 0xfe, 0x01], 'mode simulation Wahoo'); // poids, roulement 0,004, vent 0,51
    Object.assign(this.can, { sim: true, erg: true });
  }
  /* --- Lecture seule : puissance (et cadence par la manivelle) ou vitesse et cadence --- */
  crank(revs, time) { const p = this.lastCrank; this.lastCrank = [revs, time, performance.now()]; if (!p) return; const dr = (revs - p[0] + 65536) % 65536, dt = ((time - p[1] + 65536) % 65536) / 1024; if (dt > 0 && dr < 20) this.d.cad = Math.round(dr / dt * 60); else if (performance.now() - p[2] > 3000) this.d.cad = 0; }
  parseCp(dv) {
    const f = dv.getUint16(0, true); this.d.w = Math.max(0, dv.getInt16(2, true)); this.d.hasW = true; let o = 4;
    if (f & 1) o += 1; if (f & 4) o += 2; if (f & 16) o += 6;
    if (f & 32) this.crank(dv.getUint16(o, true), dv.getUint16(o + 2, true));
    this.d.t = performance.now();
  }
  parseCsc(dv) {
    const f = dv.getUint8(0); let o = 1;
    if (f & 1) { const revs = dv.getUint32(o, true), time = dv.getUint16(o + 4, true), p = this.lastWheel; this.lastWheel = [revs, time]; o += 6;
      if (p) { const dr = revs - p[0], dt = ((time - p[1] + 65536) % 65536) / 1024; if (dt > 0 && dr >= 0 && dr < 50) this.d.kmh = dr * 2.105 / dt * 3.6; } }
    if (f & 2) this.crank(dv.getUint16(o, true), dv.getUint16(o + 2, true));
    this.d.t = performance.now();
  }
  /* --- Commandes (une à la fois, jamais deux écritures Bluetooth en même temps) --- */
  w(bytes, label) {
    const c = this.kind === 'fec' ? this.fw : this.kind === 'wahoo' ? this.wc : this.cp; if (!c) return Promise.resolve();
    const run = async () => { const b = new Uint8Array(bytes); log('vélo >> ' + label); if (c.writeValueWithResponse) await c.writeValueWithResponse(b); else await c.writeValue(b); };
    return (this.busy = this.busy.then(run, run).catch(e => log('vélo : ' + label + ' refusé (' + (e && e.message || e) + ')')));
  }
  setGrade(g) { // pente en %
    if (!this.can.sim) return; g = Math.max(-15, Math.min(20, g));
    if (this.kind === 'ftms') { const x = Math.round(g * 100) & 0xffff; return this.w([0x11, 0, 0, x & 255, x >> 8, 40, 51], 'pente ' + fmt1(g) + ' %'); }
    if (this.kind === 'fec') { const x = Math.round((g + 200) * 100); return this.w(this.fecMsg([0x33, 0xff, 0xff, 0xff, 0xff, x & 255, x >> 8, 0x50]), 'pente ' + fmt1(g) + ' %'); }
    if (this.kind === 'wahoo') { const x = Math.max(0, Math.min(65535, Math.round((g / 100 + 1) * 32768))); return this.w([0x46, x & 255, x >> 8], 'pente ' + fmt1(g) + ' %'); }
  }
  setPower(W) {
    if (!this.can.erg) return; W = Math.max(0, Math.min(2000, Math.round(W)));
    if (this.kind === 'ftms') return this.w([0x05, W & 255, W >> 8], 'puissance ' + W + ' W');
    if (this.kind === 'fec') { const x = W * 4; return this.w(this.fecMsg([0x31, 0xff, 0xff, 0xff, 0xff, 0xff, x & 255, x >> 8]), 'puissance ' + W + ' W'); }
    if (this.kind === 'wahoo') return this.w([0x42, W & 255, W >> 8], 'puissance ' + W + ' W');
  }
  setRes(pct) {
    if (!this.can.res) return; pct = Math.max(0, Math.min(100, pct));
    if (this.kind === 'ftms') { const [lo, hi] = this.range || [0, 100]; return this.w([0x04, Math.max(0, Math.min(255, Math.round(lo + (hi - lo) * pct / 100)))], 'résistance ' + Math.round(pct) + ' %'); }
    if (this.kind === 'fec') return this.w(this.fecMsg([0x30, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, Math.round(pct * 2)]), 'résistance ' + Math.round(pct) + ' %');
  }
}

// lecture : appelée par pollBike à chaque tour de boucle
function trainerPoll() {
  const t = ctl.t, d = t.d, stale = performance.now() - d.t > 4000;
  ctl.cad = stale ? 0 : Math.round(d.cad || 0);
  if (d.hasW) ctl.watts = stale ? 0 : Math.round(d.w);
  else if (d.kmh != null) { const v = d.kmh / 3.6, m = BK.kg() + 9; ctl.watts = stale ? 0 : Math.round(v * (m * 9.81 * 0.005 + 0.5 * 1.2 * 0.32 * v * v)); } // capteur de vitesse seul : puissance estimée sur le plat
  if (stale && d.kmh != null) d.kmh = 0;
  if (!ctl.cad && ctl.watts > 30) ctl.cad = 80; // capteur de puissance sans cadence : on suppose que tu pédales
  if (BK.resSet != null) BK.res = BK.resSet;
}
// commandes automatiques : course = pente du parcours ; séance = puissance cible ; sinon roue libre légère
const TR = { g: null, gT: 0, w: null, wT: 0, free: false };
function trainerAuto() {
  const t = ctl.t, now = performance.now();
  if (race.active && race.state === 'run' && race.course) {
    TR.free = false; const ahead = Race.gradeAt(race.course, Math.min(race.d + 10, race.course.D - 1)), diff = Math.max(0.25, Math.min(1.5, BK.base / 30));
    const g = ahead > 0 ? ahead * diff : ahead * 0.5; // +/- règle la dureté des montées ; les descentes restent douces
    if (t.can.sim) { if ((TR.g == null || Math.abs(g - TR.g) >= 0.3) && now - TR.gT > 1500) { TR.g = g; TR.gT = now; t.setGrade(g); } }
    else if (t.can.res && now - BK.resT > 3000) { const want = Math.max(3, Math.min(95, BK.base + 4 * ahead)); if (BK.resSet == null || Math.abs(want - BK.resSet) >= 3) { BK.resT = now; BK.resSet = want; t.setRes(want); } }
    return;
  }
  if (run.w && !race.active && BK.ergW) {
    TR.free = false;
    if (t.can.erg) { if ((TR.w == null || Math.abs(BK.ergW - TR.w) >= 5 || now - TR.wT > 15000) && now - TR.wT > 1000) { TR.w = BK.ergW; TR.wT = now; t.setPower(BK.ergW); } }
    else if (t.can.sim) { const s = curSeg(); if (s && s.i != null && (TR.g == null || Math.abs(s.i - TR.g) >= 0.5)) { TR.g = s.i; t.setGrade(s.i); } }
    return;
  }
  if (!TR.free && (t.can.sim || t.can.res)) { TR.free = true; TR.g = TR.w = null; if (t.can.sim) t.setGrade(0); else t.setRes(15); } // rien ne roule : pédalage léger
}

// un seul bouton : on choisit l'appareil, puis on reconnaît son protocole
async function connectBikeAny() {
  if (!navigator.bluetooth) { toast("Ce navigateur ne gère pas le Bluetooth. Sur iPhone/iPad, ouvre cette page dans l'app Bluefy.", 8000); return; }
  let dev;
  try { dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: [SVC, BIKE_SVC.ftms, BIKE_SVC.cp, BIKE_SVC.csc, BIKE_SVC.fec, 0x180a] }); }
  catch (e) { toast(e && e.name === 'NotFoundError' ? 'Aucun appareil choisi.' : 'Bluetooth : ' + (e && e.message || e), 6000); return; }
  setStatus('Connexion…', 'busy');
  let ifit = false;
  try { const srv = await dev.gatt.connect(); ifit = !!(await srv.getPrimaryService(SVC).catch(() => null)); } catch (e) { log('vélo : ' + (e && e.message || e)); }
  if (ifit) return connectBike(false, dev);
  return connectTrainer(dev);
}
async function connectTrainer(dev) {
  ctl.t = null;
  Object.assign(ctl, { asm: new FitPro.Assembler(), pending: null, ready: false, failed: false, armed: true, owned: true, mode: 3, bike: true, watts: 0, cad: 0, speed: 0, actual: 0, target: 0, incline: 0 });
  ctl.lim = { minS: 0, maxS: 99, minI: -10, maxI: 20 };
  Object.assign(BK, { res: 30, resSet: null, base: 30, incSet: 0, ergW: 0, wSum: 0, wN: 0, hasInc: false }); Object.assign(TR, { g: null, w: null, free: false });
  try {
    ctl.t = new TrainerBle(dev); await ctl.t.open(() => fail('Bluetooth déconnecté'));
    log('Appareil : ' + (dev.name || '(sans nom)') + ' · ' + BIKE_KIND[ctl.t.kind]);
    await pollBike(); ctl.ready = true;
    setStatus('Vélo jumelé', 'ok'); safe(() => gstore.set('tmLast', 'bike'));
    onConnected(false);
    const k = ctl.t.kind, ro = !(ctl.t.can.sim || ctl.t.can.erg || ctl.t.can.res);
    toast(ro ? 'Vélo jumelé (' + BIKE_KIND[k] + ') : la puissance est lue, la résistance se règle à la main.' : 'Vélo jumelé (' + BIKE_KIND[k] + ') : en course, la base suit la pente du parcours.', 7000);
    loop();
  } catch (e) {
    log('Échec de connexion du vélo : ' + (e && e.message || e));
    setStatus('Aucun appareil', 'err'); ctl.bike = false;
    toast('Connexion au vélo impossible : ' + (e && e.message || e), 8000);
    try { ctl.t && ctl.t.close(); } catch (x) {}
  }
}
$('btnBike').onclick = () => connectBikeAny();
