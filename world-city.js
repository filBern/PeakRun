// Ville pour les courses sur route : rue fermée à la circulation, trottoirs, immeubles, voitures stationnées,
// lampadaires, arbres d'alignement, parcs, rues transversales barrées, barrières et horizon urbain.
// Même style que la forêt : formes simples, ombrage peint en aplats, couleurs chaudes.
import * as THREE from './three.module.min.js';

const TEX = {};
function tex(key, w, h, draw) {
  if (TEX[key]) return TEX[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return (TEX[key] = t);
}
// une travée de façade : un étage, une fenêtre (les géométries répètent la texture selon la taille de l'immeuble)
const texFacade = lit => tex('facade' + (lit ? 'L' : ''), 64, 64, (g, w, h) => {
  g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, w, h);
  if (!lit) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, h - 5, w, 5); }
  g.fillStyle = lit ? '#ffd9a0' : '#7d93ab'; g.fillRect(18, 14, 28, 32);
  if (!lit) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(20, 16, 9, 28); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(18, 14, 28, 3); g.fillStyle = '#ece7dd'; g.fillRect(15, 46, 34, 4); }
});
const texAsphalt = () => tex('asphalt', 256, 256, (g, w, h) => {
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
  let s = 7; const r = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) >>> 0) / 4294967296);
  for (let i = 0; i < 2600; i++) { const c = 120 + Math.floor(r() * 90); g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
});
const texPave = () => tex('pave', 128, 128, (g, w, h) => {
  g.fillStyle = '#e4e0d8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2;
  for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
});
export const ROAD_TEX = { asphalt: texAsphalt, pave: texPave };

// géométries et matériaux, créés une fois par monde
export function cityKit(toon, o) {
  const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
  // immeubles : trois gabarits, la façade se répète par étage (v) et par travée (u)
  const bld = (floors, bays) => { const g = box(1, 1, 1, 0, 0.5, 0), uv = g.attributes.uv, n = g.attributes.normal; for (let k = 0; k < uv.count; k++) { const vertical = Math.abs(n.getY(k)) < 0.5; uv.setXY(k, uv.getX(k) * (vertical ? bays : 0), uv.getY(k) * (vertical ? floors : 0)); } return g; };
  const lit = o.night ? 1 : o.dusk ? 0.35 : 0;
  const mFacade = toon({ color: 0xffffff, map: texFacade(false), emissive: lit ? 0xffd59a : 0x000000, emissiveMap: lit ? texFacade(true) : null, emissiveIntensity: lit });
  const carBody = box(1.8, 0.62, 4.3, 0, 0.62, 0), carCab = box(1.62, 0.58, 2.2, 0, 1.2, -0.15), carRoof = box(1.64, 0.06, 2.0, 0, 1.5, -0.15);
  const wheels = [1.35, -1.35].map(z => { const g = new THREE.CylinderGeometry(0.34, 0.34, 1.86, 12); g.rotateZ(Math.PI / 2); g.translate(0, 0.34, z); return g; });
  const lampPole = (() => { const g = new THREE.CylinderGeometry(0.07, 0.1, 6, 6); g.translate(0, 3, 0); return g; })(), lampArm = box(0.08, 0.08, 1.5, 0, 5.9, 0.7), lampHead = box(0.45, 0.18, 0.7, 0, 5.82, 1.35);
  const planter = box(1.3, 0.45, 1.3, 0, 0.22, 0), curb = box(0.28, 0.16, 1, 0, 0.08, 0), dash = box(0.16, 0.02, 3, 0, 0.035, 0), line = box(0.14, 0.02, 1, 0, 0.035, 0), zebra = box(0.6, 0.02, 3.2, 0, 0.036, 0);
  const awning = box(1, 0.12, 1, 0, 0, 0), roofCap = box(1.03, 0.4, 1.03, 0, 0.2, 0), acUnit = box(1.6, 0.9, 1.2, 0, 0.45, 0), tank = (() => { const g = new THREE.CylinderGeometry(0.9, 0.9, 1.8, 10); g.translate(0, 0.9, 0); return g; })();
  const barRail = box(0.05, 0.05, 2.3, 0, 1.05, 0), barLegs = box(0.05, 1.05, 0.05, 0, 0.52, 0), bench = box(0.5, 0.45, 1.8, 0, 0.23, 0);
  return {
    geo: { lo: bld(3, 6), mid: bld(6, 8), hi: bld(11, 9), carBody, carCab, carRoof, wheels, lampPole, lampArm, lampHead, planter, curb, dash, line, zebra, awning, roofCap, acUnit, tank, barRail, barLegs, bench },
    mat: { facade: mFacade, roof: toon({ color: 0xffffff }), paint: toon({ color: 0xffffff }), glass: toon({ color: 0x2c3946 }), tire: toon({ color: 0x1e1e1e }), metal: toon({ color: 0x3a3d40 }),
      lamp: new THREE.MeshBasicMaterial({ color: lit ? 0xffe2a8 : 0xe9e4d6 }), concrete: toon({ color: 0xd2cdc2 }), white: toon({ color: 0xf2f2ec }), planter: toon({ color: 0x9a8f7e }), bench: toon({ color: 0x8a5a3a }), barrier: toon({ color: 0xd8dde2 }) },
    col: {
      wall: [0xd8c39a, 0xc9774a, 0xeee6d2, 0x8a9bb0, 0xb5553c, 0xe3b48a, 0x9fae8c, 0xd9cbb5].map(c => new THREE.Color(c)),
      roof: [0x6f6a64, 0x8a5240, 0x5c6670, 0x7a7468].map(c => new THREE.Color(c)),
      car: [0xd94f3d, 0x3b6fb0, 0xe8e0cc, 0x2f8f8a, 0x8a8f96, 0xe8b54a, 0x26364a, 0xf2f2f0, 0x7a4a8a].map(c => new THREE.Color(c)),
      awning: [0xc8553d, 0x2f8f8a, 0xe8b54a, 0x3b6fb0, 0x6f8f4a].map(c => new THREE.Color(c))
    }
  };
}

// une portion de ville (points a à b du tracé)
export function cityChunk(K, c) {
  const { P, a, b, r, ZF, ZP, ZV, HW, STEP, D, groundY, inst, birches, leafC, LEAF, pick } = c, G = K.geo, M = K.mat;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const A = {}; const add = (k, m, col) => { (A[k] = A[k] || { m: [], c: [] }).m.push(m.clone()); if (col) A[k].c.push(col); };
  // pose un objet à (lat, avance dz) du point i, tourné de rot par rapport au sens de la course
  const put = (k, i, lat, dz, y, rot, sx, sy, sz, col) => { const h = P.h[i]; v.set(P.x[i] + Math.cos(h) * lat + Math.sin(h) * dz, y, P.z[i] - Math.sin(h) * lat + Math.cos(h) * dz); q.setFromAxisAngle(UP, h + rot); sc.set(sx, sy, sz); m4.compose(v, q, sc); add(k, m4, col); };
  const cross = i => { const d = i * STEP; return d > 160 && d < D - 160 && Math.floor(d / 110) !== Math.floor((d - STEP) / 110); }; // une rue transversale tous les 110 m
  const nearCross = i => { for (let k = -2; k <= 2; k++) if (cross(i + k)) return true; return false; };
  const pickC = L => L[Math.floor(r() * L.length)];
  const front = HW + 3.8; // façades alignées au bord du trottoir
  for (let i = a; i < b; i++) {
    const d = i * STEP, zd = ZF[i], zp = ZP[i], zv = ZV[i], y0 = P.y[i], gate = d < 260 || d > D - 260;
    // chaussée : marquage, bordures, passages piétons
    if (i % 3 === 0) put('dash', i, 0, 0, y0, 0, 1, 1, 1);
    for (const s of [-1, 1]) { put('line', i, s * (HW - 2.3), 0, y0, 0, 1, 1, STEP); put('curb', i, s * (HW + 0.14), 0, y0, 0, 1, 1, STEP); }
    if (cross(i)) for (let k = -4; k <= 4; k++) put('zebra', i, k * 1.05, -6, y0, 0, 1, 1, 1);
    // voitures stationnées le long du trottoir (pas près du départ, de l'arrivée ni des carrefours)
    if (i % 2 === 0 && !gate && !nearCross(i) && zp < 0.5) for (const s of [-1, 1]) if (r() < 0.62) {
      const col = pickC(K.col.car), lat = s * (HW - 1.15), y = groundY(i, lat) + 0.02, rot = s < 0 ? Math.PI : 0, dz = (r() - 0.5) * 1.2;
      put('carBody', i, lat, dz, y, rot, 1, 1, 1, col); put('carRoof', i, lat, dz, y, rot, 1, 1, 1, col); put('carCab', i, lat, dz, y, rot, 1, 1, 1); put('w0', i, lat, dz, y, rot, 1, 1, 1); put('w1', i, lat, dz, y, rot, 1, 1, 1);
    }
    // barrières le long de la rue au départ et à l'arrivée
    if (gate && i % 1 === 0) for (const s of [-1, 1]) { put('barRail', i, s * (HW + 0.35), 0, groundY(i, s * HW), 0, 1, 1, STEP / 2.3); put('barLegs', i, s * (HW + 0.35), 0, groundY(i, s * HW), 0, 1, 1, 1); }
    // lampadaires en quinconce, bras vers la rue
    if (i % 7 === 0) { const s = (i / 7) % 2 ? 1 : -1, lat = s * (HW + 0.7); put('lampPole', i, lat, 0, groundY(i, lat), s > 0 ? -Math.PI / 2 : Math.PI / 2, 1, 1, 1); put('lampArm', i, lat, 0, groundY(i, lat), s > 0 ? -Math.PI / 2 : Math.PI / 2, 1, 1, 1); put('lampHead', i, lat, 0, groundY(i, lat), s > 0 ? -Math.PI / 2 : Math.PI / 2, 1, 1, 1); }
    // arbres d'alignement dans des bacs (en ville) ; parc : arbres, pelouse et bancs
    if (i % 4 === 2 && zd > 0.5 && !nearCross(i)) for (const s of [-1, 1]) { const lat = s * (HW + 2.2); put('planter', i, lat, 0, groundY(i, lat), 0, 1, 1, 1); c.place(birches, i, lat, 0.2, 0.62, 0.72, r() * 6); leafC.push(pick(LEAF, r())); }
    if (zp > 0.5) {
      for (let k = 0; k < 3; k++) if (r() < 0.55) { const s = r() < 0.5 ? -1 : 1, lat = s * (front + 1 + Math.pow(r(), 1.3) * 40), s2 = 0.8 + r() * 0.6; c.place(birches, i, lat, 3, s2, s2 * (0.9 + r() * 0.3)); leafC.push(pick(LEAF, r())); }
      if (i % 6 === 0) for (const s of [-1, 1]) if (r() < 0.6) put('bench', i, s * (HW + 2.6), 0, groundY(i, s * (HW + 2.6)), 0, 1, 1, 1);
    }
  }
  // immeubles : un bloc après l'autre de chaque côté, avec les rues transversales comme trouées
  for (const s of [-1, 1]) {
    let i = a + Math.floor(r() * 3);
    while (i < b) {
      const zd = ZF[i], zp = ZP[i], zv = ZV[i];
      if (zp > 0.5 || cross(i) || cross(i + 1) || cross(i + 2)) { i += 3; continue; } // parc ou rue transversale : pas d'immeuble
      const len = 3 + Math.floor(r() * 3), mid = Math.min(b, i + Math.floor(len / 2)), L = len * STEP - 0.6, dep = 10 + r() * 8;
      const tall = zd > 0.5 ? r() : r() * 0.4, H = zv > 0.5 ? 9 + r() * 7 : tall > 0.75 ? 26 + r() * 18 : tall > 0.35 ? 14 + r() * 9 : 8 + r() * 5;
      const g = H > 24 ? 'hi' : H > 13 ? 'mid' : 'lo', lat = s * (front + dep / 2 + (r() < 0.25 ? r() * 2 : 0)), y = groundY(mid, lat) - 0.2, wc = pickC(K.col.wall).clone().multiplyScalar(0.92 + r() * 0.14);
      put(g, mid, lat, 0, y, 0, dep, H, L, wc); put('roofCap', mid, lat, 0, y + H - 0.05, 0, dep, 1, L, pickC(K.col.roof));
      if (r() < 0.55) put('acUnit', mid, lat + (r() - 0.5) * dep * 0.4, (r() - 0.5) * L * 0.4, y + H + 0.3, 0, 1, 1, 1);
      if (H > 14 && r() < 0.35) put('tank', mid, lat - s * dep * 0.2, (r() - 0.5) * L * 0.3, y + H + 0.3, 0, 1, 1, 1);
      if (H < 20 && r() < 0.5) put('awning', mid, s * (front + 1.0), 0, y + 3.0, 0, 2.0, 2, L * 0.6, pickC(K.col.awning)); // auvent de boutique au rez-de-chaussée
      i += len;
    }
  }
  const tag = { dash: 'd', line: 'd', zebra: 'd', curb: 'd', w0: 'd', w1: 'd', carRoof: 'd', acUnit: 'd', tank: 'd', bench: 'd', planter: 'd', awning: 'd', lampArm: 'd' };
  const geoOf = { w0: G.wheels[0], w1: G.wheels[1] }, matOf = { lo: M.facade, mid: M.facade, hi: M.facade, roofCap: M.roof, carBody: M.paint, carRoof: M.paint, carCab: M.glass, w0: M.tire, w1: M.tire, lampPole: M.metal, lampArm: M.metal, lampHead: M.lamp,
    planter: M.planter, curb: M.concrete, dash: M.white, line: M.white, zebra: M.white, awning: M.paint, acUnit: M.concrete, tank: M.concrete, barRail: M.barrier, barLegs: M.barrier, bench: M.bench };
  for (const k in A) inst(geoOf[k] || G[k], matOf[k], A[k].m, A[k].c.length ? A[k].c : null, 0, tag[k]);
}

// horizon urbain : silhouettes d'immeubles en couches de plus en plus pâles
export function skyline(S, hor, tint, seed, night) {
  for (const [R, h0, h1, tn, ro] of [[380, 10, 70, Math.min(0.85, tint + 0.45), -4], [320, 6, 45, Math.min(0.72, tint + 0.28), -3]]) {
    let s = (seed + R) >>> 0 || 1; const q = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296;
    const pos = [], idx = [], c = new THREE.Color(0x46505e).multiplyScalar(night ? 0.45 : 1).lerp(hor, tn); let a = 0;
    while (a < 6.283) {
      const w = 0.012 + q() * 0.03, top = h0 + Math.pow(q(), 1.6) * (h1 - h0), a1 = Math.min(6.283, a + w), k = pos.length / 3;
      pos.push(Math.cos(a) * R, -40, Math.sin(a) * R, Math.cos(a) * R, top, Math.sin(a) * R, Math.cos(a1) * R, top, Math.sin(a1) * R, Math.cos(a1) * R, -40, Math.sin(a1) * R);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3); a = a1 + (q() < 0.2 ? q() * 0.02 : 0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, depthWrite: false, depthTest: false, fog: false })); m.renderOrder = ro; m.frustumCulled = false; S.add(m);
  }
}
