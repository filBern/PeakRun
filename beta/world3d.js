// Monde 3D de course (three.js) : sentier, relief, forêt, coureurs, caméra derrière le joueur.
import * as THREE from './three.module.min.js';
import { setupPost, windify, setupLife, lifeFrame, loopTerrain, settleOnTerrain, addCrowd, crowdFrame } from './world-fx.js';
import { cityKit, cityChunk, skyline, ROAD_TEX } from './world-city.js';
import { trackPath, buildTrack, trackFrame } from './world-track.js';
import { coastKit, coastChunk, isles } from './world-coast.js';
import { coastGround, village, texPaintCloud } from './world-provence.js';
import { setupNight, applyNight } from './world-night.js';
import { forestKit, forestNature, forestWind, eveningSky, applyMood, EVENING } from './world-forest.js';
const tx = s => { try { return typeof T === 'function' ? T(s) : s; } catch (e) { return s; } }; // textes peints dans la 3D, traduits

const STEP = 4; // m entre deux points du tracé
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; }
function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

function textSprite(text, { size = 46, color = '#fff', bg = 'rgba(15,18,20,.72)', w = 512, h = 96, scale = 1 } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.font = `600 ${size}px -apple-system, Segoe UI, Roboto, sans-serif`;
  const tw = Math.min(w - 8, g.measureText(text).width + 36);
  g.fillStyle = bg; const x = (w - tw) / 2; g.beginPath(); g.roundRect ? g.roundRect(x, 8, tw, h - 16, 26) : g.rect(x, 8, tw, h - 16); g.fill();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: true, alphaTest: 0.25, transparent: true }));
  sp.scale.set(2.4 * scale * w / 512, 2.4 * scale * h / 512, 1);
  return sp;
}

// textures dessinées une fois (sol, neige, sentier, nuages, soleil)
const TEX = {};
function canvasTex(key, w, h, draw, repeat = true) {
  if (TEX[key]) return TEX[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return (TEX[key] = t);
}
function speckle(g, w, h, base, dots, seed) { const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (const [n, cols, s0, s1, a] of dots) for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.5 + r() * 0.5); g.fillStyle = cols[Math.floor(r() * cols.length)]; const x = r() * w, y = r() * h, s = s0 + r() * (s1 - s0); g.fillRect(x, y, s, s * (1 + r() * 2)); }
  g.globalAlpha = 1; }
const texGrass = () => canvasTex('grass', 256, 256, (g, w, h) => speckle(g, w, h, '#e9e9e9', [[2600, ['#bdbdbd', '#d0d0d0', '#ffffff', '#a8a8a8'], 1, 2, 0.8], [300, ['#8f8f8f'], 1, 3, 0.6]], 11));
const texSnow = () => canvasTex('snow', 256, 256, (g, w, h) => speckle(g, w, h, '#f4f6f8', [[1400, ['#dfe6ee', '#ffffff', '#e8eef5'], 1, 3, 0.9], [120, ['#c9d4df'], 2, 4, 0.5]], 12));
// ombrage en aplats doux, comme une peinture de décor (style d'animation japonaise) : trois tons, ombres claires
let _toonG = null;
const toonGrad = () => { if (_toonG) return _toonG; const d = new Uint8Array([150, 212, 255]), t = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return (_toonG = t); };
const toon = o => new THREE.MeshToonMaterial({ gradientMap: toonGrad(), ...o });
const texDirt = () => canvasTex('dirt', 256, 256, (g, w, h) => speckle(g, w, h, '#dedede', [[1800, ['#b8b8b8', '#f2f2f2', '#9c9c9c'], 1, 3, 0.85], [160, ['#7d7d7d', '#ffffff'], 2, 5, 0.7]], 13));
const texCloud = () => canvasTex('cloud3', 256, 128, (g, w, h) => { const r = rng(15); for (let i = 0; i < 22; i++) { const rad = 14 + r() * 24, x = rad + 6 + r() * (w - 2 * rad - 12), y = Math.max(rad + 4, Math.min(h - rad - 4, 66 - (rad - 14) * 0.5 + (r() - 0.5) * 18)), gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.62, 'rgba(255,255,255,.96)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 6.29); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; const sh = g.createLinearGradient(0, 20, 0, h - 10); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.55, 'rgba(214,222,236,.25)'); sh.addColorStop(1, 'rgba(150,166,196,.75)'); g.fillStyle = sh; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }, false); // nuages bombés : clairs en haut, ombrés en dessous
const texGlow = () => canvasTex('glow', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.95)'); gr.addColorStop(0.32, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);

// foulée humaine : t de 0 à 1 sur une foulée (jambe droite : contact à 0, jambe gauche à 0,5).
// Hanche : flexion vers l'avant = rotation négative ; genou et cheville : flexion = positive. f : 0 trot, 1 course rapide.
const G_ = (t, c, w) => { const d = ((t - c + 1.5) % 1) - 0.5; return Math.exp(-(d / w) * (d / w)); };
function gaitLeg(t, run, f) {
  if (run) {
    const hipA = (0.45 + 0.2 * f), hip = -0.17 - hipA * Math.cos(2 * Math.PI * (t - 0.86)); // extension à la poussée, flexion avant le contact
    const knee = 0.5 * G_(t, 0.16, 0.09) + (1.55 + 0.45 * f) * G_(t, 0.72, 0.13) + 0.2; // amorti au contact, grand repli en phase aérienne
    const ank = 0.22 * G_(t, 0.3, 0.1) * -1 + (0.42 + 0.1 * f) * G_(t, 0.55, 0.06) - 0.12 * G_(t, 0.9, 0.08); // dorsiflexion, poussée, pied qui se pose
    return [hip, knee, ank];
  }
  const hip = -0.12 - 0.32 * Math.cos(2 * Math.PI * (t - 0.88)), knee = 0.2 * G_(t, 0.12, 0.08) + 1.05 * G_(t, 0.72, 0.12) + 0.06, ank = 0.3 * G_(t, 0.6, 0.06) - 0.1 * G_(t, 0.05, 0.08);
  return [hip, knee, ank];
}
function gait(t, run, f) {
  const R0 = gaitLeg(t, run, f), L0 = gaitLeg((t + 0.5) % 1, run, f), c = Math.cos(2 * Math.PI * (t - 0.86));
  return { legs: [R0, L0],
    arm: (run ? 0.42 + 0.25 * f : 0.28) * c, // le bras opposé suit la jambe
    elb: (run ? 0.18 : 0.1) * Math.cos(2 * Math.PI * (t - 0.86) * 2),
    twist: (run ? 0.1 : 0.06) * c, pelv: (run ? 0.09 : 0.07) * c,
    bob: run ? (0.035 + 0.03 * f) * (0.5 + 0.5 * Math.cos(4 * Math.PI * (t - 0.42))) : 0.022 * (0.5 + 0.5 * Math.cos(4 * Math.PI * (t - 0.32))),
    sway: (run ? 0.018 : 0.025) * Math.sin(2 * Math.PI * (t - 0.15)) };
}
// décor en matériaux physiques (reflets du ciel, rugosité) : chaque Lambert devient un Standard équivalent
const STD = new WeakMap();
function toStd(m) {
  if (!m || !m.isMeshLambertMaterial) return m; let s = STD.get(m); if (s) return s;
  s = new THREE.MeshStandardMaterial({ color: m.color, map: m.map, transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors, depthWrite: m.depthWrite, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, alphaTest: m.alphaTest, flatShading: m.flatShading, roughness: 0.88, metalness: 0 });
  STD.set(m, s); return s;
}
// petites vagues : carte de normales générée (pour l'eau)
function waterNormals() {
  if (TEX.waterN) return TEX.waterN;
  const N = 256, d = new Uint8Array(N * N * 4), f = (x, y) => Math.sin(x * 0.19 + Math.sin(y * 0.07) * 2) * 0.6 + Math.sin(y * 0.23 + x * 0.05) * 0.5 + Math.sin((x + y) * 0.41) * 0.25;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4, dx = f(x + 1, y) - f(x - 1, y), dy = f(x, y + 1) - f(x, y - 1), l = Math.hypot(dx, dy, 2); d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (2 / l * 0.5 + 0.5) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return (TEX.waterN = t);
}
const texTrail = () => canvasTex('trail', 512, 512, (g, w, h) => { speckle(g, w, h, '#d9d2c8', [[9000, ['#c6bbac', '#e9e2d6', '#b3a693', '#d6ccbd'], 1, 2, 0.6], [500, ['#9a8b77', '#f2ece2'], 1, 4, 0.45], [60, ['#7d6f5e'], 3, 7, 0.35]], 21);
  const r = rng(22); g.globalAlpha = 0.18; g.strokeStyle = '#7d6e5c'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); const x0 = 40 + r() * 176; g.moveTo(x0, 0); for (let y = 0; y <= h; y += 32) g.lineTo(x0 + Math.sin(y * 0.05 + i) * 10, y); g.stroke(); } g.globalAlpha = 1; });
const texAsphalt = () => canvasTex('asphalt', 256, 256, (g, w, h) => speckle(g, w, h, '#cfcfcf', [[4200, ['#a9a9a9', '#e6e6e6', '#8f8f8f', '#bdbdbd'], 1, 2, 0.9], [200, ['#777777'], 1, 3, 0.6]], 23));

const safeFx = f => { try { f(); } catch (e) { console.warn('effet 3D', e); } };
function makeRunner(color, { ghost = false, gear = null, bike = false, peint = false, voyage = false } = {}) {
  const g = new THREE.Group();
  const mat = (c, ro = 0.75) => ghost ? new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.33, depthWrite: false }) : peint ? toon({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: ro, metalness: 0 });
  voyage = voyage && !ghost; // tenue de voyage : veste bleu pâle, pantalon sombre, sac brun ; la couleur du maillot choisi reste sur le col et le sac
  const soft = c => peint ? new THREE.Color(c).lerp(new THREE.Color(0xc9a88c), 0.3) : c;
  const shirt = mat(voyage ? 0xaad2ea : soft(color), 0.62), skin = mat(0xd9ad8c, 0.55), shorts = mat(voyage ? 0x343a58 : gear && gear.shorts || 0x24282e), legM = voyage ? shorts : skin, armM = voyage ? shirt : skin, shoe = mat(gear && gear.shoes || 0xf2f2f2);
  if (gear && !ghost) { // équipement débloqué par le joueur
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    if (gear.hat === 'tuque') { add(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(gear.hatColor || 0xc0392b), 0, 1.74, 0); add(new THREE.SphereGeometry(0.06, 8, 6), mat(0xffffff), 0, 1.92, 0); }
    if (gear.hat === 'casquette') { add(new THREE.SphereGeometry(0.155, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(gear.hatColor || 0x222222), 0, 1.75, 0); add(new THREE.BoxGeometry(0.2, 0.02, 0.14), mat(gear.hatColor || 0x222222), 0, 1.76, 0.15); }
    if (gear.hat === 'couronne') { const gm = mat(gear.hatColor || 0xe8c547); add(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 14, 1, true), gm, 0, 1.79, 0); for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; add(new THREE.ConeGeometry(0.03, 0.09, 6), gm, Math.sin(an) * 0.145, 1.865, Math.cos(an) * 0.145); } }
    if (gear.hat === 'bandeau') add(new THREE.CylinderGeometry(0.155, 0.155, 0.05, 12), mat(gear.hatColor || 0xffffff), 0, 1.74, 0);
    if (gear.vest) { add(new THREE.BoxGeometry(0.44, 0.4, 0.27), mat(gear.vest), 0, 1.3, 0); add(new THREE.BoxGeometry(0.12, 0.16, 0.06), mat(0x3a7bd5), -0.1, 1.28, 0.15); add(new THREE.BoxGeometry(0.12, 0.16, 0.06), mat(0x3a7bd5), 0.1, 1.28, 0.15); }
    if (gear.lamp) { add(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 12), mat(0x111111), 0, 1.7, 0); const l = add(new THREE.BoxGeometry(0.07, 0.05, 0.04), new THREE.MeshBasicMaterial({ color: 0xb9ae7c }), 0, 1.71, 0.16); l.userData.lamp = true; }
  }
  // corps arrondi (capsules), proportions de coureur, bras pliés, cheveux : plus naturel que des boîtes
  const cap = (r, len, m, sx = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), m); o.scale.set(sx, 1, sz); return o; };
  const hairs = [0x2a1d14, 0x14110f, 0x6b4a2b, 0xb48a4f, 0x7a3b1f], hair = mat(hairs[(Math.imul(typeof color === 'number' ? color : hash(String(color)), 2654435761) >>> 0) % hairs.length], 0.9);
  const torso = new THREE.Group(); torso.position.y = 1.22; g.add(torso);
  const chest = cap(0.17, 0.3, shirt, 1.3, 0.78); chest.position.y = 0.02; torso.add(chest);
  for (const sx of [-1, 1]) { const dl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), shirt); dl.scale.set(1, 0.85, 1); dl.position.set(sx * 0.2, 0.19, 0); torso.add(dl); } // épaules arrondies
  const hips = cap(0.15, 0.08, shorts, 1.32, 0.86); hips.position.y = 0.88; g.add(hips);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 10), skin); neck.position.y = 1.55; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), skin); head.scale.set(0.92, 1.08, 1); head.position.y = 1.7; g.add(head);
  if (!ghost && !(gear && gear.hat && gear.hat !== 'bandeau')) { var hairM = new THREE.Mesh(new THREE.SphereGeometry(0.137, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair); hairM.position.set(0, 1.715, -0.012); hairM.rotation.x = -0.25; g.add(hairM); }
  const legs = [], arms = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(side * 0.1, 0.86, 0);
    const thigh = cap(voyage ? 0.09 : 0.078, 0.3, legM); thigh.position.y = -0.21; hip.add(thigh);
    const short = cap(0.088, 0.1, shorts); short.position.y = -0.08; hip.add(short);
    const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
    const shin = cap(voyage ? 0.072 : 0.06, voyage ? 0.24 : 0.3, legM); shin.position.y = -0.2; knee.add(shin);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.055, 0.07, 10), shoe); sock.position.y = -0.36; knee.add(sock);
    const ankle = new THREE.Group(); ankle.position.y = -0.39; knee.add(ankle); // cheville : le pied déroule
    const foot = cap(0.055, 0.15, shoe, 1.15, 1); foot.rotation.x = Math.PI / 2; foot.position.set(0, -0.04, 0.05); ankle.add(foot);
    g.add(hip); legs.push({ hip, knee, ankle });
    const sh = new THREE.Group(); sh.position.set(side * 0.235, 1.43, 0);
    const up = cap(voyage ? 0.062 : 0.05, 0.2, armM); up.position.y = -0.13; sh.add(up);
    const sleeve = cap(0.062, 0.06, shirt); sleeve.position.y = -0.05; sh.add(sleeve);
    const elbow = new THREE.Group(); elbow.position.y = -0.27; elbow.rotation.x = bike ? 0 : -1.35; sh.add(elbow); sh.userData.elbow = elbow; // bras plié comme un coureur
    const fore = cap(voyage ? 0.055 : 0.043, voyage ? 0.15 : 0.19, armM); fore.position.y = -0.12; elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), skin); hand.position.y = -0.25; elbow.add(hand);
    sh.rotation.z = side * 0.08; g.add(sh); arms.push(sh);
  }
  if (voyage) { // capuche rabattue, sac à dos à rabat, sangles et boucles
    const bit = (geo, c, x, y, z, rx = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, mat(c)); o.position.set(x, y, z); o.rotation.x = rx; o.scale.set(sx, sy, sz); torso.add(o); return o; };
    bit(new THREE.TorusGeometry(0.1, 0.05, 7, 14), 0x8fc6df, 0, 0.27, -0.03, Math.PI / 2 - 0.35, 1.25, 1.05, 0.9); bit(new THREE.TorusGeometry(0.082, 0.02, 6, 14), color, 0, 0.315, -0.005, Math.PI / 2 - 0.2, 1.1, 1, 1);
    if (!(gear && gear.vest)) {
      bit(new THREE.CapsuleGeometry(0.12, 0.17, 4, 12), 0x6b5038, 0, 0.0, -0.215, 0, 1.32, 1.05, 0.72); bit(new THREE.CapsuleGeometry(0.12, 0.05, 4, 12), 0x7d6044, 0, 0.115, -0.225, 0, 1.38, 0.72, 0.78); bit(new THREE.BoxGeometry(0.2, 0.11, 0.05), 0x5c4432, 0, -0.085, -0.3);
      for (const x of [-0.065, 0.065]) { bit(new THREE.BoxGeometry(0.024, 0.17, 0.012), 0x4d2c22, x, 0.01, -0.318); bit(new THREE.BoxGeometry(0.036, 0.03, 0.016), 0xe6c98c, x, -0.03, -0.325); }
      for (const x of [-0.115, 0.115]) bit(new THREE.TorusGeometry(0.135, 0.02, 5, 14), 0x5b3325, x, 0.1, 0, 0, 1, 1.15, 1).rotation.y = Math.PI / 2;
      bit(new THREE.SphereGeometry(0.017, 8, 6), color, 0.1, 0.09, -0.312); bit(new THREE.SphereGeometry(0.014, 8, 6), 0xf0dcb0, 0.125, 0.045, -0.303);
    } }
  torso.rotation.x = bike ? 0 : 0.08; // léger penché vers l'avant
  g.userData = { legs, arms, torso, hips, head, neck, phase: Math.random() * 6.28 };
  if (bike) { // cycliste : vélo sous le coureur, buste penché, mains au guidon
    const fr = mat(color), dark = mat(0x1d232b), wheels = [];
    for (const z of [-0.52, 0.52]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 6, 20), dark); wh.rotation.y = Math.PI / 2; wh.position.set(0, 0.36, z); g.add(wh); wheels.push(wh); }
    const bar = (x1, y1, z1, x2, y2, z2) => { const L = Math.hypot(x2 - x1, y2 - y1, z2 - z1), b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, L), fr); b.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); b.lookAt(x2, y2, z2); g.add(b); };
    bar(0, 0.36, -0.52, 0, 0.42, 0); bar(0, 0.42, 0, 0, 0.82, -0.08); bar(0, 0.82, -0.08, 0, 0.88, 0.42); bar(0, 0.88, 0.42, 0, 0.36, 0.52); bar(0, 0.42, 0, 0, 0.88, 0.42);
    const hb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.04), dark); hb.position.set(0, 0.98, 0.44); g.add(hb);
    torso.rotation.x = 0.95; torso.position.set(0, 1.16, 0.12); head.position.set(0, 1.42, 0.42); hips.position.set(0, 0.9, -0.06); neck.position.set(0, 1.33, 0.34); neck.rotation.x = 0.9; if (typeof hairM !== 'undefined' && hairM) { hairM.position.set(0, 1.44, 0.4); hairM.rotation.x = 0.35; }
    for (const l of legs) l.hip.position.y = 0.88;
    arms.forEach(a => { a.position.set(a.position.x * 0.8, 1.3, 0.3); a.rotation.x = -1.15; });
    g.userData.bike = { wheels };
  }
  return g;
}

export class World3D {
  constructor(container, opts = {}) {
    this.opts = opts;
    this.el = container;
    const now = opts.date || new Date(), month = now.getMonth(), hour = now.getHours();
    // météo et heure : wx = { sky: clear|cloudy|rain|fog|snow, tod: dawn|day|sunset|night } ; sans wx, l'heure réelle décide (comme avant)
    const wx = this.wx = opts.wx || null;
    this.winter = opts.winter != null ? opts.winter : (wx && wx.sky === 'snow') || (month <= 2 || month === 11);
    let tod = wx ? wx.tod : ((hour >= 17 || hour < 7) ? 'sunset' : 'day');
    // style « couchant peint » (test) : lumière dorée de fin de journée, ciel rose, ombres longues ; la nuit reste la nuit
    this.peint = opts.style === 'peint' && !(tod === 'night' && (opts.loop || opts.track)); const PE = this.peint; this.nightP = PE && tod === 'night'; this.nk = this.nightP ? 1 : 0; // nuit peinte : mêmes décors, lumière de world-night.js (circuits et stade : ancienne nuit)
    if (PE) { tod = 'sunset'; this.winter = false; if (wx) this.wx = { ...wx, sky: wx.sky === 'clear' || wx.sky === 'cloudy' ? wx.sky : 'clear' }; }
    this.dusk = tod === 'sunset' || tod === 'night' || tod === 'dawn'; this.night = tod === 'night';
    this.fxLevel = opts.fx || 'moyenne';
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: !!opts.loop }); // circuit : vue de très loin, sans scintillement du sol
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    const skyDay = this.winter ? 0xc6d8e2 : 0xa8d2d4, SKY = { dawn: 0xe8b49a, day: skyDay, sunset: 0xe58a5e, night: 0x0a1020 }; // palette façon affiche de parc national : horizon sarcelle le jour, orangé au couchant
    let sky = new THREE.Color(PE ? 0xfb9a58 : SKY[tod] || skyDay);
    const grey = new THREE.Color(this.night ? 0x10141a : 0x8d969e);
    if (wx && (wx.sky === 'cloudy' || wx.sky === 'rain' || wx.sky === 'snow')) sky.lerp(grey, wx.sky === 'cloudy' ? 0.45 : 0.6);
    if (wx && wx.sky === 'fog') sky.lerp(new THREE.Color(this.night ? 0x1a1f26 : 0xc4c9cc), 0.75);
    this.scene.background = sky;
    const far = wx && wx.sky === 'fog' ? 75 : this.night ? 120 : PE ? 230 : this.dusk ? 170 : (wx && wx.sky === 'rain') ? 170 : 240;
    this.scene.fog = new THREE.Fog(sky, wx && wx.sky === 'fog' ? 6 : 18, far);
    // brume qui change de teinte avec la distance (comme dans Firewatch) : voile coloré tout près, couleur de l'horizon au loin
    { const plain = wx && ['cloudy', 'rain', 'snow', 'fog'].includes(wx.sky), FT = { day: this.winter ? 0xaec6d4 : 0x9cc3a8, dawn: 0xe0a796, sunset: 0xd8714a, night: 0x1a2a3c }, ft = new THREE.Color(PE ? 0xd58c74 : FT[tod] || FT.day).lerp(sky, plain ? 0.7 : 0);
      this.fogTint = ft => { const v = c => c.toFixed(3), fc = !ft ? 'fogColor * vec3( 0.8, 0.9, 1.04 )' : `vec3(${v(ft.r)}, ${v(ft.g)}, ${v(ft.b)})`;
      THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
#ifdef FOG_EXP2
float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
#else
float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
#endif
vec3 fogTint = mix( ${fc}, fogColor, smoothstep( 0.15, 0.85, fogFactor ) );
gl_FragColor.rgb = mix( gl_FragColor.rgb, fogTint, pow( fogFactor, 0.75 ) );
#endif`; };
      this.fogTint(ft);
      // étalonnage final : ombres un peu froides, lumières chaudes, couleurs plus franches
      this.grade = { day: { sh: [-0.008, 0.006, 0.022], hi: [0.03, 0.014, -0.012], sat: 1.08 }, dawn: { sh: [0.0, -0.004, 0.026], hi: [0.04, 0.016, -0.01], sat: 1.1 }, sunset: { sh: [0.0, -0.006, 0.03], hi: [0.05, 0.018, -0.02], sat: 1.12 }, night: { sh: [-0.01, 0.0, 0.02], hi: [0.0, 0.0, 0.0], sat: 1.0 }, peint: { sh: [0.012, -0.012, 0.045], hi: [0.05, 0.02, -0.025], sat: 1.02 } }[PE ? 'peint' : tod] || null; }
    this.camera = new THREE.PerspectiveCamera(62, 1, opts.loop ? 0.25 : 0.1, 500);
    const dim = wx && ['cloudy', 'rain', 'snow', 'fog'].includes(wx.sky) ? 0.75 : 1;
    const HI = PE ? [0xffe0c4, 1.75] : { dawn: [0xf0c8b0, 1.2], day: [0xf2fbff, 1.55], sunset: [0xffb896, 1.7], night: [0x5a6a90, 0.55] }[tod] || [0xf2fbff, 1.55];
    const hemi = new THREE.HemisphereLight(HI[0], PE ? 0x84708c : this.winter ? 0x7d8a99 : tod === 'sunset' ? 0x7a5040 : 0x6a6a3a, HI[1] * dim * (this.winter && tod === 'day' ? 0.8 : 1)); // la nuit, on garde assez de lumière pour lire le sentier
    this.scene.add(hemi);
    const SI = PE ? [0xffc78e, 2.3] : { dawn: [0xffb98a, 1.0], day: [0xffe6bd, 1.75], sunset: [0xffa466, 1.5], night: [0x9fb0ff, 0.15] }[tod] || [0xffe6bd, 1.75];
    const sun = new THREE.DirectionalLight(SI[0], SI[1] * dim * (this.winter && tod === 'day' ? 1.2 : 1)); sun.position.set(-40, tod === 'dawn' || tod === 'sunset' ? 22 : 70, 30); // soleil bas aux heures dorées : longues ombres
    if (PE) { // couchant peint : le soleil éclaire vraiment et projette des ombres longues qui suivent le coureur
      this.scene.add(sun); this.scene.add(sun.target); sun.castShadow = true;
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const S = opts.hq === false ? 1024 : 2048, cam = sun.shadow.camera; sun.shadow.mapSize.set(S, S); cam.left = -38; cam.right = 38; cam.top = 38; cam.bottom = -38; cam.near = 5; cam.far = 320; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
    }
    // la nuit : frontale du joueur (projecteur qui suit la caméra)
    if (this.night) {
      this.lamp = new THREE.SpotLight(0xfff3d6, 14, 40, 0.55, 0.6, 1.4); // frontale douce : n'éblouit pas les coureurs devant this.lamp.target = new THREE.Object3D();
      this.scene.add(this.lamp); this.scene.add(this.lamp.target);
    }
    // précipitations : neige (flocons) ou pluie (traits) autour de la caméra, coupées si l'appareil peine
    const precip = wx ? wx.sky : (this.winter && opts.snow !== false ? 'snow' : null);
    if (precip === 'snow' || precip === 'rain') {
      const rain = precip === 'rain', N = rain ? 700 : 600, pos = new Float32Array(N * 3 * (rain ? 2 : 1));
      for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 40, y = Math.random() * 18, z = (Math.random() - 0.5) * 40;
        if (rain) { pos.set([x, y, z, x + 0.05, y + 0.55, z], i * 6); } else pos.set([x, y, z], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.snow = rain ? new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc8d6e5, transparent: true, opacity: 0.55, depthWrite: false }))
        : new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
      this.rain = rain; this.scene.add(this.snow);
    }
    // rendu plus riche : tons cinéma, ombres douces du soleil (qui suivent le coureur)
    this.hq = opts.hq !== false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = PE ? 1.0 : this.night ? 1.25 : this.winter && tod === 'day' ? 0.86 : tod === 'sunset' ? 1.2 : 1.05; // la neige ne brûle pas l'image
    this.sun = sun; this.sunDir = sun.position.clone().normalize(); this.hemiL = hemi;
    this.lp0 = { c: sun.color.clone(), i: sun.intensity, dir: this.sunDir.clone(), hi: hemi.intensity }; // pour la lumière qui tourne au fil des tours
    if (this.hq) {
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 320;
      sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; this.scene.add(sun.target);
    }
    this.buildSky(sky, tod, wx);
    // éclairage d'ambiance venu du ciel (reflets et ombres douces naturels)
    try {
      const pm = new THREE.PMREMGenerator(this.renderer), es = new THREE.Scene(); es.add(this.skyG.children[0].clone());
      const gnd = new THREE.Mesh(new THREE.CircleGeometry(420, 24), new THREE.MeshBasicMaterial({ color: this.winter ? (this.night ? 0x2a3442 : 0xd6dee6) : (this.night ? 0x18240f : 0x4a6a3a), side: THREE.DoubleSide }));
      gnd.rotation.x = -Math.PI / 2; gnd.position.y = -4; es.add(gnd);
      this.env = pm.fromScene(es, 0.04, 0.1, 1000); this.scene.environment = this.env.texture; this.scene.environmentIntensity = this.night ? 0.35 : 0.45; pm.dispose();
    } catch (e) {}
    this.runners = new Map();
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3(); this.camInit = false;
    this.resize = () => { const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); if (this.post) this.post.setSize(w, h); };
    this.ro = new ResizeObserver(this.resize); this.ro.observe(container); this.resize();
    this.focus = null; this.last = performance.now(); this.running = true;
    const loop = t => { if (!this.running) return; if (!this.fpsCap || !this.lastF || t - this.lastF >= 1000 / this.fpsCap - 2) { this.lastF = t; this.frame(); } this.raf = requestAnimationFrame(loop); }; // économie de batterie : fpsCap limite les images par seconde
    this.raf = requestAnimationFrame(loop);
  }

  /* ---------- Ciel, astres, nuages et montagnes au loin (suivent la caméra) ---------- */
  buildSky(hor, tod, wx) {
    const S = this.skyG = new THREE.Group(); this.scene.add(S);
    const sky = wx ? wx.sky : 'clear', over = ['cloudy', 'rain', 'snow'].includes(sky), fog = sky === 'fog';
    const TOP = this.peint ? 0xb56a5c : { dawn: 0x7f9fd8, day: 0x3a7fc4, sunset: 0x3b3f7c, night: 0x02050c }[tod] || 0x3a7fc4;
    const top = new THREE.Color(TOP).lerp(new THREE.Color(this.night ? 0x0a0d12 : 0x8a939b), over ? 0.65 : fog ? 0.85 : 0);
    const glowC = new THREE.Color(this.peint ? 0xffb263 : tod === 'sunset' ? 0xff9a5a : tod === 'dawn' ? 0xffc29a : 0xfff2d8);
    const mat = new THREE.ShaderMaterial({ uniforms: { top: { value: top }, bot: { value: hor.clone() }, glow: { value: glowC }, sd: { value: this.sunDir.clone() }, gk: { value: this.night || over || fog ? 0 : tod === 'day' ? 0.25 : 0.7 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bot; uniform vec3 glow; uniform vec3 sd; uniform float gk; varying vec3 vP; void main(){ float h = max(vP.y, 0.0); vec3 c = mix(bot, top, pow(h, 0.55)); float g = pow(max(dot(vP, normalize(sd)), 0.0), 8.0) * gk; c = mix(c, glow, g); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false });
    if (this.peint) mat.uniforms.gk.value = over ? 0.5 : 1;
    this.skyU = mat.uniforms; this.sky0 = { top: top.clone(), bot: hor.clone(), gk: mat.uniforms.gk.value };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(460, 32, 16), mat); dome.renderOrder = -10; dome.frustumCulled = false; S.add(dome);
    const r = rng(hash('sky' + tod + sky));
    // soleil ou lune
    if (!fog && sky !== 'rain') {
      const m = new THREE.SpriteMaterial({ map: texGlow(), color: this.night ? 0xdfe8ff : glowC, transparent: true, depthWrite: false, depthTest: true, fog: false, opacity: over ? 0.35 : 1 });
      const s = new THREE.Sprite(m); const dir = this.night ? new THREE.Vector3(0.4, 0.55, -0.7).normalize() : this.sunDir.clone();
      s.position.copy(dir.multiplyScalar(420)); s.scale.setScalar(this.night ? 38 : this.peint ? 150 : tod === 'day' ? 70 : 110); s.renderOrder = -9; S.add(s); this.sunSpr = s;
    }
    // étoiles
    if (this.night && !over && !fog) {
      const N = 900, pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { const a = r() * 6.283, y = 0.08 + r() * 0.92, rr = Math.sqrt(1 - y * y); pos.set([Math.cos(a) * rr * 440, y * 440, Math.sin(a) * rr * 440], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const st = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, fog: false })); st.renderOrder = -8; S.add(st);
    }
    // nuages
    if (!fog) {
      const n = over ? 26 : tod === 'night' ? 6 : this.peint && !over ? 0 : 12, cc = this.night ? 0x4a5466 : this.peint ? 0xfff0e2 : tod === 'sunset' ? 0xffc2a8 : tod === 'dawn' ? 0xffe0d0 : over ? 0xbfc6cc : 0xffffff;
      this.clouds = [];
      for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: texCloud(), color: cc, transparent: true, depthWrite: false, depthTest: true, fog: false, opacity: (over ? 0.95 : 0.85) * (this.night ? 0.5 : 1) });
        const s = new THREE.Sprite(m), a = r() * 6.283, d = 300 + r() * 120; s.position.set(Math.cos(a) * d, 70 + r() * (over ? 60 : 110), Math.sin(a) * d); const k = 90 + r() * 90; s.scale.set(k, k * 0.45, 1); s.renderOrder = -7; s.userData.a = a; s.userData.d = d; S.add(s); this.clouds.push(s); }
      if (this.peint && !over) for (let i = 0; i < 15; i++) { // grands nuages peints aux bords découpés, étagés tout autour
        const low = i % 3 === 2, m = new THREE.SpriteMaterial({ map: texPaintCloud(i % 4), transparent: true, depthWrite: false, depthTest: true, fog: false, opacity: low ? 0.72 : 1 }), s = new THREE.Sprite(m), a = (i + r() * 0.7) / 15 * 6.283, d = 380, k = low ? 120 + r() * 60 : 210 + r() * 150;
        s.position.set(Math.cos(a) * d, low ? 48 + r() * 24 : 105 + r() * 110, Math.sin(a) * d); s.scale.set(k * (r() < 0.5 ? -1 : 1), k * 0.5, 1); s.renderOrder = -7; s.userData.a = a; s.userData.d = d; S.add(s); this.clouds.push(s); }
    }
    // chaînes de montagnes (deux plans, plus pâles au loin)
    if (!fog) {
      const ring = (R, hmin, hmax, tint, seed, ro) => {
        const q = rng(seed), N = 160, pos = [], col = [], idx = [], ph = [q() * 6, q() * 6, q() * 6], base = new THREE.Color(this.peint ? 0x9a5f62 : this.winter ? 0x55687a : 0x46604d).lerp(hor, tint), rock = new THREE.Color(this.peint ? 0xb0716a : 0x7d828a).multiplyScalar(this.night ? 0.45 : 1).lerp(hor, tint * 0.9), snow = new THREE.Color(this.peint ? 0xd08c74 : 0xf3f6fa).multiplyScalar(this.night ? 0.32 : this.dusk ? 0.75 : 1).lerp(hor, tint * 0.6);
        for (let i = 0; i <= N; i++) { const a = i / N * 6.283, n = (Math.sin(a * 3 + ph[0]) * 0.45 + Math.sin(a * 7 + ph[1]) * 0.3 + Math.sin(a * 17 + ph[2]) * 0.15 + q() * 0.18 + 0.4), h = hmin + (hmax - hmin) * Math.max(0, n);
          const x = Math.cos(a) * R, z = Math.sin(a) * R; pos.push(x, -40, z, x, h, z);
          const c = h > hmax * (this.winter ? 0.55 : 0.78) ? snow : h > hmax * 0.5 ? rock : base; col.push(base.r, base.g, base.b, c.r, c.g, c.b);
          if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, depthTest: false, fog: false })); m.renderOrder = ro; m.frustumCulled = false; S.add(m);
      };
      const tn = this.night ? 0.5 : this.dusk ? 0.35 : over ? 0.55 : 0.2;
      ring(440, 20, 95, Math.min(0.8, tn + 0.2), hash('mt1' + tod), -6); ring(400, 8, 60, tn, hash('mt2' + tod), -5);
      // lisières de sapins en silhouette, en couches de plus en plus pâles vers l'horizon (forêt sans fin, sans arbre de plus à dessiner)
      const pines = (R, h0, h1, tint, seed, ro) => {
        const q = rng(seed), N = 520, pos = [], idx = [], c = new THREE.Color(this.winter ? 0x34483f : 0x1f3a2a).multiplyScalar(this.night ? 0.4 : 1).lerp(hor, tint);
        const base = a => h0 + (Math.sin(a * 2 + seed % 7) * 0.5 + Math.sin(a * 5 + seed % 11) * 0.3 + 0.8) * (h1 - h0) * 0.35;
        for (let i = 0; i < N; i++) { const a0 = i / N * 6.283, a1 = (i + 1) / N * 6.283, am = (a0 + a1) / 2, b0 = base(a0), b1 = base(a1), t = base(am) + (h1 - h0) * (0.35 + q() * 0.65), k = pos.length / 3;
          pos.push(Math.cos(a0) * R, -40, Math.sin(a0) * R, Math.cos(a0) * R, b0, Math.sin(a0) * R, Math.cos(am) * R, t, Math.sin(am) * R, Math.cos(a1) * R, b1, Math.sin(a1) * R, Math.cos(a1) * R, -40, Math.sin(a1) * R);
          idx.push(k, k + 1, k + 3, k, k + 3, k + 4, k + 1, k + 2, k + 3); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, depthWrite: false, depthTest: false, fog: false })); m.renderOrder = ro; m.frustumCulled = false; S.add(m);
      };
      if (this.peint) { const n1 = S.children.length; isles(S, hor, hash('isl' + tod)); this.isleRings = S.children.slice(n1); for (const m of this.isleRings) m.visible = false; }
      const n0 = S.children.length; pines(370, 6, 22, Math.min(0.85, tn + 0.45), hash('pn1' + tod), -4); pines(330, 2, 16, Math.min(0.75, tn + 0.3), hash('pn2' + tod), -3);
      this.pineRings = S.children.slice(n0); this.skyArgs = { S, hor, tn, tod }; // remplacées par un horizon urbain si la course est sur route (setCourse)
    }
  }

  /* ---------- Tracé ---------- */
  // sentier en « couchant peint » : ciel du soir rose et mauve, montagnes bleues, soleil de côté
  setEvening() {
    const E = EVENING, S = this.skyG, plain = this.wx && this.wx.sky === 'cloudy'; for (const m of S.children) if (m !== S.children[0] && m !== this.sunSpr) m.visible = false;
    const { S: g, clouds } = eveningSky(hash('soir')); S.add(g); this.clouds = clouds; const U = this.skyU, c = x => new THREE.Color(x), fog = c(E.fog);
    U.top.value.copy(c(E.top)); U.bot.value.copy(c(E.bot)); U.glow.value.copy(c(E.glow)); U.gk.value = plain ? 0.35 : 0.75; this.sky0 = { top: c(E.top), bot: c(E.bot), gk: U.gk.value };
    this.scene.background = fog.clone(); if (this.scene.fog) { this.scene.fog.color.copy(fog); this.scene.fog.near = 34; this.scene.fog.far = 270; } this.fogTint(null); // teinte tirée de la brume, qui change en chemin
    this.eveMats = []; g.traverse(o => { if (o.material) this.eveMats.push(o.material); });
    this.sun.color.set(E.sun[0]); this.sun.intensity = E.sun[1]; this.hemiL.color.set(E.hemi[0]); this.hemiL.groundColor.set(E.hemi[1]); this.hemiL.intensity = E.hemi[2]; this.lp0 = { ...this.lp0, c: this.sun.color.clone(), i: this.sun.intensity, hi: this.hemiL.intensity };
    if (this.sunSpr) this.sunSpr.material.color.set(E.glow); this.sunEl = 0.32; this.grade = E.grade; this.sunOff = 1.05; this.evening = true;
  }
  setCourse(course) {
    this.course = course; const eve = this.peint && course.cat !== 'route' && !course.track && !course.loop; this.nightOn = this.peint && !course.track && !course.loop && (this.nightP || !!course.nightFall); if (this.nightOn) this.fogTint(null);
    if (this.skyArgs) { const city = course.cat === 'route' && !course.loop, A = this.skyArgs; // horizon : sapins en forêt, immeubles en ville
      const coast = city && this.peint; // couchant peint : la route longe la mer, des îles à l'horizon
      if (city && !coast && !this.cityRings) { const n0 = A.S.children.length; skyline(A.S, A.hor, A.tn, hash('sk' + A.tod), this.night); this.cityRings = A.S.children.slice(n0); }
      for (const m of this.pineRings || []) m.visible = !city; for (const m of this.cityRings || []) m.visible = city && !coast; for (const m of this.isleRings || []) m.visible = coast; }
    if (eve && !this.evening) this.setEvening();
    if (course.track) return this.setTrack(course);
    if (course.loop) return this.setLoop(course);
    const n = Math.ceil(course.D / STEP) + 1, r = rng(hash(course.key || course.name || 'x'));
    const P = this.P = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), h: new Float32Array(n), n };
    const f1 = 0.002 + r() * 0.002, f2 = 0.006 + r() * 0.004, p1 = r() * 6.28, p2 = r() * 6.28, amp = (0.010 + r() * 0.006) * (course.cat === 'route' ? 1 : 1.7), f3 = 0.018 + r() * 0.01, p3 = r() * 6.28, k3 = course.cat === 'route' ? 0 : 0.35; // sentier plus sinueux
    let x = 0, z = 0, head = 0, sec = 0; const S = course.sections;
    for (let i = 0; i < n; i++) {
      const d = i * STEP;
      while (sec < S.length - 1 && S[sec + 1].d0 <= d) sec++;
      const s = S[sec]; const y = s.y0 + (Math.min(d, course.D) - s.d0) * s.g / 100;
      P.x[i] = x; P.y[i] = y; P.z[i] = z; P.h[i] = head;
      head += (Math.sin(d * f1 + p1) * 0.7 + Math.sin(d * f2 + p2) * 0.5 + Math.sin(d * f3 + p3) * k3) * amp * STEP * 0.25;
      x += Math.sin(head) * STEP; z += Math.cos(head) * STEP;
    }
    if (this.peint) this.aimSun();
    this.buildWorld(r);
  }
  // couchant peint : soleil bas devant le coureur, un peu à droite, pour le contre-jour et les ombres qui viennent vers la caméra
  aimSun() {
    const P = this.P, k = Math.min(P.n - 1, Math.round(800 / STEP)), az = Math.atan2(P.x[k] - P.x[0], P.z[k] - P.z[0]) - (this.sunOff || 0.35), el = this.sunEl || 0.17;
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    this.sun.position.copy(this.sunDir).multiplyScalar(100);
    if (this.lp0) this.lp0.dir.copy(this.sunDir);
    if (this.skyU) this.skyU.sd.value.copy(this.sunDir);
    if (this.sunSpr) this.sunSpr.position.copy(this.sunDir).multiplyScalar(420);
  }
  at(d) { // position et direction sur le tracé
    if (this.P.loop) { // circuit : la distance fait le tour de la boucle
      const P = this.P, rev = this.course && this.course.revAlt && Math.floor(d / this.Lp) % 2 === 1; // un tour sur deux : on fait la boucle à l'envers
      let s = (((d + (this.lOff || 0)) % this.Lp) + this.Lp) % this.Lp; if (rev) s = (this.Lp - s) % this.Lp;
      const f = s / this.lstep, i = Math.floor(f) % P.n, j = (i + 1) % P.n, t = f - Math.floor(f);
      const dh = Math.atan2(Math.sin(P.h[j] - P.h[i]), Math.cos(P.h[j] - P.h[i]));
      return { x: P.x[i] + (P.x[j] - P.x[i]) * t, y: P.y[i] + (P.y[j] - P.y[i]) * t, z: P.z[i] + (P.z[j] - P.z[i]) * t, h: P.h[i] + dh * t + (rev ? Math.PI : 0) };
    }
    const P = this.P, f = Math.min(Math.max(d, -50), (P.n - 1) * STEP);
    if (f < 0) { const h = P.h[0]; return { x: P.x[0] + Math.sin(h) * f, y: P.y[0], z: P.z[0] + Math.cos(h) * f, h }; }
    const i = Math.min(P.n - 2, Math.floor(f / STEP)), t = f / STEP - i;
    return { x: P.x[i] + (P.x[i + 1] - P.x[i]) * t, y: P.y[i] + (P.y[i + 1] - P.y[i]) * t, z: P.z[i] + (P.z[i + 1] - P.z[i]) * t, h: P.h[i] + (P.h[i + 1] - P.h[i]) * t };
  }
  buildWorld(r) {
    if (this.world) { this.scene.remove(this.world); this.world.traverse(o => { o.geometry && o.geometry.dispose(); }); }
    const W = this.world = new THREE.Group(); this.scene.add(W); this.chunks = [];
    const P = this.P, CH = 50; // points par morceau (≈ 200 m) : les morceaux hors de l'écran ou trop loin ne sont pas dessinés
    const LAT = this.course.cat === 'route' ? [-120, -60, -30, -16, -9, -4.8, 4.8, 9, 16, 30, 60, 120] : [-120, -60, -28, -12, -5, -1.7, 1.7, 5, 12, 28, 60, 120];
    const road = this.course.cat === 'route', coast = road && this.peint, trailCol = road ? 0x55585e : (this.winter ? 0xb9c3cc : this.peint ? 0xa8967a : 0x8a6b4a), HW = road ? 4.6 : 0.8, EDGE = coast ? 5.4 : road ? 9 : 2; // couchant peint : la route longe la mer, la falaise de l'autre côté // sentier : vrai single track en forêt, plus large dans la clairière
    const nz = (i, j) => { const a = Math.sin(i * 0.11 + j * 1.7) + Math.sin(i * 0.037 + j * 0.53) * 1.6; return a; };
    const win = this.winter, hq = this.hq;
    // ambiances le long du parcours : clairière de ravito au départ et à l'arrivée, puis forêt dense entrecoupée de plateaux rocheux
    const ZF = new Float32Array(P.n), ZP = new Float32Array(P.n), ZV = new Float32Array(P.n);
    { const D = this.course.D, rz = rng(hash('zones' + (this.course.key || this.course.name || 'x'))), vil = D >= 1500 ? Math.min(300, D * 0.08) : D >= 600 ? 90 : 0;
      const raw = new Uint8Array(P.n); let d = vil, forest = true; const segs = [];
      while (d < D - vil) { const len = forest ? 450 + rz() * 900 : 160 + rz() * 300; segs.push([d, d + len, forest ? 0 : 1]); d += len; forest = !forest; }
      for (let i = 0; i < P.n; i++) { const di = i * STEP; if (di < vil || di > D - vil) raw[i] = 2; else { const sg = segs.find(x => di < x[1]); raw[i] = sg ? sg[2] : 0; } }
      const RW = 12; // transitions douces sur une cinquantaine de mètres
      for (let i = 0; i < P.n; i++) { let f = 0, pl = 0, vl = 0, c = 0; for (let k = -RW; k <= RW; k++) { const j = Math.min(P.n - 1, Math.max(0, i + k)); const t = raw[j]; if (t === 0) f++; else if (t === 1) pl++; else vl++; c++; } ZF[i] = f / c; ZP[i] = pl / c; ZV[i] = vl / c; } }
    this.zones = { ZF, ZP, ZV }; this.laneK = road ? 1 : 0.5; this.roadHW = road ? HW : 0;
    const K = coast ? coastKit(toon) : road ? cityKit(toon, { night: this.night, dusk: this.dusk }) : null;
    let seaY = 0; if (coast) { let mn = 1e9; for (let i = 0; i < P.n; i++) mn = Math.min(mn, P.y[i]); seaY = mn - 16;
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), this.seaMat = new THREE.MeshBasicMaterial({ color: 0xf8ae70 })); sea.rotation.x = -Math.PI / 2; sea.position.set(P.x[P.n >> 1], seaY, P.z[P.n >> 1]); sea.userData.ground = true; W.add(sea); this.seaY = seaY; }
    // côte : village plat au départ et à l'arrivée, mer à gauche (+lat), falaise à droite (-lat), viaducs au-dessus du vide
    const CG = coast ? coastGround({ P, D: this.course.D, STEP, EDGE, seaY }) : null, coastY = (i, l) => CG.y(i, l);
    const flatK = i => road ? 0.12 + 0.4 * ZP[i] : 1 - 0.55 * ZP[i] - 0.75 * ZV[i], HWat = i => HW * (road ? 1 : 1 + 1.6 * ZV[i] + 0.25 * ZP[i]);
    // végétation : sapins à trois étages, bouleaux à écorce rayée, roches, buissons, herbes, fleurs, troncs tombés
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.6, 7); trunkGeo.translate(0, 0.8, 0);
    const tierGeo = [(() => { // sapin moelleux : trois étages arrondis d'une seule pièce
      const pr = [new THREE.Vector2(0.02, 0.85)]; for (let k = 0; k <= 48; k++) { const t = k / 48, tier = Math.min(0.999, (t * 3) % 1), rr = (1 - t * 0.92) * 1.6 * (1 - 0.5 * Math.pow(tier, 1.3)) * (0.9 + 0.1 * Math.sin(tier * Math.PI)); pr.push(new THREE.Vector2(Math.max(0.03, rr), 0.95 + t * 4.3)); }
      pr.push(new THREE.Vector2(0.02, 5.35)); return new THREE.LatheGeometry(pr, 12); })()];
    const capGeo = new THREE.ConeGeometry(0.5, 0.9, 9); capGeo.translate(0, 4.75, 0);
    const birchGeo = new THREE.CylinderGeometry(0.1, 0.14, 5.2, 8); birchGeo.translate(0, 2.6, 0);
    const crownGeo = [[0, 5.2, 0, 1.45], [0.95, 4.5, 0.35, 1.1], [-0.85, 4.6, -0.4, 1.15], [0.2, 4.2, -0.95, 1.0], [0.05, 6.1, 0.15, 0.95]].map(([x, y, z, rr]) => { const g = new THREE.SphereGeometry(rr, 14, 10); g.translate(x, y, z); return g; }); // feuillu en grosses touffes rondes
    const rockGeo = new THREE.SphereGeometry(0.6, 9, 7); rockGeo.translate(0, 0.2, 0); // rochers arrondis
    const bushGeo = new THREE.SphereGeometry(0.55, 10, 8); bushGeo.translate(0, 0.3, 0);
    const grassGeo = new THREE.ConeGeometry(0.06, 0.55, 3); grassGeo.translate(0, 0.27, 0);
    const flowerGeo = new THREE.IcosahedronGeometry(0.09, 0); flowerGeo.translate(0, 0.16, 0);
    // clairière de départ et d'arrivée : tentes de ravito, tables et cruches, drapeaux-plumes, fanions, bottes de paille, glacières, vélos
    const poleGeo = new THREE.CylinderGeometry(0.05, 0.07, 1, 6); poleGeo.translate(0, 0.5, 0);
    const tlegGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 5); tlegGeo.translate(0, 0.5, 0);
    const troofGeo = new THREE.ConeGeometry(2.15, 0.75, 4, 1); troofGeo.translate(0, 2.5, 0);
    const tableGeo = new THREE.BoxGeometry(0.75, 0.06, 2.4); tableGeo.translate(0, 0.75, 0); const tskirtGeo = new THREE.BoxGeometry(0.04, 0.55, 2.4); tskirtGeo.translate(-0.36, 0.48, 0);
    const jugGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.34, 8); jugGeo.translate(0, 0.17, 0);
    const fpoleGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 5); fpoleGeo.translate(0, 0.5, 0);
    const fflagGeo = (() => { const g = new THREE.BufferGeometry(), pos = [], pts = [[0, 1.1], [0, 3.4], [0.55, 3.25], [0.62, 2.6], [0.45, 1.6]]; for (let k = 1; k < pts.length - 1; k++) pos.push(0, pts[0][1], 0, pts[k][0], pts[k][1], 0, pts[k + 1][0], pts[k + 1][1], 0); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })(); // drapeau-plume
    const penGeo = new THREE.BufferGeometry(); penGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.38, 0], 3)); penGeo.computeVertexNormals();
    const baleGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.15, 14); baleGeo.rotateZ(Math.PI / 2); baleGeo.translate(0, 0.62, 0);
    const coolerGeo = new THREE.BoxGeometry(0.62, 0.4, 0.42); coolerGeo.translate(0, 0.2, 0); const lidGeo = new THREE.BoxGeometry(0.66, 0.07, 0.46); lidGeo.translate(0, 0.43, 0);
    const wheelA = new THREE.TorusGeometry(0.33, 0.035, 6, 18); wheelA.rotateY(Math.PI / 2); wheelA.translate(0, 0.35, 0.52); const wheelB = wheelA.clone(); wheelB.translate(0, 0, -1.04);
    const frameGeo = new THREE.BoxGeometry(0.045, 0.045, 1.0); frameGeo.translate(0, 0.62, 0); const seatGeo = new THREE.BoxGeometry(0.04, 0.42, 0.04); seatGeo.translate(0, 0.62, -0.18); const barGeo = new THREE.BoxGeometry(0.5, 0.035, 0.035); barGeo.translate(0, 0.92, 0.46);
    const col = L => L.map(c => new THREE.Color(c));
    const TENT = col(this.peint ? [0xc98a55, 0x7f9a86, 0xeadcc0, 0xb8694e, 0x7b93a2] : [0xe8762c, 0x2f8f8a, 0xf2efe6, 0xd94f3d, 0x3b6fb0]), JUG = col([0x3b8fd9, 0xf2a13a, 0xe8e8e8]), COOL = col([0xd94f3d, 0x3b6fb0, 0x2f8f8a, 0xe8b54a]), PEN = col([0xc8553d, 0xe8b54a, 0x4f8a8b, 0xe8e0cc, 0x7a9e5a]);
    const mTent = toon({ color: 0xffffff, side: THREE.DoubleSide }), mMetal = toon({ color: 0xb9bec4 }), mTable = toon({ color: 0xece8de }), mSkirt = toon({ color: 0x2f8f8a }), mPaint = toon({ color: 0xffffff });
    const mBale = toon({ color: 0xd8b25c }), mLid = toon({ color: 0xf2f2ee }), mDark = toon({ color: 0x2a2a2a }), mPole = toon({ color: 0x2c2b2a });
    // version lointaine des arbres (niveau de détail) : un seul cône ou une seule boule, peu de faces
    const firFarGeo = new THREE.ConeGeometry(1.5, 4.4, 8, 1); firFarGeo.translate(0, 2.75, 0);
    const birchFarGeo = new THREE.CylinderGeometry(0.1, 0.14, 4.4, 4); birchFarGeo.translate(0, 2.2, 0);
    const crownFarGeo = new THREE.SphereGeometry(1.6, 8, 6); crownFarGeo.translate(0, 5, 0);
    const rootGeo = new THREE.CylinderGeometry(0.2, 0.3, 4, 6); rootGeo.rotateZ(Math.PI / 2); rootGeo.translate(0, 0.05, 0); const mRoot = toon({ color: 0x4a3526 });
    const logGeo = new THREE.CylinderGeometry(0.22, 0.26, 4, 8); logGeo.rotateZ(Math.PI / 2); logGeo.translate(0, 0.22, 0);
    const mTrunk = toon({ color: 0x5a3f2a }), mCone = toon({ color: 0xffffff });
    const mCap = toon({ color: 0xf4f7fa }), mBirch = toon({ color: 0x6e5038 }), mLeaf = toon({ color: 0xffffff });
    const mRock = toon({ color: 0xffffff }), mBush = toon({ color: 0xffffff }), mGrass = toon({ color: 0xffffff }), mFlower = new THREE.MeshBasicMaterial({ color: 0xffffff }), mLog = toon({ color: 0x6b4c33 });
    const FK = this.peint && !road ? forestKit(toon) : null; // couchant peint : prairies et sapins peints (world-forest.js)
    const FIR = win ? [0x2f5a3e, 0x35624a, 0x2a5040, 0x3b6a52] : [0x35784a, 0x2e6c42, 0x428a50, 0x3a7e48, 0x48904e], LEAF = win ? [0xd9dee3, 0xc9d0d6] : [0x6faa3c, 0x86bd4c, 0x5f9a38, 0x9fcc5c, 0x78b244];
    const ROCK = [0x9a9a92, 0x8a8c86, 0xa8a496, 0x7e817c], BUSH = win ? [0xe6ecf0, 0xd8e0e6] : [0x5a9a3c, 0x6aaa44, 0x4c8634], GRASS = [0x6d9a3c, 0x7fa848, 0x5a8530, 0x93b356], FLOW = [0xffe066, 0xffffff, 0xc59cff, 0xff8fb1];
    const pick = (L, x) => new THREE.Color(L[Math.floor(x * L.length) % L.length]);
    const gMat = FK ? FK.M.ground : toon({ vertexColors: true, map: win ? texSnow() : texGrass() }), tMat = coast ? K.nature.M.pave : FK ? FK.M.trail : road ? toon({ color: 0x74777c, map: ROAD_TEX.asphalt() }) : toon({ color: trailCol, map: texDirt() });
    const vMat = FK ? FK.M.verge : toon({ color: new THREE.Color(trailCol).multiplyScalar(0.88), map: texDirt(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const cF0 = new THREE.Color(win ? 0xe9eef2 : FK ? FK.ground.m0 : 0x4e8a38), cF1 = new THREE.Color(win ? 0xd6dee5 : FK ? FK.ground.m1 : 0x437c31), cP0 = new THREE.Color(win ? 0xb9bfc4 : FK ? FK.ground.p0 : 0x8d8b7e), cP1 = new THREE.Color(win ? 0xd9dfe4 : FK ? FK.ground.p1 : 0x77786e), cV0 = new THREE.Color(win ? 0xf4f7fa : FK ? FK.ground.v0 : 0x6ea044), cV1 = new THREE.Color(win ? 0xe6ecf0 : FK ? FK.ground.v1 : 0x86a24e), cT = new THREE.Color();
    const instTo = (grp, geo, mtl, arr, cols, sway, lod, shadow) => { if (!arr.length) return; const im = new THREE.InstancedMesh(geo, mtl, arr.length); if (this.peint) { im.castShadow = !!shadow || lod === 'n'; im.receiveShadow = true; } arr.forEach((m, k) => { im.setMatrixAt(k, m); if (cols) im.setColorAt(k, cols[k]); }); im.computeBoundingSphere(); if (sway) im.userData.sway = sway; if (lod) { im.userData.lod = lod; if (lod === 'f') im.visible = false; } grp.add(im); };
    for (let a = 0; a < P.n - 1; a += CH) {
      const b = Math.min(P.n - 1, a + CH), grp = new THREE.Group();
      // sol
      const pos = [], col = [], idx = [], tpos = [], tidx = [], uv = [], tuv = [], vpos = [], vuv = [], vcol = [], vidx = [];
      for (let i = a; i <= b; i++) {
        const HW = HWat(i), h = P.h[i], nx = Math.cos(h), nzv = -Math.sin(h);
        LAT.forEach((l, j) => {
          const far = Math.abs(l);
          const y = coast && far > EDGE ? coastY(i, l, j) : P.y[i] - 0.05 + (far > EDGE ? ((nz(i, j) * 0.6 + 0.8) * Math.min(far, 60) * 0.12 * flatK(i) + (far > 30 ? Math.sin(i * 0.02 + j) * far * 0.18 * (road ? 0.25 : 1) : 0)) : 0);
          pos.push(P.x[i] + nx * l, y, P.z[i] + nzv * l); uv.push((P.x[i] + nx * l) / 6, (P.z[i] + nzv * l) / 6);
          const alt = nz(i * 3, j) > 0, c = coast ? (far <= HW + 0.7 || (CG.village(i) > 0.5 && far <= 30) ? cT.set(alt ? 0xbcae92 : 0xb3a588) : l > 0 ? cT.set(alt ? 0x8c9a48 : 0x7d8f42) : far <= 9 ? cT.set(alt ? 0xc0ae5e : 0xa8a452) : far <= 16 ? cT.set(alt ? 0x9ba04c : 0x88964a) : cT.set(alt ? 0x748a3e : 0x687f3a)) : road ? (far <= 9 ? cT.set(alt ? 0xd3cec4 : 0xcac5ba) : cT.set(alt ? 0xc9c2b4 : 0xbfb8aa).multiplyScalar(1 - ZP[i]).add((alt ? cF0 : cF1).clone().multiplyScalar(ZP[i]))) : cT.copy(alt ? cF0 : cF1).multiplyScalar(ZF[i]).add((alt ? cP0 : cP1).clone().multiplyScalar(ZP[i])).add((alt ? cV0 : cV1).clone().multiplyScalar(ZV[i])); col.push(c.r, c.g, c.b); // route : trottoirs, puis pavés ou pelouse de parc
        });
        const ew = k => HW * (1 + (road ? 0 : 0.13 * Math.sin(i * 0.37 + k * 2.1) + 0.07 * Math.sin(i * 1.31 + k)));
        for (const [k, sg] of [[0, -1], [1, 1]]) { const l = sg * ew(k); tpos.push(P.x[i] + nx * l, P.y[i] + 0.02, P.z[i] + nzv * l); tuv.push(l / (coast ? 4 : 3), i * STEP / (coast ? 4 : 3));
          if (!road) for (const [dl, al] of [[0, 1], [0.75 + 0.35 * Math.abs(Math.sin(i * 0.61 + k)), 0]]) { const L2 = l + sg * dl; vpos.push(P.x[i] + nx * L2, P.y[i] + 0.015, P.z[i] + nzv * L2); vuv.push(L2 / 3, i * STEP / 3); vcol.push(1, 1, 1, al * 0.85); } }
        if (!road && i < b) { const t = (i - a) * 4; for (const o of [0, 2]) vidx.push(t + o, t + 4 + o, t + 1 + o, t + 1 + o, t + 4 + o, t + 5 + o); }
        if (i < b) {
          const k = (i - a) * LAT.length, k2 = k + LAT.length;
          for (let j = 0; j < LAT.length - 1; j++) if (!coast || Math.abs(LAT[j] + LAT[j + 1]) !== 13.8 || !CG.hole(i)) idx.push(k + j, k2 + j, k + j + 1, k + j + 1, k2 + j, k2 + j + 1);
          const t = (i - a) * 2; tidx.push(t, t + 2, t + 1, t + 1, t + 2, t + 3);
        }
      }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
      const ground = new THREE.Mesh(gg, gMat); ground.userData.ground = true; ground.receiveShadow = this.peint; ground.material.side = THREE.DoubleSide; grp.add(ground);
      const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tpos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2)); tg.setIndex(tidx); tg.computeVertexNormals();
      const trail = new THREE.Mesh(tg, tMat); trail.userData.ground = true; trail.receiveShadow = this.peint; trail.material.side = THREE.DoubleSide; grp.add(trail);
      if (coast) { const ps = [], us = [], ix = []; for (let i = a; i <= b; i++) { const g0 = CG.village(i) > 0.5 || CG.over(i) > 0.5; for (const sg of [-1, 1]) { const k = (i - a) * 2 + (sg + 1) / 2; ps.push(tpos[k * 3], tpos[k * 3 + 1] + 0.018, tpos[k * 3 + 2]); us.push(tuv[k * 2], tuv[k * 2 + 1]); } if (i < b && !g0) { const t = (i - a) * 2; ix.push(t, t + 2, t + 1, t + 1, t + 2, t + 3); } } // herbe qui envahit les pavés, sauf au village et sur le viaduc
        if (ix.length) { const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(us, 2)); hg.setIndex(ix); hg.computeVertexNormals(); const turf = new THREE.Mesh(hg, K.nature.M.turf); turf.userData.ground = true; turf.receiveShadow = true; turf.material.side = THREE.DoubleSide; grp.add(turf); } }
      if (vpos.length) { // bord du sentier fondu dans l'herbe : la terre s'efface au lieu d'une bande nette
        const vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(vpos, 3)); vg.setAttribute('uv', new THREE.Float32BufferAttribute(vuv, 2)); vg.setAttribute('color', new THREE.Float32BufferAttribute(vcol, 4)); vg.setIndex(vidx); vg.computeVertexNormals();
        const verge = new THREE.Mesh(vg, vMat); verge.renderOrder = 1; grp.add(verge); }
      // arbres et petits décors
      const firs = [], birches = [], firC = [], leafC = [], rocks = [], rockC = [], bushes = [], bushC = [], grass = [], grassC = [], flowers = [], flowC = [], logs = [], pebbles = [], pebC = [], roots = [];
      const poles = [], pens = [], penC = [], tlegs = [], troofs = [], troofC = [], tables = [], jugs = [], jugC = [], fpoles = [], fflags = [], fflagC = [], bales = [], coolers = [], coolerC = [], bikes = [], bikeC = [];
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
      const groundY = (i, lat) => { const far = Math.abs(lat); const jj = LAT.findIndex(l => l >= lat); if (coast && far > EDGE) return coastY(i, lat) - 0.05; return P.y[i] - 0.1 + (far > EDGE ? (nz(i, Math.max(0, jj)) * 0.6 + 0.8) * Math.min(far, 60) * 0.12 * 0.85 * flatK(i) : 0); };
      const place = (arr, i, lat, jit, s2, sy, rot) => { const h = P.h[i]; v.set(P.x[i] + Math.cos(h) * lat + (r() - 0.5) * jit, groundY(i, lat), P.z[i] - Math.sin(h) * lat + (r() - 0.5) * jit); q.setFromAxisAngle(UP, rot == null ? r() * 6.28 : rot); sc.set(s2, sy, s2); m4.compose(v, q, sc); arr.push(m4.clone()); };
      const minLat = this.course.cat === 'route' ? 6 : 4.6;
      for (let i = a; i < b && !road; i += 1) { // forêt (la ville est posée plus bas par cityChunk)
        const zf = ZF[i], zp = ZP[i], zv = ZV[i], HW = HWat(i);
        // forêt dense : plus d'arbres, plus près du sentier ; plateau : quelques arbres rabougris ; clairière : lisière dense autour
        const tries = 3 + Math.round((hq ? 8 : 5) * Math.max(zf, zv * 0.6)), pT = zv > 0.5 ? 0.85 : (0.2 + 0.74 * zf) * (1 - 0.88 * zp);
        if (!FK) for (let s = 0; s < tries; s++) {
          if (r() > pT) continue;
          const side = r() < 0.5 ? -1 : 1, lat = side * (zv > 0.5 ? 15 + Math.pow(r(), 1.6) * 30 : zp > 0.5 ? minLat + 6 + r() * 40 : HW + 1.2 + Math.pow(r(), 2.3) * 36); // la forêt vient jusqu'au bord du sentier
          const near = Math.abs(lat) < HW + 4.5; let s2 = zp > 0.5 ? 0.5 + r() * 0.45 : 0.7 + r() * 0.95, birch = r() >= (near ? 0.45 : zf > 0.5 ? 0.8 : 0.7), sy = s2 * (0.85 + r() * 0.5);
          if (!birch && near) { s2 = Math.min(s2, (Math.abs(lat) - HW - 0.35) / 1.6); if (s2 < 0.5) { birch = true; s2 = 0.75 + r() * 0.4; } else sy = s2 * (1 + r() * 0.5); }
          if (birch && near) sy = Math.max(sy, 1.15 * s2 + 0.25); // feuillus près du sentier : tronc haut, la voûte passe au-dessus des coureurs
          place(birch ? birches : firs, i, lat, near ? 0.5 : 3, s2, sy);
          (birch ? leafC : firC).push(pick(birch ? LEAF : FIR, r()).multiplyScalar((0.85 + r() * 0.3) * (1 - 0.12 * zf)));
        }
        // plateau rocheux : gros blocs, dalles plates et affleurements (même en qualité basse)
        if (!FK && zp > 0.25) for (let k2 = 0; k2 < (hq ? 3 : 1); k2++) {
          if (r() > 0.75 * zp) continue;
          const side = r() < 0.5 ? -1 : 1, slab = r() < 0.3, k = slab ? 1.8 + r() * 3 : 0.5 + Math.pow(r(), 1.6) * 4.5;
          place(rocks, i, side * (HW + 0.62 * k + 0.4 + Math.pow(r(), 1.3) * 30), 2, k, slab ? 0.22 + r() * 0.2 : k * (0.35 + r() * 0.45));
          rockC.push(pick(ROCK, r()).multiplyScalar(0.8 + r() * 0.35));
        }
        // départ et arrivée : grande clairière en forêt aménagée comme un gros ravito de trail (tentes, tables, drapeaux, foule)
        if (zv > 0.85) {
          const di = i * STEP, D = this.course.D, h = P.h[i], eventZ = (di > 14 && di < 115) || (di > D - 115 && di < D - 14);
          const putM = (arr, lat, y, rot, sx, sy, sz, dz = 0) => { v.set(P.x[i] + Math.cos(h) * lat + Math.sin(h) * dz, y, P.z[i] - Math.sin(h) * lat + Math.cos(h) * dz); q.setFromAxisAngle(UP, rot); sc.set(sx, sy, sz); m4.compose(v, q, sc); arr.push(m4.clone()); };
          if (eventZ && i % 5 === 0) for (const side of [-1, 1]) { // tente de ravito : quatre pieds, toit pyramidal, table de verres et de cruches devant
            if (r() < 0.25) continue; const lat = side * (7.4 + r() * 1.2), gy = groundY(i, lat), tc = TENT[Math.floor(r() * TENT.length)];
            for (const [a2, b2] of [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]]) putM(tlegs, lat + a2, gy, 0, 1, 2.15, 1, b2);
            putM(troofs, lat, gy, h + Math.PI / 4, 1, 1, 1); troofC.push(tc);
            const tl = lat - side * 1.0; putM(tables, tl, gy, h, 1, 1, 1); for (let k = 0; k < 4; k++) { putM(jugs, tl, gy + 0.79, 0, 1, 1, 1, -0.9 + k * 0.6); jugC.push(JUG[k % JUG.length]); }
          }
          if (eventZ && i % 3 === 1) for (const side of [-1, 1]) { // de la vie dans la clairière : bottes de paille, glacières, vélos appuyés
            const u = r(); if (u < 0.35) { const lat = side * (10 + r() * 4), gy = groundY(i, lat); putM(bales, lat, gy, h + (r() - 0.5) * 0.6, 1, 1, 1); if (r() < 0.4) putM(bales, lat + side * 0.1, gy + 1.15, h + r(), 0.95, 1, 0.95, 0.3); }
            else if (u < 0.6) { const lat = side * (6.0 + r() * 0.6), gy = groundY(i, lat); putM(coolers, lat, gy, h + r() * 0.6, 1, 1, 1, (r() - 0.5) * 2); coolerC.push(COOL[Math.floor(r() * COOL.length)]); }
            else if (u < 0.8) { const lat = side * (9.6 + r() * 1.5), gy = groundY(i, lat); putM(bikes, lat, gy, h + (r() - 0.5) * 0.5, 1, 1, 1); bikeC.push(COOL[Math.floor(r() * COOL.length)]); }
          }
          if (eventZ && i % 7 === 3) for (const side of [-1, 1]) if (r() < 0.6) { const lat = side * (4.6 + r() * 0.5), gy = groundY(i, lat); putM(fpoles, lat, gy, 0, 1, 3.4, 1); putM(fflags, lat, gy, h + (side < 0 ? Math.PI : 0), 1, 1, 1); fflagC.push(TENT[Math.floor(r() * TENT.length)]); }
          if ([40, 85].some(x => Math.abs(di - x) < STEP / 2 || Math.abs(di - (D - x)) < STEP / 2)) { // guirlande de fanions d'un côté à l'autre
            for (const side of [-1, 1]) { const gy = groundY(i, side * 4.8); putM(poles, side * 4.8, gy, 0, 1.3, 4.6, 1.3); }
            for (let k = 0; k < 15; k++) { const t = k / 14, lat = -4.6 + t * 9.2; putM(pens, lat, P.y[i] + 4.35 - 0.55 * (1 - Math.pow(2 * t - 1, 2)), h, 1, 1, 1); penC.push(PEN[k % PEN.length]); }
          }
        }
        if (!hq || FK) continue;
        // bord du sentier : cailloux, racines en forêt, pierres plates sur le plateau
        if (!road) {
          if (r() < 0.55) { const side = r() < 0.5 ? -1 : 1, k = 0.12 + r() * 0.2; place(pebbles, i, side * (HW * 1.05 + r() * 0.6), 0.8, k, k * (0.45 + r() * 0.4)); pebC.push(pick(ROCK, r()).multiplyScalar(0.8 + r() * 0.3)); }
          if (r() < 0.1 * zf) { const side = r() < 0.5 ? -1 : 1; place(roots, i, side * (HW * 0.75 + r() * 0.4), 0.5, 0.26 + r() * 0.1, 0.22, P.h[i] + Math.PI / 2 + (r() - 0.5) * 0.9); }
          if (r() < 0.3 * zp) { const k = 0.35 + r() * 0.3; place(pebbles, i, (r() - 0.5) * HW * 1.3, 0.5, k, 0.12); pebC.push(pick(ROCK, r()).multiplyScalar(0.75 + r() * 0.25)); }
        }
        // roches au bord du sentier et dans le sous-bois
        if (zv < 0.5 && r() < 0.35) { const side = r() < 0.5 ? -1 : 1, lat = side * (HW + 0.8 + r() * 7), k = 0.4 + Math.pow(r(), 2) * 1.8; place(rocks, i, lat, 1.5, k, k * (0.5 + r() * 0.5)); rockC.push(pick(ROCK, r()).multiplyScalar(0.85 + r() * 0.3)); }
        if (r() < 0.25 + 0.4 * zf) { const side = r() < 0.5 ? -1 : 1, lat = side * (HW + 1.2 + r() * 12), k = 0.6 + r() * 1.1; place(bushes, i, lat, 2, k, k * (0.7 + r() * 0.4)); bushC.push(pick(BUSH, r()).multiplyScalar(0.85 + r() * 0.3)); }
        if (!win) for (let g2 = 0; g2 < 4 - 3 * zp - 2.5 * zv; g2++) { const side = r() < 0.5 ? -1 : 1, lat = side * (HW + 0.3 + r() * 6), k = 0.8 + r() * 0.9; place(grass, i, lat, 1, k, k * (0.8 + r() * 0.8)); grassC.push(pick(GRASS, r())); }
        if (!win && r() < 0.45) { const side = r() < 0.5 ? -1 : 1, lat = side * (HW + 0.4 + r() * 4); for (let f = 0; f < 3; f++) { place(flowers, i, lat, 1.4, 1, 1); flowC.push(pick(FLOW, r())); } }
        if (r() < 0.025 + 0.03 * zf) { const side = r() < 0.5 ? -1 : 1; place(logs, i, side * (HW + 3 + r() * 10), 2, 0.8 + r() * 0.5, 1); }
      }
      const inst = (geo, mtl, arr, cols, sway, lod, shadow) => instTo(grp, geo, mtl, arr, cols, sway, lod, shadow);
      if (coast) coastChunk(K, { P, a, b, r, HW, STEP, D: this.course.D, groundY, inst, grp, ground: CG, seaY, nightOn: this.nightOn });
      else if (road) cityChunk(K, { P, a, b, r, ZF, ZP, ZV, HW, STEP, D: this.course.D, groundY, inst, birches, leafC, LEAF, pick, place });
      if (FK) forestNature(FK, { P, a, b, r, STEP, ZF, ZP, ZV, groundY, inst, grp, hq, HWat });
      else { inst(trunkGeo, mTrunk, firs, null, 0.25, 'n'); tierGeo.forEach((g, t) => inst(g, mCone, firs, firC.map(c => c.clone().multiplyScalar(1 + t * 0.07)), 0.25, 'n')); if (win) inst(capGeo, mCap, firs, null, 0.25, 'n');
      inst(birchGeo, mBirch, birches, null, 0.3, 'n'); crownGeo.forEach((g, t) => inst(g, mLeaf, birches, leafC.map(c => c.clone().multiplyScalar(1 - t * 0.06)), 0.3, 'n')); }
      inst(firFarGeo, mCone, firs, firC.map(c => c.clone().multiplyScalar(1.07)), 0, 'f'); inst(birchFarGeo, mBirch, birches, null, 0, 'f'); inst(crownFarGeo, mLeaf, birches, leafC, 0, 'f');
      inst(poleGeo, mPole, poles); inst(penGeo, mTent, pens, penC, 0, 'd');
      inst(tlegGeo, mMetal, tlegs); inst(troofGeo, mTent, troofs, troofC); inst(tableGeo, mTable, tables); inst(tskirtGeo, mSkirt, tables); inst(jugGeo, mPaint, jugs, jugC, 0, 'd'); inst(fpoleGeo, mMetal, fpoles); inst(fflagGeo, mTent, fflags, fflagC, 0.6);
      inst(baleGeo, mBale, bales); inst(coolerGeo, mPaint, coolers, coolerC, 0, 'd'); inst(lidGeo, mLid, coolers, null, 0, 'd');
      inst(wheelA, mDark, bikes, null, 0, 'd'); inst(wheelB, mDark, bikes, null, 0, 'd'); inst(frameGeo, mPaint, bikes, bikeC, 0, 'd'); inst(seatGeo, mDark, bikes, null, 0, 'd'); inst(barGeo, mDark, bikes, null, 0, 'd');
      inst(rockGeo, mRock, pebbles, pebC, 0, 'd'); inst(rootGeo, mRoot, roots, null, 0, 'd');
      inst(rockGeo, mRock, rocks, rockC); inst(bushGeo, mBush, bushes, bushC, 2.5, 'd'); inst(grassGeo, mGrass, grass, grassC, 14, 'd'); inst(flowerGeo, mFlower, flowers, flowC, 12, 'd'); inst(logGeo, mLog, logs, null, 0, 'd');
      grp.userData.d0 = a * STEP; grp.userData.d1 = b * STEP;
      W.add(grp); this.chunks.push(grp);
    }
    if (coast) for (const g of village(K.nature, { P, D: this.course.D, STEP, at: d => this.at(d), ground: CG, makeInst: g => (...q) => instTo(g, ...q), nightOn: this.nightOn, seed: hash('village' + (this.course.key || this.course.name || 'x')) })) { W.add(g); this.chunks.push(g); }
    if (this.nightOn) { const n = K && K.nature; if (n) { this.faceMat = n.M.face; this.poolMat = n.M.water; } if (FK) this.sprigMat = FK.M.sprig; setupNight(this, n || {}); }
    // bornes kilométriques, départ et arrivée
    const post = new THREE.MeshLambertMaterial({ color: 0x6b4a2b });
    const km = Math.floor(this.course.D / 1000);
    for (let k = 1; k <= km; k++) {
      const p = this.at(k * 1000); if (k * 1000 > this.course.D - 50) break;
      const s = textSprite('km ' + k, { size: 52, scale: 1.2 }); const lat = 2.4;
      s.position.set(p.x + Math.cos(p.h) * lat, p.y + 2.2, p.z - Math.sin(p.h) * lat); W.add(s);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 0.12), post); pole.position.set(s.position.x, p.y + 0.9, s.position.z); W.add(pole);
    }
    this.addMarkers(W, null);
    this.finishWorld();
  }

  /* ---------- Stade d'athlétisme : piste de 400 m (world-track.js) ---------- */
  setTrack(course) {
    this.Lp = 400; this.lOff = course.lapOff || 0; this.lstep = 1; this.trackLane = true; this.laneK = 1;
    this.P = trackPath(400);
    this.box = { x0: -80, x1: 80, z0: -110, z1: 110, cx: 0, cz: 0, R: 120, ymax: 0 };
    this.camera.far = 1400; this.camera.updateProjectionMatrix();
    if (this.scene.fog) { this.scene.fog.near = Math.max(this.scene.fog.near, 140); this.scene.fog.far = Math.max(this.scene.fog.far, 700); }
    if (this.world) { this.scene.remove(this.world); this.world.traverse(o => { o.geometry && o.geometry.dispose(); }); }
    const W = this.world = new THREE.Group(); this.scene.add(W); this.chunks = []; W.userData.d0 = -1e12; W.userData.d1 = 1e12; this.spin = [];
    buildTrack(this, W, { toon, textSprite });
    this.finishWorld();
    if (this.life && this.life.prints) this.life.prints.visible = false; // pas d'empreintes dans la neige sur une piste dégagée
  }

  /* ---------- Circuit en boucle, style piste de jouet ---------- */
  setLoop(course) {
    const Lp = this.Lp = course.lapLen, r = rng(hash('loop' + (course.key || course.name || 'x') + (course.mapV || '')));
    const n = Math.max(40, Math.round(Lp / STEP)), st = this.lstep = Lp / n, CLR = 5.5, NEAR = 7;
    const S = course.sections, elev = s => { let k = 0; while (k < S.length - 1 && S[k + 1].d0 <= s) k++; const q = S[k]; return Math.max(0, q.y0 + (s - q.d0) * q.g / 100); };
    const Y = new Float32Array(n); for (let i = 0; i < n; i++) Y[i] = elev(i * st);
    // relief visuel aplati : un tour peut grimper de 60 m, ce qui ferait une piste suspendue dans le ciel ; la pente du tapis, elle, suit toujours le vrai profil
    { let ym = 0; for (let i = 0; i < n; i++) ym = Math.max(ym, Y[i]); const k = ym > 14 ? 14 / ym : 1; if (k < 1) for (let i = 0; i < n; i++) Y[i] *= k; }
    // formes de circuit : irrégulière, en 8, avec boucle intérieure, en trèfle (les trois dernières se croisent)
    const TAU = Math.PI * 2, shapes = {
      blob: q => { const a = [0.16 + q() * 0.16, 0.08 + q() * 0.12, q() * 0.08, 0.03 + q() * 0.06, q() * 0.04], p = a.map(() => q() * TAU), sx = 1.2 + q() * 0.9, sm = a.reduce((u, v) => u + v, 0), f = sm > 0.62 ? 0.62 / sm : 1;
        return t => { let rr = 1; a.forEach((v, k) => { rr += v * f * Math.sin((k + 2) * t + p[k]); }); return [Math.cos(t) * rr * sx, Math.sin(t) * rr]; }; },
      huit: q => { const a = 0.15 * q(), p = q() * TAU, c = 0.8 + q() * 0.6, sk = (q() - 0.5) * 0.6; return t => { const x = Math.sin(t) * (1 + a * Math.sin(3 * t + p)), z = Math.sin(t) * Math.cos(t) * c; return [x, z + sk * x * x]; }; },
      boucle: q => { const bb = 0.35 + q() * 0.3, e = 0.8 + q() * 0.4, a = 0.08 * q(), p = q() * TAU; return t => { const rr = bb + Math.cos(t) + a * Math.sin(3 * t + p); return [rr * Math.cos(t), rr * Math.sin(t) * e]; }; },
      trefle: q => { const a = 0.55 + q() * 0.25, m = q() < 0.5 ? -2 : -3, p = q() * TAU, e = 0.85 + q() * 0.3; return t => [Math.cos(t) + a * Math.cos(m * t + p), (Math.sin(t) + a * Math.sin(m * t + p)) * e]; }
    };
    const build = f => { // la forme, remise à la longueur d'un tour et échantillonnée tous les STEP mètres
      const M = 3000, X = [], Z = [], cum = [0];
      for (let k = 0; k <= M; k++) { const [x, z] = f(k / M * TAU); X.push(x); Z.push(z); if (k) cum.push(cum[k - 1] + Math.hypot(X[k] - X[k - 1], Z[k] - Z[k - 1])); }
      const sc = Lp / cum[M], x = new Float32Array(n), z = new Float32Array(n); let k = 0;
      for (let i = 0; i < n; i++) { const s = i * st / sc; while (k < M - 1 && cum[k + 1] < s) k++; const t = (s - cum[k]) / Math.max(1e-9, cum[k + 1] - cum[k]); x[i] = (X[k] + (X[k + 1] - X[k]) * t) * sc; z[i] = (Z[k] + (Z[k + 1] - Z[k]) * t) * sc; }
      // virage trop serré ? (rayon < 9 m) : forme refusée
      for (let i = 0; i < n; i += 2) { const a = (i - 3 + n) % n, c = (i + 3) % n, h1 = Math.atan2(x[i] - x[a], z[i] - z[a]), h2 = Math.atan2(x[c] - x[i], z[c] - z[i]), dh = Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1))); if (dh > 3 * st / 9) return null; }
      // paires de points proches mais éloignés sur la piste : ce sont les croisements
      const cell = new Map(), key = (u, v) => u * 73856093 ^ v * 19349663, pairs = [];
      for (let i = 0; i < n; i++) { const u = Math.floor(x[i] / NEAR), v = Math.floor(z[i] / NEAR); for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) { const L = cell.get(key(u + du, v + dv)); if (L) for (const j of L) { const ds = Math.min(Math.abs(i - j), n - Math.abs(i - j)) * st; if (ds > 40 && Math.hypot(x[i] - x[j], z[i] - z[j]) < NEAR) pairs.push([i, j]); } } const kk = key(u, v); if (!cell.has(kk)) cell.set(kk, []); cell.get(kk).push(i); }
      return { x, z, pairs };
    };
    // on cherche le décalage qui met une montée au-dessus de chaque croisement (au moins 5,5 m de dégagement)
    const fit = g => { let best = null; const step = Math.max(1, Math.floor(n / 300));
      for (let o = 0; o < n; o += step) { let ok = true, pen = 0; for (const [i, j] of g.pairs) { const a = Y[(i - o + n) % n], b = Y[(j - o + n) % n], d = Math.abs(a - b); if (d < CLR) { ok = false; break; } pen += Math.max(0, Math.max(a, b) - 12) + Math.min(a, b); } if (ok && (!best || pen < best.pen)) best = { o, pen }; }
      return best; };
    const order = ['huit', 'boucle', 'trefle', 'blob'].sort(() => r() - 0.5), cross = r() < 0.75;
    let pick = null;
    for (const nm of cross ? order.filter(s => s !== 'blob').concat('blob') : ['blob']) for (let tries = 0; tries < 3 && !pick; tries++) {
      const g = build(shapes[nm](r)); if (!g) continue; if (nm !== 'blob' && !g.pairs.length) continue;
      const f = fit(g); if (f) pick = { nm, g, o: f.o };
      if (pick) break;
    }
    if (!pick) { const g = build(shapes.blob(r)) || build(shapes.blob(() => 0.3)); pick = { nm: 'blob', g, o: 0 }; }
    const { x, z, pairs } = pick.g, o = pick.o; this.shape = pick.nm;
    const P = this.P = { x: new Float32Array(n), y: Y, z: new Float32Array(n), h: new Float32Array(n), n, loop: true };
    for (let i = 0; i < n; i++) { P.x[i] = x[(i + o) % n]; P.z[i] = z[(i + o) % n]; }
    // autour des croisements : pont à piliers (pas de colline), et pas de décor sur l'autre piste
    this.xNear = new Uint8Array(n); this.xUnder = new Uint8Array(n);
    for (const [a0, b0] of pairs) { const i = (a0 - o + n) % n, j = (b0 - o + n) % n, up = Y[i] > Y[j] ? i : j, lo = up === i ? j : i;
      for (let k = -10; k <= 10; k++) { this.xNear[(up + k + n) % n] = 1; this.xNear[(lo + k + n) % n] = 1; } for (let k = -3; k <= 3; k++) this.xUnder[(up + k + n) % n] = 1; }
    this.crossings = pairs.length;
    // talus de montagne : jamais sur une autre partie de la piste (sinon on fonce dans un mur), et réduit en douceur
    // sur la terre ferme (forêt, sommets), toute piste surélevée repose sur un remblai qui touche le sol : jamais de coureurs « dans le vide »
    const solid = this.solidBank = ['foret', 'sommets'].includes(this.course.mapV), y0 = solid ? 0.6 : 8, y1 = solid ? 2.2 : 18;
    { const HWt = course.cat === 'route' ? 2.2 : 1.7, ssT = y => { const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); return t * t * (3 - 2 * t); }, cap = new Float32Array(n).fill(1);
      for (let i = 0; i < n; i++) { const y = Y[i]; if (this.xNear[i]) { cap[i] = 0; continue; } if (ssT(y) <= 0) continue;
        const reach = HWt + y * 1.5 + 2 * HWt + 2;
        for (let j = 0; j < n; j++) { const dd = Math.min(Math.abs(i - j), n - Math.abs(i - j)); if (dd < 10) continue; const L = Math.hypot(P.x[i] - P.x[j], P.z[i] - P.z[j]); if (L > reach) continue;
          if (y - 0.45 - Math.max(0, L - 2 * HWt) / 1.5 > Y[j] - 0.2) cap[i] = Math.min(cap[i], Math.max(0, (L - 2 * HWt - 1.5) / (1.5 * y))); } }
      const sm = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 1; for (let k = -12; k <= 12; k++) m = Math.min(m, cap[(i + k + n) % n] + Math.abs(k) * 0.07); sm[i] = m; }
      this.sMax = sm; this.sAt = i => Math.min(ssT(P.y[i]), sm[i]); }
    for (let i = 0; i < n; i++) { const a = (i + 1) % n, b = (i - 1 + n) % n; P.h[i] = Math.atan2(P.x[a] - P.x[b], P.z[a] - P.z[b]); }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, ymax = 0;
    for (let i = 0; i < n; i++) { x0 = Math.min(x0, P.x[i]); x1 = Math.max(x1, P.x[i]); z0 = Math.min(z0, P.z[i]); z1 = Math.max(z1, P.z[i]); ymax = Math.max(ymax, P.y[i]); }
    this.box = { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, R: Math.hypot(x1 - x0, z1 - z0) / 2, ymax };
    this.camera.far = Math.max(600, this.box.R * 8); this.camera.updateProjectionMatrix();
    this.buildLoopWorld(r);
    this.finishWorld();
  }
  buildLoopWorld(r) {
    if (this.world) { this.scene.remove(this.world); this.world.traverse(o => { o.geometry && o.geometry.dispose(); }); }
    const W = this.world = new THREE.Group(); this.scene.add(W); this.chunks = []; W.userData.d0 = -1e12; W.userData.d1 = 1e12;
    const P = this.P, n = P.n, B = this.box, win = this.winter, road = this.course.cat === 'route', dark = this.dusk;
    this.spin = [];
    const VK = this.course.mapV || 'fete', TH = {
      fete: { sea: this.night ? 0x1b4660 : dark ? 0x22506a : 0x2a5674, blob: 0x5fae4e, ridge: 0x5a9a4a, bulbs: 'fair', neon: [0xff5fa8, 0x3fe0ff] },
      foret: { sea: this.night ? 0x173828 : 0x24452f, blob: 0x8c7a36, ridge: 0x7a7a3a, bulbs: 'warm', neon: null },
      cote: { sea: this.night ? 0x174a63 : dark ? 0x1f6a86 : 0x2b8aa8, blob: 0xe6d3a3, ridge: 0x6f9a52, bulbs: 'sea', neon: [0x3fe0ff, 0x3fe0ff] },
      sommets: { sea: win ? 0xc9d6e0 : 0x35573c, blob: 0x6f9a52, ridge: 0x6b6258, bulbs: null, neon: null }
    }[VK] || {}; this.theme = VK;
    // parc éclairé : une lumière d'ambiance en plus, surtout le soir, pour que la neige et les manèges ressortent
    W.add(new THREE.HemisphereLight(0xbfd4ff, 0x2a3f55, this.night ? 1.3 : dark ? 0.8 : 0.25));
    if (this.night) { this.scene.background = new THREE.Color(0x14223a); if (this.scene.fog) this.scene.fog.color = new THREE.Color(0x14223a); }
    const lam = c => new THREE.MeshLambertMaterial({ color: c }), glow = c => new THREE.MeshBasicMaterial({ color: c });
    // brouillard plus lointain : on voit les lumières du parc de loin
    if (this.scene.fog) { this.scene.fog.near = Math.max(this.scene.fog.near, 60); this.scene.fog.far = Math.max(this.scene.fog.far, this.night ? 300 : 420);
      if (win && !this.night) this.scene.fog.color = this.scene.fog.color.clone().lerp(new THREE.Color(0x8fa6bf), 0.4); } // air froid bleuté : la neige garde son relief
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const inst = (geo, mtl, arr, colors) => { if (!arr.length) return null; const im = new THREE.InstancedMesh(geo, mtl, arr.length); arr.forEach((m, k) => { im.setMatrixAt(k, m); if (colors) im.setColorAt(k, colors[k]); }); im.computeBoundingSphere(); W.add(im); return im; };
    const put = (arr, x, y, z, rot = 0, sx = 1, sy = sx, sz = sx) => { v.set(x, y, z); q.setFromAxisAngle(up, rot); s3.set(sx, sy, sz); m4.compose(v, q, s3); arr.push(m4.clone()); };
    const far = (x, z, m) => { for (let i = 0; i < n; i += 2) { const dx = P.x[i] - x, dz = P.z[i] - z; if (dx * dx + dz * dz < m * m) return false; } return true; };
    // hauteur du sol à côté de la piste : 0 sur le plateau, ou sur la pente des grandes collines (null : sous un pont)
    const ssY = y => { const t = Math.min(1, Math.max(0, (y - 8) / 10)); return t * t * (3 - 2 * t); };
    const gY = (i, L) => { const y = P.y[i], s = this.sAt ? this.sAt(i) : this.xNear[i] ? 0 : ssY(y); if (this.xNear[i]) return null; if (s <= 0) return 0; if (s < 0.95) return null; const bot = this.solidBank ? 0 : y * (1 - s); return Math.max(bot, y - 0.45 - (Math.abs(L) - HW) / (1.5 * (this.solidBank ? s : 1))); };
    const sideAt = (i, lat) => { const h = P.h[i]; return [P.x[i] + Math.cos(h) * lat, P.z[i] - Math.sin(h) * lat]; };
    // le « lac » sombre, puis des îlots de neige (ou de gazon) le long de la piste, comme un décor de train miniature
    const water = VK === 'fete' || VK === 'cote', SZ = B.R * 16 + 3000;
    let seaM;
    if (water) { seaM = new THREE.MeshStandardMaterial({ color: TH.sea, roughness: 0.14, metalness: 0.05, normalMap: waterNormals(), normalScale: new THREE.Vector2(0.35, 0.35) }); seaM.normalMap.repeat.set(SZ / 9, SZ / 9); this.waterM = seaM; }
    else { const tx = (win ? texSnow() : texGrass()).clone(); tx.needsUpdate = true; tx.repeat.set(SZ / 7, SZ / 7); seaM = new THREE.MeshStandardMaterial({ color: win ? 0xe6edf4 : 0x557f3e, map: tx, roughness: 0.95 }); }
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), seaM); sea.rotation.x = -Math.PI / 2; sea.position.set(B.cx, water ? -0.4 : -0.06, B.cz); sea.userData.ground = true; W.add(sea);
    if (!water && this.fxLevel !== 'basse') { // vallons et versants autour du sentier (le sol lointain reste plat jusqu'à l'horizon)
      const tx = (win ? texSnow() : texGrass()).clone(); tx.needsUpdate = true;
      loopTerrain(this, W, { HW: road ? 2.2 : 1.7, amp: VK === 'sommets' ? 26 : 10, seed: (this.course.D || 7) % 97, map: tx, color: win ? 0xe6edf4 : 0x557f3e, high: win ? (VK === 'sommets' ? 0xc5cfda : 0xdfe7ef) : (VK === 'sommets' ? 0x6f7466 : 0x3f6b33) });
    }
    const blobs = []; const blobG = new THREE.CircleGeometry(1, 18); blobG.rotateX(-Math.PI / 2);
    for (let i = 0; i < n; i += 2) for (const sd of [-1, 1]) { if (P.y[i] > 8) continue; const [x, z] = sideAt(i, sd * (3 + r() * 9)); put(blobs, x + (r() - 0.5) * 4, 0, z + (r() - 0.5) * 4, r() * 6.28, 7 + r() * 8, 1, 5 + r() * 7); }
    // les manèges : une grande roue et des carrousels sur leurs îles, dans les grands espaces libres
    const spots = []; for (let k = 0; k < 500; k++) { const x = B.x0 - 30 + r() * (B.x1 - B.x0 + 60), z = B.z0 - 30 + r() * (B.z1 - B.z0 + 60); let dmin = 1e9; for (let i = 0; i < n; i += 3) dmin = Math.min(dmin, Math.hypot(P.x[i] - x, P.z[i] - z)); spots.push([dmin, x, z]); }
    spots.sort((a, b) => b[0] - a[0]);
    const rides = []; for (const s of spots) { if (s[0] < 20) break; if (rides.every(t => Math.hypot(t[1] - s[1], t[2] - s[2]) > 45)) rides.push(s); if (rides.length >= 6) break; }
    rides.forEach(([dm, x, z]) => put(blobs, x, 0, z, r() * 6.28, Math.min(dm - 4, 26), 1, Math.min(dm - 4, 22)));
    if (water) inst(blobG, lam(win ? 0xf2f6fa : TH.blob), blobs); // sur terre ferme, pas d'îlots : le sol est continu
    // la piste en bois
    const HW = road ? 2.2 : 1.7, TOP = 0.28, groove = lam(0xf2f2f2);
    const wood = new THREE.MeshStandardMaterial({ color: road ? 0x6a6d72 : win ? 0xaab4be : 0xa58466, map: road ? texAsphalt() : texTrail(), roughness: road ? 0.85 : 0.97 });
    const side = new THREE.MeshStandardMaterial({ color: road ? 0x55585d : win ? 0xcfd6dd : 0x7a6048, map: road ? texAsphalt() : texTrail(), roughness: 0.95 });
    const ribbon = (l0, l1, dy0, dy1, mat) => {
      const pos = [], idx = [];
      const uv = [], vs = this.lstep / (HW * 2);
      for (let i = 0; i < n; i++) { const h = P.h[i], nx = Math.cos(h), nz = -Math.sin(h); pos.push(P.x[i] + nx * l0, P.y[i] + dy0, P.z[i] + nz * l0, P.x[i] + nx * l1, P.y[i] + dy1, P.z[i] + nz * l1); uv.push((l0 + HW) / (HW * 2), i * vs, (l1 + HW) / (HW * 2), i * vs); }
      for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.material.side = THREE.DoubleSide; W.add(m); return m;
    };
    ribbon(-HW, HW, TOP, TOP, wood); ribbon(-HW, -HW, TOP, -0.45, side); ribbon(HW, HW, TOP, -0.45, side);
    ribbon(-HW, -HW + 0.16, TOP + 0.18, TOP + 0.18, side); ribbon(HW - 0.16, HW, TOP + 0.18, TOP + 0.18, side);
    ribbon(-HW, -HW, TOP + 0.18, TOP, side); ribbon(HW, HW, TOP + 0.18, TOP, side);
    if (road) ribbon(-0.07, 0.07, TOP + 0.02, TOP + 0.02, groove); // ligne du centre
    // bande lumineuse sous la piste : seulement le soir, au parc et au bord de la mer
    if (TH.neon && this.night) { ribbon(-HW - 0.7, -HW - 0.1, 0.01, 0.01, glow(TH.neon[0])); ribbon(HW + 0.1, HW + 0.7, 0.01, 0.01, glow(TH.neon[1])); }
    // talus de montagne sous les grandes hauteurs : la piste devient un chemin de crête
    { const ss = y => { const t = Math.min(1, Math.max(0, (y - 8) / 10)); return t * t * (3 - 2 * t); }, pos = [], idx = [], uv = [];
      for (const sd of [-1, 1]) { const o = pos.length / 3; for (let i = 0; i < n; i++) { const h = P.h[i], y = P.y[i], s = this.sAt ? this.sAt(i) : this.xNear[i] ? 0 : ss(y), bot = this.solidBank ? y * (1 - Math.min(1, s * 12)) : y * (1 - s), lat = HW + (y - bot) * 1.5 * (this.solidBank ? Math.max(s, 0.08) : 1); pos.push(P.x[i] + Math.cos(h) * sd * HW, y - 0.45, P.z[i] - Math.sin(h) * sd * HW, P.x[i] + Math.cos(h) * sd * lat, bot - 0.3, P.z[i] - Math.sin(h) * sd * lat); uv.push(0, i * this.lstep / 6, Math.hypot(lat - HW, y - bot) / 6, i * this.lstep / 6); }
        for (let i = 0; i < n; i++) { const a = o + i * 2, b = o + ((i + 1) % n) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
      const rm = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: win ? (VK === 'sommets' ? 0xc9d3dd : 0xdde5ed) : TH.ridge, map: win ? texSnow() : VK === 'sommets' ? texDirt() : texGrass(), roughness: 0.95, side: THREE.DoubleSide })); W.add(rm); }
    // guirlandes : ampoules de couleur sur les deux rebords, tous les 4 m
    const bulbs = [], bcol = [], BC = [0xff4d5e, 0xffd84a, 0x3ddc84, 0x4ea1ff, 0xff7ad9, 0xff9f43].map(c => new THREE.Color(c));
    const BW = [new THREE.Color(0xffd27a), new THREE.Color(0xffb84d)], BS = [new THREE.Color(0xf4fbff), new THREE.Color(0x7fd8ff)], every = TH.bulbs === 'fair' ? 1 : TH.bulbs === 'sea' ? 2 : 3;
    if (TH.bulbs) for (let i = 0; i < n; i += every) for (const sd of [-1, 1]) { const [x, z] = sideAt(i, sd * (HW - 0.08)); put(bulbs, x, P.y[i] + TOP + 0.3, z, 0, 1); bcol.push(TH.bulbs === 'fair' ? BC[(i + (sd > 0 ? 3 : 0)) % BC.length] : (TH.bulbs === 'warm' ? BW : BS)[(i / every) % 2]); }
    // drapeaux de prière colorés sur les crêtes (vallée des sommets)
    if (VK === 'sommets') for (let i = 0; i < n; i += 2) if (P.y[i] > 6) for (const sd of [-1, 1]) { const [x, z] = sideAt(i, sd * (HW + 0.3)); put(bulbs, x, P.y[i] + TOP + 1.75 + ((i >> 1) % 2) * 0.08, z, P.h[i], 1.1, 1.4, 0.12); bcol.push(BC[(i >> 1) % 5]); }
    const bulbG = VK === 'sommets' ? new THREE.BoxGeometry(0.2, 0.2, 0.2) : new THREE.SphereGeometry(0.11, 8, 6); this.bulbs = inst(bulbG, new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs, bcol); this.bulbCol = bcol;
    // piliers rouges et jaunes sous les ponts
    const pilR = [], pilY = []; for (let i = 0; i < n; i += 3) if (P.y[i] > 0.9 && !this.xUnder[i] && !(this.solidBank && this.sAt(i) > 0.9)) for (const sd of [-1, 1]) { const [x, z] = sideAt(i, sd * (HW - 0.35)); put((i / 3) % 2 ? pilR : pilY, x, -0.4, z, P.h[i], 1, P.y[i] + 0.4, 1); }
    const pilG = new THREE.BoxGeometry(0.7, 1, 0.7); pilG.translate(0, 0.5, 0); inst(pilG, lam(0xd8442f), pilR); inst(pilG, lam(0xf2b632), pilY);
    // tunnels verts sur les longs plats
    const tun = lam(0x2fbf55), tunD = lam(0x1f8a3d); let tn = 0;
    for (let i = Math.floor(n * 0.15); i < n - 12 && tn < 2; i++) {
      let ok = true; for (let k = 0; k < 9; k++) if (P.y[(i + k) % n] > 0.02 || this.xNear[(i + k) % n]) { ok = false; break; }
      if (!ok || r() > 0.15) continue;
      const p = this.at((i + 4) * this.lstep), g = new THREE.Group(), L = 22;
      for (const sx of [-1, 1]) { const wall = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.6, L), tun); wall.position.set(sx * (HW + 0.9), 1.8, 0); g.add(wall); }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 3.6, 1.4, L), tunD); roof.position.y = 4.1; g.add(roof);
      const snowR = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 3.2, 0.3, L - 1), lam(win ? 0xf4f7fa : 0x49d06a)); snowR.position.y = 4.95; g.add(snowR);
      g.position.set(p.x, 0, p.z); g.rotation.y = p.h; W.add(g); tn++; i += 60;
    }
    // lampadaires avec leur flaque de lumière chaude au sol
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cg = cv.getContext('2d'), gr = cg.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,236,170,0.95)'); gr.addColorStop(0.4, 'rgba(255,214,120,0.45)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); cg.fillStyle = gr; cg.fillRect(0, 0, 128, 128);
    const poolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: this.night ? 0.9 : dark ? 0.75 : 0.45 });
    const poolG = new THREE.PlaneGeometry(1, 1); poolG.rotateX(-Math.PI / 2);
    const lampP = [], lampH = [], pools = [];
    for (let i = 0; i < n; i += 9) { if (P.y[i] > 0.1 || this.xNear[i]) continue; const sd = (i / 9) % 2 ? 1 : -1, [x, z] = sideAt(i, sd * (HW + 1.6)); put(lampP, x, 0, z); put(lampH, x, 0, z); put(pools, x, 0.05, z, 0, 14, 1, 14); }
    const lpG = new THREE.CylinderGeometry(0.08, 0.11, 4.2, 6); lpG.translate(0, 2.1, 0); const lhG = new THREE.SphereGeometry(0.34, 10, 8); lhG.translate(0, 4.35, 0);
    inst(lpG, lam(0x1d232b), lampP); inst(lhG, glow(0xfff1b8), lampH); inst(poolG, poolMat, pools);
    // sapins, maisons, spectateurs en bois sur les îlots
    const firs = [], houses = [], roofs = [], hcol = [], pegB = [], pegH = [], pcol = [];
    for (let k = 0; k < n * 3 && firs.length < Math.min(1400, n * 1.2); k++) { const i = Math.floor(r() * n), L = (r() < 0.5 ? -1 : 1) * (6 + r() * 12), gy = gY(i, L), [x, z] = sideAt(i, L); if (gy == null || !far(x, z, 5.5)) continue; const s2 = 0.7 + r() * 0.8; put(firs, x, gy, z, r() * 6.28, s2, s2 * (0.8 + r() * 0.5), s2); }
    const HC = [0xf4efe6, 0x2b3a55, 0xbfe3ff, 0xf6c1c1, 0x1f2a3a];
    for (let k = 0; k < 400 && houses.length < Math.min(20, 5 + Math.round(this.Lp / 250)); k++) { const i = Math.floor(r() * n), L = (r() < 0.5 ? -1 : 1) * (9 + r() * 8), gy = gY(i, L), [x, z] = sideAt(i, L); if (gy == null || !far(x, z, 8)) continue; const s2 = 0.9 + r() * 0.5; put(houses, x, gy - 0.6, z, P.h[i], s2, s2 * (0.9 + r() * 0.5), s2); roofs.push(m4.clone()); hcol.push(new THREE.Color(HC[Math.floor(r() * HC.length)])); }
    const PC = [0x3ddc84, 0xff6b6b, 0x4ea1ff, 0xffd84a, 0xb07cff, 0xff9f43].map(c => new THREE.Color(c));
    for (let i = 0; i < n; i += 4) { if (P.y[i] > 0.1 || this.xNear[i] || r() > 0.5) continue; const [x, z] = sideAt(i, (r() < 0.5 ? -1 : 1) * (HW + 2.4 + r() * 3)); if (!far(x, z, HW + 1.8)) continue; const s2 = 0.9 + r() * 0.3; put(pegB, x, 0, z, 0, s2); put(pegH, x, 0, z, 0, s2); pcol.push(PC[Math.floor(r() * PC.length)]); }
    const coneGeo = new THREE.ConeGeometry(1.2, 4, 7); coneGeo.translate(0, 2.9, 0); const trunkGeo = new THREE.CylinderGeometry(0.16, 0.22, 1.1, 6); trunkGeo.translate(0, 0.55, 0);
    const capGeo = new THREE.ConeGeometry(0.66, 1.5, 7); capGeo.translate(0, 4.2, 0);
    if (VK === 'foret' && !win) { // forêt d'automne : feuillus orange, rouges et jaunes parmi quelques sapins
      const dec = firs.filter((_, k) => k % 3), fir2 = firs.filter((_, k) => !(k % 3)), AC = [0xe0672a, 0xd8442f, 0xf2b632, 0xc9551f, 0xa8321f].map(c => new THREE.Color(c));
      const crown = new THREE.IcosahedronGeometry(1.7, 1); crown.translate(0, 3.2, 0); const tr2 = new THREE.CylinderGeometry(0.18, 0.26, 2.2, 6); tr2.translate(0, 1.1, 0);
      const sw = (im, a) => { if (im) im.userData.sway = a; };
      sw(inst(tr2, lam(0x5a3f2a), dec), 0.3); sw(inst(crown, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), dec, dec.map((_, k) => AC[k % AC.length])), 0.3);
      sw(inst(trunkGeo, lam(0x5a3f2a), fir2), 0.25); sw(inst(coneGeo, lam(0x24533a), fir2), 0.25);
    } else { const sw = (im, a) => { if (im) im.userData.sway = a; }; sw(inst(trunkGeo, lam(0x5a3f2a), firs), 0.25); sw(inst(coneGeo, lam(0x24533a), firs), 0.25); if (win) sw(inst(capGeo, lam(0xf4f7fa), firs), 0.25); }
    const hG = new THREE.BoxGeometry(5, 4, 5); hG.translate(0, 2, 0); const rG = new THREE.ConeGeometry(4.1, 2.8, 4); rG.rotateY(Math.PI / 4); rG.translate(0, 5.4, 0);
    const winG = new THREE.BoxGeometry(5.06, 1, 1.2); winG.translate(0, 2.4, 0);
    inst(hG, new THREE.MeshLambertMaterial({ color: 0xffffff }), houses, hcol); inst(rG, lam(0xe0452f), roofs); inst(winG, glow(0xffd877), houses); // fenêtres éclairées
    const pbG = new THREE.CylinderGeometry(0.34, 0.4, 1.15, 12); pbG.translate(0, 0.58, 0); const phG = new THREE.SphereGeometry(0.32, 12, 10); phG.translate(0, 1.45, 0);
    inst(pbG, new THREE.MeshLambertMaterial({ color: 0xffffff }), pegB, pcol); inst(phG, lam(0xf1c9a0), pegH);
    // manèges
    // manèges, petits trains et kiosques sur les îles libres
    this.trains = [];
    if (VK === 'foret') rides.forEach(([dm, x, z]) => this.cabin(W, x, z, r));
    else if (VK === 'cote') rides.forEach(([dm, x, z], k) => (k % 2 ? this.boat(W, x, z, Math.min(dm - 8, 30), r) : this.lighthouse(W, x, z)));
    else if (VK === 'sommets') { rides.forEach(([dm, x, z]) => this.cabin(W, x, z, r)); this.bigMountains(W, r); }
    else rides.forEach(([dm, x, z], k) => { const R = dm - 6;
      if (k === 0) this.ferris(W, x, z, Math.min(16, R));
      else if (k % 3 === 1 && R >= 9) this.toyTrain(W, x, z, Math.min(18, R), r);
      else if (k % 3 === 2) this.carousel(W, x, z);
      else this.ferris(W, x, z, Math.min(11, R));
      if (R > 12) for (let j = 0; j < 2; j++) { const a = r() * 6.28, rr = Math.min(R, 22) - 2; this.stall(W, x + Math.cos(a) * rr, z + Math.sin(a) * rr, a, r); }
    });
    // ombres douces sous le décor
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sg = sc.getContext('2d'), sgr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    sgr.addColorStop(0, 'rgba(10,20,40,0.55)'); sgr.addColorStop(1, 'rgba(10,20,40,0)'); sg.fillStyle = sgr; sg.fillRect(0, 0, 64, 64);
    const shM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }), shG = new THREE.PlaneGeometry(1, 1); shG.rotateX(-Math.PI / 2);
    const shads = [], posOf = m => new THREE.Vector3().setFromMatrixPosition(m);
    for (const m of firs) { const p = posOf(m); put(shads, p.x + 0.8, p.y + 0.02, p.z + 0.8, 0, 4.2); }
    for (const m of houses) { const p = posOf(m); put(shads, p.x + 1.5, Math.max(0, p.y + 0.62), p.z + 1.5, 0, 10); }
    for (const m of pegB) { const p = posOf(m); put(shads, p.x + 0.3, 0.02, p.z + 0.3, 0, 1.6); }
    inst(shG, shM, shads);
    // neige sur les toits
    if (win) { const snG = new THREE.ConeGeometry(2.6, 1.3, 4); snG.rotateY(Math.PI / 4); snG.translate(0, 6.15, 0); inst(snG, lam(0xf4f7fa), roofs); }
    // cheminées qui fument un peu sur certaines maisons
    // garde-corps blancs sur les ponts
    const posts = [], rails = [], railM = lam(0xf4efe6);
    for (let i = 0; i < n; i++) if (P.y[i] > 0.9) for (const sd of [-1, 1]) {
      const [x, z] = sideAt(i, sd * (HW - 0.05)); if (i % 2 === 0) put(posts, x, P.y[i] + TOP, z, P.h[i], 1);
      const j = (i + 1) % n; if (P.y[j] <= 0.9) continue; const [x2, z2] = sideAt(j, sd * (HW - 0.05)), y1 = P.y[i] + TOP + 0.85, y2 = P.y[j] + TOP + 0.85, L = Math.hypot(x2 - x, z2 - z, y2 - y1);
      const mm = new THREE.Matrix4().lookAt(new THREE.Vector3(x, y1, z), new THREE.Vector3(x2, y2, z2), up); q.setFromRotationMatrix(mm); v.set((x + x2) / 2, (y1 + y2) / 2, (z + z2) / 2); s3.set(1, 1, L); m4.compose(v, q, s3); rails.push(m4.clone());
    }
    const postG = new THREE.BoxGeometry(0.1, 0.85, 0.1); postG.translate(0, 0.42, 0); inst(postG, railM, posts); inst(new THREE.BoxGeometry(0.1, 0.1, 1), railM, rails);
    // arches de pierre claire et traverses sous les ponts
    const beams = []; for (let i = 0; i < n; i += 6) if (P.y[i] > 2.5) put(beams, P.x[i], P.y[i] - 0.75, P.z[i], P.h[i], 1);
    inst(new THREE.BoxGeometry(HW * 2 + 0.2, 0.5, 0.8), lam(0xb88a52), beams);
    // arches d'ampoules au-dessus de la piste, comme à l'entrée d'une fête foraine
    const archB = [], archC = [];
    for (let i = 20; i < n - 10 && VK === 'fete'; i += 38) { if (P.y[i] > 0.1 || this.xNear[i]) continue; const h = P.h[i];
      for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI, lat = Math.cos(a) * (HW + 0.6), yy = Math.sin(a) * 4.6; put(archB, P.x[i] + Math.cos(h) * lat, P.y[i] + TOP + yy, P.z[i] - Math.sin(h) * lat, 0, 1.4); archC.push(BC[k % BC.length]); }
      for (const sd of [-1, 1]) { const [x, z] = sideAt(i, sd * (HW + 0.6)); put(posts, x, 0, z, 0, 1); }
    }
    inst(bulbG, new THREE.MeshBasicMaterial({ color: 0xffffff }), archB, archC);
    // clôtures blanches et bonshommes de neige sur les îlots
    const fp = [], fr = [], sm = [];
    for (let k = 0; k < 40; k++) { const i = Math.floor(r() * n); if (P.y[i] > 0.1 || this.xNear[i]) continue; const sd = r() < 0.5 ? -1 : 1;
      for (let j = 0; j < 8; j++) { const ii = (i + j) % n; const [x, z] = sideAt(ii, sd * (HW + 4.2)); if (!far(x, z, HW + 3)) continue; put(fp, x, 0, z, P.h[ii], 1); put(fr, x, 0.55, z, P.h[ii], 1, 1, this.lstep + 0.2); } }
    const fpG = new THREE.BoxGeometry(0.12, 0.9, 0.12); fpG.translate(0, 0.45, 0); inst(fpG, railM, fp); inst(new THREE.BoxGeometry(0.06, 0.12, 1), railM, fr);
    if (win) { for (let k = 0; k < Math.min(14, n / 25); k++) { const i = Math.floor(r() * n), [x, z] = sideAt(i, (r() < 0.5 ? -1 : 1) * (HW + 5 + r() * 4)); if (far(x, z, HW + 4)) put(sm, x, 0, z, r() * 6.28, 0.9 + r() * 0.3); }
      const b1 = new THREE.SphereGeometry(0.7, 12, 10); b1.translate(0, 0.6, 0); const b2 = new THREE.SphereGeometry(0.5, 12, 10); b2.translate(0, 1.55, 0); const b3 = new THREE.SphereGeometry(0.34, 12, 10); b3.translate(0, 2.25, 0);
      const nose = new THREE.ConeGeometry(0.08, 0.4, 6); nose.rotateX(Math.PI / 2); nose.translate(0, 2.25, 0.4); const hat = new THREE.CylinderGeometry(0.26, 0.26, 0.4, 10); hat.translate(0, 2.65, 0);
      for (const g of [b1, b2, b3]) inst(g, lam(0xf7fafc), sm); inst(nose, lam(0xff8a2a), sm); inst(hat, lam(0x22262e), sm); }
    // gare près de la ligne de départ, avec son horloge
    { const p = this.at(-26), g = new THREE.Group(), lat = HW + 6.5;
      const plat = new THREE.Mesh(new THREE.BoxGeometry(4, 0.5, 22), lam(0xcfc6b4)); plat.position.y = 0.25; g.add(plat);
      const bld = new THREE.Mesh(new THREE.BoxGeometry(5, 4.5, 9), lam(0xb03a2e)); bld.position.set(2.8, 2.25, 0); g.add(bld);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.6, 4), lam(0x2b3a55)); rf.rotation.y = Math.PI / 4; rf.scale.set(0.75, 1, 1.25); rf.position.set(2.8, 5.8, 0); g.add(rf);
      const tw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9, 2.2), lam(0xd9c9a8)); tw.position.set(2.8, 4.5, -5.5); g.add(tw);
      const tr = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.4, 4), lam(0xd8442f)); tr.rotation.y = Math.PI / 4; tr.position.set(2.8, 10.2, -5.5); g.add(tr);
      const clk = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: 0xfff8e0 })); clk.position.set(1.69, 7.6, -5.5); clk.rotation.y = -Math.PI / 2; g.add(clk);
      for (const [a, l] of [[0, 0.55], [1.9, 0.4]]) { const hd = new THREE.Mesh(new THREE.BoxGeometry(0.05, l, 0.06), lam(0x222222)); hd.position.set(1.66, 7.6, -5.5); hd.rotation.x = a; hd.geometry.translate(0, l / 2, 0); g.add(hd); }
      const wnd = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 6), new THREE.MeshBasicMaterial({ color: 0xffd877 })); wnd.position.set(0.27, 2.6, 0); g.add(wnd);
      const sgn = textSprite('GARE PEAKRUN', { size: 40, bg: '#2b3a55', scale: 1.2 }); sgn.position.set(0, 5.2, 0); g.add(sgn);
      g.position.set(p.x + Math.cos(p.h) * lat, 0, p.z - Math.sin(p.h) * lat); g.rotation.y = p.h; W.add(g); }
    // ballons colorés près de l'arche de départ
    if (VK === 'fete') { const p = this.at(40); for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), lam(BC[(k + (sd > 0 ? 2 : 0)) % BC.length].getHex())); const lat = sd * (HW + 4.5) + (r() - 0.5) * 0.9; b.position.set(p.x + Math.cos(p.h) * lat + (r() - 0.5), 6 + r() * 1.6, p.z - Math.sin(p.h) * lat + (r() - 0.5)); b.scale.y = 1.2; W.add(b); } }
    this.addMarkers(W, tx('DÉPART · ARRIVÉE'));
  }
  // grande roue : jante lumineuse, rayons, nacelles de couleur ; elle tourne lentement
  ferris(W, x, z, R) {
    if (R < 6) return this.carousel(W, x, z);
    const g = new THREE.Group(), wheel = new THREE.Group(), lam = c => new THREE.MeshLambertMaterial({ color: c });
    const legM = lam(0xe9edf2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, R * 1.3, 0.5), legM); l.position.set(sx * R * 0.32, R * 0.62, sz * 1.6); l.rotation.z = -sx * 0.26; g.add(l); }
    wheel.position.y = R * 1.18;
    for (const sz of [-1.3, 1.3]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.22, 6, 48), new THREE.MeshBasicMaterial({ color: 0xff5fa8 })); rim.position.z = sz; wheel.add(rim); }
    const N = 12, GC = [0xff4d5e, 0xffd84a, 0x3ddc84, 0x4ea1ff, 0xb07cff, 0xff9f43];
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2, sp = new THREE.Mesh(new THREE.BoxGeometry(0.16, R, 0.16), legM); sp.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0); sp.rotation.z = a - Math.PI / 2; wheel.add(sp);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 2), lam(GC[k % GC.length])); cab.position.set(Math.cos(a) * R, Math.sin(a) * R - 0.9, 0); cab.userData.cab = true; wheel.add(cab);
      for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), new THREE.MeshBasicMaterial({ color: GC[(k + j) % GC.length] })); const aa = a + j / 3 * Math.PI * 2 / N; b.position.set(Math.cos(aa) * R, Math.sin(aa) * R, 1.6); wheel.add(b); }
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.4, 12), new THREE.MeshBasicMaterial({ color: 0xffd84a })); hub.rotation.x = Math.PI / 2; wheel.add(hub);
    g.add(wheel); g.position.set(x, 0, z); g.rotation.y = Math.atan2(this.box.cx - x, this.box.cz - z) + Math.PI / 2; W.add(g);
    this.spin.push({ o: wheel, ax: 'z', v: 0.12, cabs: wheel.children.filter(c => c.userData.cab) });
  }
  // petit train en bois qui tourne sur son île, avec sa fumée
  toyTrain(W, x, z, R, r) {
    const lam = c => new THREE.MeshLambertMaterial({ color: c }), rx = R, rz = R * 0.62, g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.14, 64), lam(0xd2a466)); ring.material.side = THREE.DoubleSide; ring.rotation.x = -Math.PI / 2; ring.scale.set(rx, rz, 1); ring.position.y = 0.12; g.add(ring);
    for (const k of [0.93, 1.07]) { const rl = new THREE.Mesh(new THREE.RingGeometry(k - 0.008, k + 0.008, 64), lam(0x8a5c30)); rl.rotation.x = -Math.PI / 2; rl.scale.set(rx, rz, 1); rl.position.y = 0.14; g.add(rl); }
    const stn = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 4), lam(0xb03a2e)); stn.position.set(0, 1.3, 0); g.add(stn);
    const sr = new THREE.Mesh(new THREE.ConeGeometry(3, 1.6, 4), lam(0x2b3a55)); sr.rotation.y = Math.PI / 4; sr.position.set(0, 3.4, 0); g.add(sr);
    const tree = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5, 7), lam(0x24533a)); tree.position.set(rx * 0.45, 2.5, 0); g.add(tree);
    g.position.set(x, 0, z); W.add(g);
    const CC = [[0xd8442f, 0x1d232b], [0x3ddc84], [0x4ea1ff], [0xffd84a], [0xb07cff]], cars = [];
    CC.forEach((c, k) => { const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1, 2), lam(c[0])); body.position.y = 0.75; car.add(body);
      for (const sx of [-0.55, 0.55]) for (const sz of [-0.6, 0.6]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10), lam(0x1d232b)); wh.rotation.z = Math.PI / 2; wh.position.set(sx, 0.32, sz); car.add(wh); }
      if (k === 0) { const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1, 0.8), lam(c[1])); cab.position.set(0, 1.5, -0.6); car.add(cab); const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.8, 8), lam(0x1d232b)); ch.position.set(0, 1.55, 0.6); car.add(ch); car.userData.chim = ch; }
      else { const load = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 1.6), lam([0xf4efe6, 0x8a5c30, 0x24533a][k % 3])); load.position.y = 1.45; car.add(load); }
      g.add(car); cars.push(car); });
    const smoke = []; for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false })); s.userData.t = k / 10; W.add(s); smoke.push(s); }
    this.trains.push({ g, cars, rx, rz, a: r() * 6.28, v: 3.2 / R, smoke });
  }
  // kiosque de friandises à auvent rayé
  stall(W, x, z, a, r) {
    const lam = c => new THREE.MeshLambertMaterial({ color: c }), g = new THREE.Group(), C = [[0xff4d5e, 0xffffff], [0x4ea1ff, 0xffffff], [0x3ddc84, 0xfff3c4]][Math.floor(r() * 3)];
    const box = new THREE.Mesh(new THREE.BoxGeometry(3, 1.4, 2), lam(0xf4efe6)); box.position.y = 0.7; g.add(box);
    for (const sx of [-1.4, 1.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), lam(0xf4efe6)); p.position.set(sx, 1.3, 0.9); g.add(p); }
    for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 2.6), lam(C[k % 2])); st.position.set(-1.375 + k * 0.55, 2.75, 0.2); st.rotation.x = -0.25; g.add(st); }
    const lt = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 0.1), new THREE.MeshBasicMaterial({ color: 0xffd877 })); lt.position.set(0, 2.45, 0.95); g.add(lt);
    g.position.set(x, 0, z); g.rotation.y = -a + Math.PI / 2; W.add(g);
  }
  // chalet en rondins avec feu de camp (forêt, sommets)
  cabin(W, x, z, r) {
    const lam = c => new THREE.MeshLambertMaterial({ color: c }), g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(6, 3.4, 5), lam(0x7a5232)); b.position.y = 1.7; g.add(b);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.8, 4), lam(this.winter ? 0xf4f7fa : 0x3a2a1e)); rf.rotation.y = Math.PI / 4; rf.scale.set(1.15, 1, 0.95); rf.position.y = 4.8; g.add(rf);
    for (const sx of [-1.5, 1.5]) { const wd = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 0.1), new THREE.MeshBasicMaterial({ color: 0xffd877 })); wd.position.set(sx, 1.9, 2.52); g.add(wd); }
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2, 0.7), lam(0x6b6258)); ch.position.set(1.6, 5.6, -0.8); g.add(ch);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 7), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); fire.position.set(0, 0.6, 6); g.add(fire);
    for (let k = 0; k < 5; k++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 6), lam(0x5a3f2a)); lg.rotation.z = Math.PI / 2; lg.rotation.y = k / 5 * Math.PI; lg.position.set(0, 0.12, 6); g.add(lg); }
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffb04d, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }), gl = new THREE.Mesh(new THREE.CircleGeometry(4, 20), glowM); gl.rotation.x = -Math.PI / 2; gl.position.set(0, 0.06, 6); g.add(gl);
    g.position.set(x, 0, z); g.rotation.y = r() * 6.28; W.add(g); this.spin.push({ o: fire, ax: 'y', v: 2.5, flick: fire });
  }
  // phare rayé avec son faisceau qui tourne (côte)
  lighthouse(W, x, z) {
    const lam = c => new THREE.MeshLambertMaterial({ color: c }), g = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 1.6, 10), lam(0x6b6258)); rock.position.y = 0.4; g.add(rock);
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(2.2 - k * 0.18, 2.4 - k * 0.18, 2.6, 16), lam(k % 2 ? 0xffffff : 0xd8442f)); s.position.y = 1.2 + k * 2.6 + 1.3; g.add(s); }
    const room = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.8, 12), new THREE.MeshBasicMaterial({ color: 0xfff1b8 })); room.position.y = 18.1; g.add(room);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.6, 12), lam(0x1d232b)); cap.position.y = 19.8; g.add(cap);
    const beam = new THREE.Group(); beam.position.y = 18.1; const bm = new THREE.Mesh(new THREE.ConeGeometry(4, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: this.night || this.dusk ? 0.22 : 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    bm.rotation.z = Math.PI / 2; bm.position.x = 20; beam.add(bm); g.add(beam);
    g.position.set(x, 0, z); W.add(g); this.spin.push({ o: beam, ax: 'y', v: 0.6 });
  }
  // voilier qui fait des ronds dans l'eau (côte)
  boat(W, x, z, R, r) {
    if (R < 6) return this.lighthouse(W, x, z);
    const lam = c => new THREE.MeshLambertMaterial({ color: c }), orbit = new THREE.Group(), b = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1, 5), lam([0xd8442f, 0x2b3a55, 0xf4efe6][Math.floor(r() * 3)])); hull.position.y = 0.1; b.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.5, 6), lam(0xf4efe6)); mast.position.y = 3.2; b.add(mast);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.6, 3), lam(0xffffff)); sail.scale.z = 0.08; sail.position.set(0, 3.4, 0.5); b.add(sail);
    b.position.x = R; orbit.add(b); orbit.position.set(x, 0, z); W.add(orbit); this.spin.push({ o: orbit, ax: 'y', v: 0.05 + r() * 0.05 });
  }
  // grandes montagnes enneigées tout autour (vallée des sommets)
  bigMountains(W, r) { // vraies montagnes : relief irrégulier, rochers, neige en haut et dans les couloirs
    const B = this.box, N = 14, win = this.winter, rock = new THREE.Color(win ? 0x5b6672 : 0x5f625e), rock2 = new THREE.Color(win ? 0x404a55 : 0x484b47), snow = new THREE.Color(0xf2f6fa), green = new THREE.Color(0x3f5a34);
    const mtl = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }); mtl.fog = false; // trop loin pour le brouillard : on garde juste un voile d'air
    const haze = this.scene.fog ? this.scene.fog.color : new THREE.Color(0xc0ccd8), hz = this.night ? 0.55 : 0.28;
    const peak = (x, z, h, rad, seed) => {
      const q = rng(seed), g = new THREE.ConeGeometry(rad, h, 22, 9).toNonIndexed(), p = g.attributes.position, col = [], ph = [q() * 6, q() * 6, q() * 6];
      const disp = (x0, y0, z0) => { const a = Math.atan2(z0, x0), t = (y0 + h / 2) / h, n = Math.sin(a * 3 + ph[0]) * 0.18 + Math.sin(a * 7 + ph[1] + t * 4) * 0.1 + Math.sin(a * 13 + ph[2] + t * 9) * 0.05;
        const k = 1 + n * (1 - t * 0.6), dy = (Math.sin(a * 5 + ph[1]) * 0.05 + Math.sin(a * 11 + t * 6) * 0.03) * h * (t > 0.02 && t < 0.98 ? 1 : 0); return [x0 * k, y0 + dy, z0 * k]; };
      const sl = win ? 0.5 : 0.68;
      for (let i = 0; i < p.count; i++) { const [a, b, c] = disp(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, a, b, c); }
      for (let i = 0; i < p.count; i += 3) { // une couleur par facette : neige au-dessus d'une ligne dentelée, roche plus sombre dans les pentes raides
        const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, t = (y + h / 2) / h, a = Math.atan2(p.getZ(i), p.getX(i)), line = sl + Math.sin(a * 6 + ph[0]) * 0.08 + Math.sin(a * 17 + ph[2]) * 0.04;
        const c = t > line ? snow.clone().lerp(rock, q() < 0.12 ? 0.5 : 0) : t < 0.12 && !win ? green.clone().lerp(rock, t / 0.12) : (q() < 0.4 ? rock2 : rock).clone().lerp(snow, win && q() < 0.18 ? 0.7 : 0);
        c.lerp(haze, hz); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mtl); m.position.set(x, h / 2 - 2, z); m.rotation.y = q() * 6; W.add(m);
    };
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2 + r() * 0.3, d = B.R * (1.35 + r() * 0.5) + 120, h = B.R * (0.25 + r() * 0.3) + 60, rad = h * (0.9 + r() * 0.5), x = B.cx + Math.cos(a) * d, z = B.cz + Math.sin(a) * d;
      peak(x, z, h, rad, Math.floor(r() * 1e9));
      const b = a + (r() - 0.5) * 0.25, d2 = d + 30 + r() * 50; peak(B.cx + Math.cos(b) * d2, B.cz + Math.sin(b) * d2, h * (0.55 + r() * 0.3), rad * 0.7, Math.floor(r() * 1e9)); // sommet secondaire derrière
    }
  }
  // carrousel : toit rayé, ampoules, chevaux de bois qui tournent
  carousel(W, x, z) {
    const g = new THREE.Group(), rot = new THREE.Group(), lam = c => new THREE.MeshLambertMaterial({ color: c }), R = 6;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.4, R + 0.6, 0.6, 24), lam(0xf4efe6)); base.position.y = 0.3; g.add(base);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 1, 3.2, 16), lam(0xd8442f)); roof.position.y = 6.2; rot.add(roof);
    for (let k = 0; k < 16; k += 2) { const st = new THREE.Mesh(new THREE.ConeGeometry(R + 1.02, 3.22, 16, 1, true, k / 16 * Math.PI * 2, Math.PI * 2 / 16), lam(0xfff3e0)); st.position.y = 6.2; rot.add(st); }
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd84a })); top.position.y = 8.1; rot.add(top);
    const HC = [0xffffff, 0xffd84a, 0x4ea1ff, 0xff7ad9];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, px = Math.cos(a) * (R - 1.2), pz = Math.sin(a) * (R - 1.2);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 6), new THREE.MeshBasicMaterial({ color: 0xffd84a })); pole.position.set(px, 2.7, pz); rot.add(pole);
      const horse = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 1.6), lam(HC[k % 4])); horse.position.set(px, 1.9 + (k % 2) * 0.5, pz); horse.rotation.y = -a; rot.add(horse);
    }
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 5), new THREE.MeshBasicMaterial({ color: [0xffd84a, 0xff4d5e, 0x3fe0ff][k % 3] })); b.position.set(Math.cos(a) * (R + 0.95), 4.65, Math.sin(a) * (R + 0.95)); rot.add(b); }
    g.add(rot); g.position.set(x, 0, z); W.add(g); this.spin.push({ o: rot, ax: 'y', v: 0.35 });
  }
  finishWorld() { // relief, matériaux physiques, vent, vie (buée, traces), image de cinéma, puis ombres
    if (this.world && this.hAt) safeFx(() => settleOnTerrain(this, this.world));
    if (this.world) this.world.traverse(o => { if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map(toStd) : toStd(o.material); });
    safeFx(() => windify(this)); safeFx(() => setupLife(this));
    if (!this.post) this.post = setupPost(this, this.fxLevel);
    if (!this.hq || !this.world) return;
    this.world.traverse(o => { if (!o.isMesh) return; o.receiveShadow = true; const g = o.geometry, t = g && g.type;
      if (t === 'PlaneGeometry' || t === 'CircleGeometry' || o.userData.ground) return; if (!g.boundingSphere) g.computeBoundingSphere(); if (o.isInstancedMesh || (g.boundingSphere && g.boundingSphere.radius < 25)) o.castShadow = true; });
  }
  addMarkers(W, startTxt) {
    const arch = (d, txt, color) => {
      if (this.peint) color = { '#c0392b': '#b0573f', '#1e8449': '#6d8248', '#1f6fb2': '#5f7f92' }[color] || color;
      const p = this.at(d), g = new THREE.Group(); const m = new THREE.MeshLambertMaterial({ color }), y0 = this.P.loop ? 0.28 : 0;
      const aw = this.roadHW ? this.roadHW + 0.7 : 2.6, ah = this.roadHW ? 4.6 : 3.6; for (const side of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.3, ah, 0.3), m); c.position.set(side * aw, ah / 2, 0); g.add(c); }
      const bar = textSprite(txt, { size: 54, bg: color, scale: this.roadHW ? 2.6 : 2 }); bar.position.set(0, this.roadHW ? 4.7 : 3.7, 0); g.add(bar);
      g.position.set(p.x, p.y + y0, p.z); g.rotation.y = p.h; W.add(g);
    };
    if (startTxt) arch(0, startTxt, '#c0392b'); else { arch(0, tx('DÉPART'), '#c0392b'); arch(this.course.D, tx('ARRIVÉE'), '#1e8449'); }
    const tab = new THREE.MeshLambertMaterial({ color: 0xe8e2d0 }), cup = new THREE.MeshLambertMaterial({ color: 0x3a8fd6 }), jug = new THREE.MeshLambertMaterial({ color: 0xf39c12 });
    for (const d of (this.course.ravitos || [])) {
      arch(d, tx('RAVITO'), '#1f6fb2');
      const p = this.at(d + 6), g = new THREE.Group(), lat = this.P.loop ? 3.6 : this.roadHW ? this.roadHW + 1.2 : 3.2;
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.9), tab); top.position.y = 0.95; g.add(top);
      for (const sx of [-1.2, 1.2]) for (const sz of [-0.38, 0.38]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), tab); l.position.set(sx, 0.47, sz); g.add(l); }
      for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 8), cup); c.position.set(-1.05 + k * 0.35, 1.06, 0.15); g.add(c); }
      for (const sx of [-0.6, 0.7]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 0.22), jug); j.position.set(sx, 1.19, -0.2); g.add(j); }
      g.position.set(p.x + Math.cos(p.h) * lat, this.P.loop ? 0 : p.y, p.z - Math.sin(p.h) * lat); g.rotation.y = p.h + Math.PI / 2; W.add(g);
    }
    if (this.fxLevel !== 'basse') safeFx(() => addCrowd(this, W)); // spectateurs au départ, à l'arrivée et aux ravitos, bénévoles dans les virages
  }
  // vue d'ensemble du circuit au départ, puis zoom jusqu'au coureur ; un toucher l'abrège
  lightProg(f) { // au fil des tours, le soleil baisse et la lumière se réchauffe (fin d'après-midi) ; la nuit ne change pas
    if (!this.lp0 || this.night) return;
    f = Math.max(0, Math.min(1, f)); if (Math.abs(f - (this.lpF ?? -1)) < 0.004) return; this.lpF = f;
    if (this.course && this.course.nightFall) return this.nightFall(f);
    const k = f * 0.8, L = this.lp0;
    this.sun.color.copy(L.c).lerp(new THREE.Color(0xffa860), k); this.sun.intensity = L.i * (1 - 0.3 * k); this.hemiL.intensity = L.hi * (1 - 0.25 * k);
    this.sunDir.copy(L.dir); this.sunDir.y *= 1 - 0.6 * k; this.sunDir.normalize();
    if (this.scene.fog) { if (!this.fogC0) this.fogC0 = this.scene.fog.color.clone(); this.scene.fog.color.copy(this.fogC0).lerp(new THREE.Color(0xf2c9a2), k * 0.45); }
  }
  // ultra : la nuit tombe pendant la course (coucher de soleil vers 35 %, nuit noire après 75 %), la frontale s'allume
  nightFall(f) {
    if (this.nightOn) { this.nkA = Math.max(0, Math.min(1, (f - 0.15) / 0.27)); this.nk = Math.max(0, Math.min(1, (f - 0.38) / 0.37)); return; } // style peint : world-night.js
    const L = this.lp0, a = Math.max(0, Math.min(1, (f - 0.15) / 0.3)), b = Math.max(0, Math.min(1, (f - 0.42) / 0.33));
    if (!this.nf0) this.nf0 = { bg: this.scene.background && this.scene.background.isColor ? this.scene.background.clone() : null, fog: this.scene.fog ? this.scene.fog.color.clone() : null, exp: this.renderer.toneMappingExposure };
    const N = this.nf0, dusk = new THREE.Color(0xe08a5a), night = new THREE.Color(0x0b1322);
    this.sun.color.copy(L.c).lerp(new THREE.Color(0xff9a55), a).lerp(new THREE.Color(0x8fa2ff), b);
    this.sun.intensity = L.i * (1 - 0.35 * a) * (1 - 0.9 * b); this.hemiL.intensity = L.hi * (1 - 0.2 * a) * (1 - 0.68 * b);
    this.sunDir.copy(L.dir); this.sunDir.y *= 1 - 0.75 * a; this.sunDir.normalize();
    if (N.bg) this.scene.background.copy(N.bg).lerp(dusk, a * 0.6).lerp(night, b);
    if (N.fog) this.scene.fog.color.copy(N.fog).lerp(dusk, a * 0.5).lerp(night, b);
    if (this.skyU && this.sky0) { const S0 = this.sky0, U = this.skyU; U.top.value.copy(S0.top).lerp(new THREE.Color(0x3b3f7c), a).lerp(new THREE.Color(0x02050c), b); U.bot.value.copy(S0.bot).lerp(dusk, a * 0.7).lerp(night, b); U.glow.value.set(0xff9a5a); U.gk.value = (S0.gk + (0.8 - S0.gk) * a) * (1 - b); U.sd.value.copy(this.sunDir); }
    if (this.sunSpr) { this.sunSpr.material.opacity = 1 - b; this.sunSpr.material.color.set(a > 0.2 ? 0xff9a5a : 0xfff2d8); this.sunSpr.position.copy(this.sunDir).multiplyScalar(420); }
    if (this.clouds) for (const c of this.clouds) { if (!c.userData.c0) c.userData.c0 = c.material.color.clone(); c.material.color.copy(c.userData.c0).lerp(new THREE.Color(0xffb08a), a * 0.6).lerp(new THREE.Color(0x2a3242), b); }
    this.renderer.toneMappingExposure = N.exp + 0.2 * b;
    if (b > 0.25 && !this.lamp) { this.lamp = new THREE.SpotLight(0xfff3d6, 0, 40, 0.55, 0.6, 1.4); this.lamp.target = new THREE.Object3D(); this.scene.add(this.lamp); this.scene.add(this.lamp.target); }
    if (this.lamp) this.lamp.intensity = 14 * Math.max(0, (b - 0.25) / 0.75);
  }
  finishCam(ms = 5000) { this.finT0 = performance.now(); this.finDur = ms; }
  intro(ms = 4500) {
    if (!this.box) return;
    this.introT0 = performance.now(); this.introDur = ms; this.introA = Math.atan2(this.box.cz - this.P.z[0], this.box.cx - this.P.x[0]) + Math.PI;
    this.fogSave = this.scene.fog; this.scene.fog = null;
    const skip = () => { if (this.introT0 != null) this.introT0 = performance.now() - this.introDur * 0.62; };
    this.renderer.domElement.addEventListener('pointerdown', skip, { once: true });
  }

  /* ---------- Coureurs ---------- */
  setRunners(list) { // [{id,name,color,player,ghost,lane}]
    for (const [, r] of this.runners) this.scene.remove(r.obj);
    this.runners.clear();
    // grille de départ : toi sur la ligne au centre, les autres en rangées de 3 en quinconce devant toi ; la grille s'étire en 40 m
    const SLOTS = []; for (let row = 0; SLOTS.length < list.length + 3; row++) (row % 2 ? [-0.6, 0.6] : [0, -1.2, 1.2]).forEach(l => SLOTS.push([row * 1.8, l]));
    let slot = 1;
    list.forEach((def, k) => {
      const gs = def.player ? SLOTS[0] : def.ghost ? [0, 0.9] : SLOTS[slot++] || [0, 0];
      const obj = makeRunner(def.color || '#ccc', { ghost: def.ghost, gear: def.gear, bike: !!this.opts.bike, peint: this.peint, voyage: this.peint && !!def.player });
      if ((this.night || this.nightP) && !def.ghost && !(def.gear && def.gear.lamp)) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.05), new THREE.MeshBasicMaterial({ color: 0xb9ae7c })); l.position.set(0, 1.72, 0.15); obj.add(l); } // frontale (teinte retenue : pas de halo aveuglant)
      const LANES = [-0.7, 0.7, -1.15, 1.15, -0.4, 0.4]; const lane = def.lane != null ? def.lane : (def.player ? 0 : LANES[(k - 1 + LANES.length) % LANES.length]);
      let label = null;
      if (!def.player) { label = def.nem ? textSprite(def.name, { size: 46, scale: 0.9, color: '#ffd0d0', bg: 'rgba(120,16,24,.85)' }) : textSprite(def.name, { size: 44, scale: 0.75, color: def.ghost ? '#ddd' : '#fff' }); label.position.y = 2.25; obj.add(label); }
      if (def.nem) { const ar = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 4), new THREE.MeshBasicMaterial({ color: 0xff4d5e })); ar.rotation.x = Math.PI; ar.position.y = 2.95; ar.userData.bob = true; obj.add(ar); obj.userData.nemArrow = ar; } // flèche rouge au-dessus de ta némésis
      if (this.hq && !def.ghost) obj.traverse(o => { if (o.isMesh) o.castShadow = true; });
      this.scene.add(obj);
      this.runners.set(def.id, { def, obj, label, lane, d: 0, v: 0, shown: 0, grid: gs[0], gridLane: gs[1] });
    });
  }
  // appelé par le jeu (≈4 fois par seconde) : distance et vitesse de chaque coureur
  update(states, focusId) {
    const now = performance.now();
    for (const s of states) { const r = this.runners.get(s.id); if (!r) continue; if (Math.abs(s.d - r.shown) > 80) r.shown = s.d; r.d = s.d; r.v = s.v || 0; r.t = now; r.paused = !!s.paused; }
    if (focusId) this.focus = focusId;
  }
  frame() {
    const now = performance.now(), raw = (now - this.last) / 1000, dt = Math.min(0.1, raw); this.last = now;
    if (!this.P) return; // la carte se construit encore (écran de chargement)
    if (this.waterM) { const o = this.waterM.normalMap.offset; o.x += dt * 0.006; o.y += dt * 0.004; } // l'eau bouge doucement
    // qualité adaptative : si l'appareil peine (moins de ~35 images/s), on réduit la résolution de rendu
    if (raw < 0.5) { this.fN = (this.fN || 0) + 1; this.fS = (this.fS || 0) + raw; }
    if (this.fN >= 90 || this.fS > 3) {
      const avg = this.fS / this.fN, pr = this.renderer.getPixelRatio(); this.fN = 0; this.fS = 0;
      if (avg > 0.029 && this.post) { const lv = this.post.level === 'haute' ? 'moyenne' : 'basse'; this.post = lv === 'basse' ? null : setupPost(this, lv); this.fxLevel = lv; }
      else if (avg > 0.029 && pr > 1) { this.renderer.setPixelRatio(Math.max(1, pr - 0.5)); this.resize(); this.lowQ = true; }
      else if (avg > 0.031 && this.renderer.shadowMap.enabled) { this.renderer.shadowMap.enabled = false; this.scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); }); this.lowQ = true; }
    }
    if (!this.P) { this.renderer.render(this.scene, this.camera); return; }
    let focus = null; const slow = this.finT0 != null && now - this.finT0 < this.finDur, dtA = slow ? dt * 0.35 : dt; // arrivée au ralenti
    for (const [id, r] of this.runners) {
      // extrapolation douce entre deux mises à jour
      const target = r.d + (r.paused ? 0 : r.v / 3.6 * Math.min(0.6, (now - (r.t || now)) / 1000));
      r.shown += (target - r.shown) * Math.min(1, dt * 6);
      const gk = Math.max(0, 1 - Math.max(0, r.shown) / 40), d = r.shown + (r.grid || 0) * gk, p = this.at(Math.max(-12, d)), LK = this.laneK || 1, lat = this.trackLane ? (r.def.player ? 1.22 : r.lane - 0.4) : r.lane * LK + ((r.gridLane ?? r.lane) - r.lane * LK) * gk;
      r.obj.position.set(p.x + Math.cos(p.h) * lat, p.y + (this.P.loop ? 0.28 : 0), p.z - Math.sin(p.h) * lat);
      r.obj.rotation.y = p.h;
      const u = r.obj.userData, v = r.v;
      if (u.bike) { // pédalage : jambes en rond, roues qui tournent
        u.phase += dt * (v > 1 ? 1.45 : 0) * Math.PI * 2; const s2 = Math.sin(u.phase), c2 = Math.cos(u.phase);
        u.legs[0].hip.rotation.x = -1.05 + s2 * 0.45; u.legs[1].hip.rotation.x = -1.05 - s2 * 0.45;
        u.legs[0].knee.rotation.x = 1.25 + c2 * 0.45; u.legs[1].knee.rotation.x = 1.25 - c2 * 0.45;
        for (const wh of u.bike.wheels) wh.rotation.x -= v / 3.6 / 0.33 * dt;
        if (id === this.focus) focus = r;
        continue;
      }
      // foulée : courbes d'angles mesurées en biomécanique (hanche, genou, cheville, bassin, buste, bras), course ou marche
      const run = v >= 6.3, cad = v > 0.5 ? (run ? 1.35 + v * 0.018 : 0.78 + v * 0.05) : 0; // foulées (2 pas) par seconde
      u.phase = (u.phase + dtA * cad) % 1; u.k = (u.k ?? 0) + ((v > 0.5 ? 1 : 0) - (u.k ?? 0)) * Math.min(1, dtA * 4); // fondu à l'arrêt
      const g2 = gait(u.phase, run, Math.min(1, Math.max(0, (v - 6) / 10))), K = u.k;
      for (let L = 0; L < 2; L++) { const q = g2.legs[L]; u.legs[L].hip.rotation.x = q[0] * K; u.legs[L].knee.rotation.x = q[1] * K + 0.06; if (u.legs[L].ankle) u.legs[L].ankle.rotation.x = q[2] * K; }
      u.arms[0].rotation.x = g2.arm * K; u.arms[1].rotation.x = -g2.arm * K;
      for (const a of u.arms) if (a.userData.elbow) a.userData.elbow.rotation.x = -(run ? 1.45 : 0.45) - g2.elb * K;
      if (u.torso) { u.torso.rotation.y = g2.twist * K; u.torso.rotation.x = (run ? 0.1 + 0.08 * Math.min(1, v / 18) : 0.04) * K; }
      if (u.hips) u.hips.rotation.y = -g2.pelv * K;
      u.lastBob = g2.bob * K; r.obj.position.y += g2.bob * K; r.obj.position.x += Math.cos(p.h) * g2.sway * K; r.obj.position.z -= Math.sin(p.h) * g2.sway * K;
      if (id === this.focus) focus = r;
    }
    if (focus) {
      const CM = [[6.5, 2.7, 14, 1.1], [13, 5.5, 22, 0.6], [3.2, 1.9, 18, 1.4]][this.camMode || 0]; // proche, large, épaule
      const d = focus.shown, back = this.at(d - CM[0]), ahead = this.at(d + CM[2]);
      const tp = new THREE.Vector3(back.x, Math.max(back.y, this.at(d).y) + CM[1], back.z), tl = new THREE.Vector3(ahead.x, ahead.y + CM[3], ahead.z);
      if (this.P.loop) { tp.y += 0.28; tl.y += 0.28; }
      if (!this.camInit) { this.camPos.copy(tp); this.camLook.copy(tl); this.camInit = true; }
      this.camPos.lerp(tp, Math.min(1, dt * 3)); this.camLook.lerp(tl, Math.min(1, dt * 3));
      if (this.introT0 != null) {
        const t = (now - this.introT0) / this.introDur, B = this.box;
        if (t >= 1) { this.introT0 = null; this.scene.fog = this.fogSave; this.camPos.copy(tp); this.camLook.copy(tl); }
        else {
          const ang = this.introA + Math.min(t, 0.6) * 1.1, Rr = B.R * 0.95 + 25, hgt = B.R * 0.6 + 22 + B.ymax;
          const ov = new THREE.Vector3(B.cx + Math.cos(ang) * Rr, hgt, B.cz + Math.sin(ang) * Rr), ol = new THREE.Vector3(B.cx, B.ymax * 0.3, B.cz);
          const e = t < 0.55 ? 0 : (u => u * u * (3 - 2 * u))((t - 0.55) / 0.45);
          this.camPos.copy(ov.lerp(tp, e)); this.camLook.copy(ol.lerp(tl, e));
          if (e > 0.7 && this.fogSave) this.scene.fog = this.fogSave;
        }
      }
      if (slow) { // vue de côté, comme à la télé, qui tourne doucement autour de l'arrivée
        const p0 = this.at(d), k = (now - this.finT0) / this.finDur, a = p0.h + 0.15 - k * 0.85, rr = 6.5; // de côté, puis vers l'avant
        this.camPos.set(p0.x + Math.cos(a) * rr, p0.y + 1.7 + (this.P.loop ? 0.28 : 0), p0.z - Math.sin(a) * rr); this.camLook.set(p0.x, p0.y + 1.1 + (this.P.loop ? 0.28 : 0), p0.z);
      } else if (this.finT0 != null) this.finT0 = null;
      if (this.evening && this.zones) { // forêt ou éclaircie : l'ambiance suit le lieu, un peu en avance
        const Z = this.zones, f = x => { const k = Math.max(0, Math.min(this.P.n - 1, Math.round(x / STEP))); return Z.ZF[k] * (1 - Z.ZV[k]); }, t = Math.max(0, Math.min(1, (f(d) * 0.35 + f(d + 25) * 0.65 - 0.2) / 0.6));
        this.moodT = this.moodT == null || Math.abs(d - (this.moodD ?? d)) > 60 ? t : this.moodT + (t - this.moodT) * Math.min(1, dt * 0.7); this.moodD = d; applyMood(this, this.moodT); }
      if (this.nightOn) applyNight(this, dt, d);
      // au départ : caméra plus haute et plus reculée pour voir toute la grille
      this.camera.position.copy(this.camPos);
      if (!slow && this.introT0 == null && d < 40) this.camera.position.y += (1 - Math.max(0, d) / 40) * 2.4;
      this.camera.lookAt(this.camLook);
      if (this.peint && !this.P.loop && this.course && (this.nightOn || !this.course.nightFall)) { const p0 = this.at(d), p1 = this.at(d + 300), az = Math.atan2(p1.x - p0.x, p1.z - p0.z) - (this.sunOff || 0.3);
        if (this.sunAz == null) this.sunAz = az; this.sunAz += Math.atan2(Math.sin(az - this.sunAz), Math.cos(az - this.sunAz)) * Math.min(1, dt * (this.evening ? 0.3 : 0.08)); // le soleil reste devant, un peu à droite
        const el = this.sunEl || 0.15; this.sunDir.set(Math.sin(this.sunAz) * Math.cos(el), Math.sin(el), Math.cos(this.sunAz) * Math.cos(el)); if (this.skyU) this.skyU.sd.value.copy(this.sunDir); if (this.sunSpr) this.sunSpr.position.copy(this.sunDir).multiplyScalar(420); }
      if (this.sun && this.sun.castShadow) { const hp = this.at(d + 10); this.sun.target.position.set(hp.x, hp.y, hp.z); this.sun.position.set(hp.x + this.sunDir.x * 150, hp.y + this.sunDir.y * 150, hp.z + this.sunDir.z * 150); } // la carte d'ombres suit le coureur
      if (this.lamp) { const hp = this.at(d), ah = this.at(d + 14); this.lamp.position.set(hp.x, hp.y + 2.2, hp.z); this.lamp.target.position.set(ah.x, ah.y, ah.z); }
      if (!this.P.loop) { // morceaux : seulement ceux devant la caméra et avant la fin de la brume ; détails et arbres complets seulement tout près
        const ff = (this.scene.fog ? this.scene.fog.far : 240) + 40;
        for (const c of this.chunks) { const u = c.userData; c.visible = u.d1 > d - 60 && u.d0 < d + ff; if (!c.visible) continue;
          const nr = u.d1 > d - 40 && u.d0 < d + 130, dt2 = u.d1 > d - 30 && u.d0 < d + 90, key = (nr ? 1 : 0) + (dt2 ? 2 : 0);
          if (u.lodKey === key) continue; u.lodKey = key;
          for (const o of c.children) { const l = o.userData.lod; if (l === 'n') o.visible = nr; else if (l === 'f') o.visible = !nr; else if (l === 'd') o.visible = dt2; } } }
      const near = [...this.runners.values()].filter(r => r.label).map(r => [Math.abs(r.shown - d), r]).sort((a, b) => a[0] - b[0]);
      near.forEach(([gap, r], i) => { r.label.visible = r.def.nem ? gap < 300 : gap < 60 && i < 4 && d > 25; r.label.position.y = 2.25 + (i % 2) * 0.42; });
      { // étiquettes qui se chevauchent à l'écran : on garde la plus proche (la némésis passe toujours)
        const cam = this.camera, th = Math.tan(cam.fov * Math.PI / 360), boxes = [], v = this._lv || (this._lv = new THREE.Vector3());
        for (const [, r] of near.slice().sort((a, b) => (b[1].def.nem ? 1 : 0) - (a[1].def.nem ? 1 : 0))) { const L = r.label; if (!L.visible) continue;
          L.getWorldPosition(v); const dist = v.distanceTo(cam.position); v.project(cam); if (v.z > 1) continue;
          const hw = L.scale.x / 2 / (dist * th * cam.aspect), hh = L.scale.y / 2 / (dist * th);
          if (boxes.some(o => Math.abs(o[0] - v.x) < o[2] + hw && Math.abs(o[1] - v.y) < o[3] + hh)) { L.visible = false; continue; }
          boxes.push([v.x, v.y, hw, hh]); }
      }
      for (const r of this.runners.values()) { const a = r.obj.userData.nemArrow; if (a) { a.position.y = 2.95 + Math.sin(now / 260) * 0.12; a.scale.setScalar(1 + Math.min(2, Math.abs(r.shown - d) / 60)); } }
    }
    if (this.trains) for (const T of this.trains) { // petits trains et leur fumée
      T.a += T.v * dt; const tmp = new THREE.Vector3();
      T.cars.forEach((c, k) => { const a = T.a - k * 2.4 / Math.max(T.rx, T.rz), x = Math.cos(a) * T.rx, z = Math.sin(a) * T.rz; c.position.set(x, 0.14, z); c.rotation.y = Math.atan2(-Math.sin(a) * T.rx, Math.cos(a) * T.rz); });
      const ch = T.cars[0].userData.chim; ch.getWorldPosition(tmp);
      for (const s of T.smoke) { s.userData.t += dt * 0.45; if (s.userData.t >= 1) { s.userData.t -= 1; s.position.copy(tmp); s.position.y += 0.4; } const u = s.userData.t; s.position.y += dt * 1.6; s.scale.setScalar(0.5 + u * 2.2); s.material.opacity = 0.85 * (1 - u); }
    }
    if (this.spin) for (const s of this.spin) { s.o.rotation[s.ax] += s.v * dt; if (s.flick) s.flick.scale.y = 0.8 + Math.sin(now / 90 + s.v) * 0.2 + Math.random() * 0.1; if (s.cabs) for (const c of s.cabs) c.rotation.z = -s.o.rotation.z; }
    if (this.bulbs && !this.lowQ && (this.twk = (this.twk || 0) + dt) > 0.5) { this.twk = 0; this.tw = ((this.tw || 0) + 1) % 3; const im = this.bulbs, C = this.bulbCol, c = new THREE.Color(); for (let k = 0; k < C.length; k++) { c.copy(C[k]); if ((k >> 1) % 3 === this.tw) c.multiplyScalar(0.35); im.setColorAt(k, c); } im.instanceColor.needsUpdate = true; } // guirlandes qui clignotent
    if (this.snow) {
      if (this.lowQ) this.snow.visible = false;
      else { const a = this.snow.geometry.attributes.position, arr = a.array, t = now / 1000;
        if (this.rain) { for (let i = 0; i < arr.length; i += 6) { arr[i + 1] -= dt * 14; arr[i + 4] -= dt * 14; if (arr[i + 1] < 0) { arr[i + 1] += 18; arr[i + 4] += 18; } } }
        else for (let i = 0; i < arr.length; i += 3) { arr[i + 1] -= dt * 1.4; arr[i] += Math.sin(t + i) * dt * 0.25; if (arr[i + 1] < 0) arr[i + 1] += 18; }
        a.needsUpdate = true; this.snow.position.set(this.camera.position.x, this.camera.position.y - 8, this.camera.position.z); }
    }
    if (this.skyG) { this.skyG.position.copy(this.camera.position); if (this.clouds) for (const c of this.clouds) { c.userData.a += dt * 0.004; c.position.x = Math.cos(c.userData.a) * c.userData.d; c.position.z = Math.sin(c.userData.a) * c.userData.d; } }
    if (focus && this.course && this.course.D && (this.P.loop || this.course.nightFall)) this.lightProg(focus.shown / this.course.D);
    if (this.hq && this.sun && focus) { const p = focus.obj.position; this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(this.sunDir, 150); }
    if (this.fxTime) this.fxTime.value = now / 1000;
    if (this.evening) forestWind(dt); lifeFrame(this, dtA); crowdFrame(this, dt);
    if (this.trackFans && focus) safeFx(() => { const p = this.at(focus.shown); trackFrame(this, now / 1000, p.x, p.z); });
    if (this.post && this.evening) this.post.setMist(this.mist || 0, this.sunDir, this.camera);
    if (this.post) this.post.render(); else this.renderer.render(this.scene, this.camera);
    if (this.onFrame) try { this.onFrame(this.renderer.domElement); } catch (e) {} // diffusion vers le projecteur : l'image vient d'être dessinée
  }
  dispose() {
    this.running = false; cancelAnimationFrame(this.raf); this.ro.disconnect();
    // libère la mémoire graphique (important sur iPad après plusieurs courses)
    try { this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); }); } catch (e) {}
    this.renderer.dispose(); try { this.renderer.forceContextLoss(); } catch (e) {} this.renderer.domElement.remove();
  }
}
window.World3D = World3D;
window.dispatchEvent(new Event('world3d-ready'));
