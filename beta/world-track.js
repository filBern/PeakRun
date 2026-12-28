// Stade d'athlétisme : piste réglementaire de 400 m (8 couloirs de 1,22 m, lignes droites de 84,39 m, virages de 36,5 m),
// pelouse centrale avec saut en hauteur, saut en longueur et cage de lancer, tribune couverte, gradins, projecteurs et tableau.
// On court dans le sens inverse des aiguilles d'une montre (virages à gauche) ; l'arrivée est au bout de la ligne droite principale.
import * as THREE from './three.module.min.js';

export const TRK = { R0: 36.5, L: 84.39, LW: 1.22, N: 8 };
const OUT = TRK.R0 + TRK.N * TRK.LW; // bord extérieur du couloir 8

// point de la piste à la distance radiale R ; u de 0 à 4 : virage 1, ligne opposée, virage 2, ligne d'arrivée
export function stad(u, R) {
  const L = TRK.L, k = ((Math.floor(u) % 4) + 4) % 4, f = u - Math.floor(u);
  if (k === 0) { const a = Math.PI * (1 - f); return [R * Math.cos(a), L / 2 + R * Math.sin(a)]; }
  if (k === 1) return [R, L / 2 - L * f];
  if (k === 2) { const a = -Math.PI * f; return [R * Math.cos(a), -L / 2 + R * Math.sin(a)]; }
  return [-R, -L / 2 + L * f];
}
function uAt(a, R) { // distance parcourue à ce rayon → u
  const B = Math.PI * R, L = TRK.L, P = 2 * (B + L); a = ((a % P) + P) % P;
  if (a < B) return a / B; a -= B; if (a < L) return 1 + a / L; a -= L; if (a < B) return 2 + a / B; return 3 + (a - B) / L;
}

const TEX = {};
function ctex(key, w, h, draw, rep) {
  if (TEX[key]) return TEX[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return (TEX[key] = t);
}
const grain = (g, w, h, base, cols, n, seed) => { let s = seed; const r = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296;
  g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.35 + r() * 0.4; g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5); } g.globalAlpha = 1; };
const tartanTex = () => ctex('tartan', 256, 256, (g, w, h) => grain(g, w, h, '#e0623f', ['#cc5535', '#ef7856', '#c24c2e', '#f48a68'], 5200, 41), true);
const turfTex = () => ctex('turf', 64, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#5f9a3e' : '#6aa847'; g.fillRect(0, i * h / 8, w, h / 8); } }, true);
const sandTex = () => ctex('sand', 128, 128, (g, w, h) => grain(g, w, h, '#e2c68e', ['#cfb27a', '#efd8a6', '#c4a46a'], 2200, 7), true);
function numTex(k) {
  return ctex('lane' + k, 128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 104px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(k), w / 2, h / 2 + 6); });
}
function boardTex(night) {
  return ctex('board' + (night ? 'n' : 'd'), 512, 210, (g, w, h) => {
    g.fillStyle = '#0d1418'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb42e'; g.font = 'bold 78px sans-serif'; g.textAlign = 'center'; g.fillText('PEAKRUN', w / 2, 92);
    g.fillStyle = '#e8f1f5'; g.font = 'bold 44px sans-serif'; g.fillText('400 m', w / 2, 160);
    g.fillStyle = 'rgba(255,180,46,.25)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1, h);
  });
}

// le tracé : centre du couloir 2 (les coureurs s'étalent des couloirs 1 à 3), échantillonné tous les mètres
export function trackPath(n) {
  const Rp = TRK.R0 + 1.5 * TRK.LW, Pp = 2 * (Math.PI * Rp + TRK.L);
  const P = { x: new Float32Array(n), y: new Float32Array(n).fill(-0.27), z: new Float32Array(n), h: new Float32Array(n), n, loop: true, track: true };
  for (let i = 0; i < n; i++) { const [x, z] = stad(uAt(i / n * Pp, Rp), Rp); P.x[i] = x; P.z[i] = z; }
  for (let i = 0; i < n; i++) { const a = (i + 1) % n, b = (i - 1 + n) % n; P.h[i] = Math.atan2(P.x[a] - P.x[b], P.z[a] - P.z[b]); }
  return P;
}

export function buildTrack(world, W, { toon, textSprite }) {
  const night = world.night || world.nightP, win = world.winter, r = (s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296)(400);
  const L = TRK.L, R0 = TRK.R0, LW = TRK.LW, FEN = OUT + 1.6;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const put = (arr, x, y, z, rot = 0, sx = 1, sy = sx, sz = sx) => { v.set(x, y, z); q.setFromAxisAngle(up, rot); s3.set(sx, sy, sz); m4.compose(v, q, s3); arr.push(m4.clone()); };
  const inst = (geo, mtl, arr, colors) => { if (!arr.length) return null; const im = new THREE.InstancedMesh(geo, mtl, arr.length); arr.forEach((m, k) => { im.setMatrixAt(k, m); if (colors) im.setColorAt(k, colors[k]); }); im.computeBoundingSphere(); W.add(im); return im; };
  const box = (w, h, d, c, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? toon({ color: c }) : c); m.position.set(x, y, z); m.rotation.y = ry; W.add(m); return m; };
  // anneau plat entre deux rayons (piste, lignes, bordure)
  const strip = (R1, R2, y, mtl, segB = 72) => {
    const U = []; for (let k = 0; k < 4; k++) { const m = k % 2 ? 2 : segB; for (let j = 0; j < m; j++) U.push(k + j / m); } U.push(4);
    const pos = [], nor = [], uv = [], idx = [];
    U.forEach((u, i) => { const a = stad(u, R1), b = stad(u, R2); pos.push(a[0], y, a[1], b[0], y, b[1]); nor.push(0, 1, 0, 0, 1, 0); uv.push(a[0] / 5, a[1] / 5, b[0] / 5, b[1] / 5); if (i) { const o = (i - 1) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mtl); m.userData.ground = true; W.add(m); return m;
  };
  const flat = (geo, mtl, x, y, z) => { geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mtl); m.position.set(x, y, z); m.userData.ground = true; W.add(m); return m; };

  // sol autour du stade, pelouse centrale tondue en bandes
  { const t = turfTex().clone(); t.needsUpdate = true; t.repeat.set(1, 1);
    flat(new THREE.PlaneGeometry(1400, 1400), toon({ color: win ? 0xe4ebf1 : 0x6b9a48 }), 0, -0.02, 0);
    const sh = new THREE.Shape(); for (let k = 0; k <= 288; k++) { const [x, z] = stad(k / 72, R0 - 0.05); k ? sh.lineTo(x, -z) : sh.moveTo(x, -z); }
    const g = new THREE.ShapeGeometry(sh, 4), pz = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pz.count; i++) uv.setXY(i, pz.getX(i) / 60, pz.getY(i) / 24);
    const tt = turfTex().clone(); tt.needsUpdate = true; flat(g, toon({ color: 0xffffff, map: tt }), 0, 0.004, 0); }
  // piste en tartan, plage d'élan autour, bordure intérieure blanche, lignes de couloirs
  const tart = tartanTex().clone(); tart.needsUpdate = true; const tartM = world.tartM = toon({ color: 0xffffff, map: tart, side: THREE.DoubleSide });
  strip(R0, FEN, 0.01, tartM);
  strip(FEN, FEN + 3.5, 0.008, toon({ color: 0x9aa3a8, side: THREE.DoubleSide })); // allée de béton devant les gradins
  const white = toon({ color: 0xf4f6f6, side: THREE.DoubleSide });
  strip(R0 - 0.12, R0 + 0.02, 0.055, white); // bordure (lisse) intérieure
  for (let k = 1; k <= TRK.N; k++) strip(R0 + k * LW - 0.025, R0 + k * LW + 0.025, 0.016, white);
  // ligne d'arrivée et numéros de couloirs
  box(OUT - R0, 0.004, 0.1, white, -(R0 + OUT) / 2, 0.017, L / 2);
  for (let k = 1; k <= TRK.N; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: numTex(k), transparent: true, depthWrite: false, color: 0xf0f0f0 }));
    m.rotation.set(-Math.PI / 2, 0, Math.PI); m.position.set(-(R0 + (k - 0.5) * LW), 0.02, L / 2 - 2.2); W.add(m); }
  // haies rangées sur la pelouse le long de la ligne opposée
  { const hb = [], hl = [], g1 = new THREE.BoxGeometry(1.2, 0.08, 0.04), g2 = new THREE.BoxGeometry(0.04, 0.84, 0.04);
    for (let k = 0; k < 10; k++) { const z = -30 + k * 1.1, x = R0 - 2.2; put(hb, x, 0.84, z, Math.PI / 2); for (const dz of [-0.58, 0.58]) put(hl, x, 0.42, z + dz, 0); }
    inst(g1, toon({ color: 0xf2f2f2 }), hb); inst(g2, toon({ color: 0x2a2f33 }), hl); }

  // saut en hauteur dans le demi-cercle du virage 1 : aire en tartan, tapis, poteaux et barre
  { const g = new THREE.CircleGeometry(20, 48, Math.PI, Math.PI); flat(g, tartM, 0, 0.007, L / 2 + 2);
    box(6, 0.7, 4, 0x2d6cc0, 0, 0.36, L / 2 + 14); box(6.1, 0.06, 4.1, 0x24569c, 0, 0.73, L / 2 + 14);
    for (const sx of [-2.1, 2.1]) box(0.08, 2.4, 0.08, 0xdfe5e8, sx, 1.2, L / 2 + 11.8);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.1, 6), toon({ color: 0xf5c400 })); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.9, L / 2 + 11.8); W.add(bar); }
  // lancers dans le virage 2 : cercle de béton et cage en filet
  { const cz = -L / 2 - 12; flat(new THREE.CircleGeometry(1.35, 32), toon({ color: 0xb9bcbc }), 0, 0.012, cz);
    flat(new THREE.RingGeometry(1.25, 1.35, 32), white, 0, 0.016, cz);
    const net = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 6.5, 24, 1, true, Math.PI * 0.12, Math.PI * 1.76), new THREE.MeshLambertMaterial({ color: 0x20262a, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
    net.position.set(0, 3.25, cz); W.add(net);
    const pl = []; for (let k = 0; k < 9; k++) { const a = Math.PI * 0.12 + k / 8 * Math.PI * 1.76, x = Math.sin(a) * 4.2, z = cz + Math.cos(a) * 4.2; put(pl, x, 3.3, z); } inst(new THREE.CylinderGeometry(0.06, 0.06, 6.6, 6), toon({ color: 0x8a9298 }), pl);
    // secteur de chute : deux lignes blanches qui s'ouvrent vers la ligne d'arrivée
    for (const sgn of [-1, 1]) { const a = sgn * 0.3, len = 26, m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, len), white); m.position.set(Math.sin(a) * len / 2, 0.012, cz + 1.4 + Math.cos(a) * len / 2); m.rotation.y = a; W.add(m); } }
  // saut en longueur sur la pelouse, le long de la ligne opposée : piste d'élan et fosse de sable
  { const x = R0 - 7; box(1.22, 0.01, 40, tartM, x, 0.008, -8); box(0.2, 0.012, 1.22, white, x, 0.016, 12.2, Math.PI / 2);
    const s = sandTex().clone(); s.needsUpdate = true; box(3, 0.08, 9, toon({ color: 0xffffff, map: s }), x, 0.04, 17.5); box(3.3, 0.1, 9.3, 0xd4d8d6, x, 0.02, 17.5); }

  // barrière bleue rembourrée entre la piste et le public
  { const arr = [], seg = 2.2, Pf = 2 * (Math.PI * FEN + L), n = Math.round(Pf / seg);
    for (let i = 0; i < n; i++) { const [x, z] = stad(uAt((i + 0.5) / n * Pf, FEN), FEN), [x2, z2] = stad(uAt((i + 0.6) / n * Pf, FEN), FEN); put(arr, x, 0.5, z, Math.atan2(x2 - x, z2 - z), 1, 1, 1); }
    inst(new THREE.BoxGeometry(0.16, 1, Pf / n + 0.02), toon({ color: 0x1d4f8f }), arr);
    const top = []; arr.forEach(m => { const mm = m.clone(); mm.elements[13] = 1.02; top.push(mm); }); inst(new THREE.BoxGeometry(0.2, 0.06, Pf / n + 0.02), white, top); }

  // gradins : marches de béton, sièges de couleur, public assis (une partie se lève et applaudit)
  const seats = [], seatC = [], fans = [], fanC = [], heads = [], headC = [];
  const SKIN = [0xf1c9a5, 0xd9a47a, 0xa86e48, 0x7a4a2c, 0xf6dcc2], SHIRT = [0xe74c3c, 0x2e86de, 0xf1c40f, 0x27ae60, 0xffffff, 0x8e44ad, 0xe67e22, 0x1abc9c, 0x34495e, 0xff7aa8];
  const stand = (x0, dir, z0, z1, rows, rise, depth, y0, fill) => {
    const len = z1 - z0, cz = (z0 + z1) / 2, conc = toon({ color: 0xc9c6bf });
    for (let i = 0; i < rows; i++) { const x = x0 + dir * (i + 0.5) * depth, top = y0 + i * rise; box(depth, top, len, conc, x, top / 2, cz);
      for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.56) { const blk = Math.floor((z - z0) / 9) % 2, sx = x - dir * 0.05;
        put(seats, sx, top + 0.1, z, 0, 1); seatC.push(col.set(blk ? 0x2563a8 : 0x1e8ad6).clone());
        if (r() < fill) { const upr = r() < 0.14, h = upr ? 0.78 : 0.5; put(fans, sx, top + 0.12 + h / 2, z, 0, 1, h, 1); fanC.push(col.set(SHIRT[Math.floor(r() * SHIRT.length)]).clone());
          put(heads, sx, top + 0.24 + h, z); headC.push(col.set(SKIN[Math.floor(r() * SKIN.length)]).clone()); } } }
    return { back: x0 + dir * rows * depth, top: y0 + rows * rise };
  };
  const main = stand(-(FEN + 3.6), -1, -58, 58, 16, 0.45, 0.85, 0.6, 0.62);
  box(0.6, main.top + 2.2, 118, 0xb8b4ac, main.back - 0.3, (main.top + 2.2) / 2, 0); // mur du fond
  { const rf = box(12, 0.3, 120, 0xdfe4e7, main.back + 5.4, main.top + 5.6, 0); rf.rotation.z = -0.1; // toit en porte-à-faux
    for (let z = -56; z <= 56; z += 16) { box(0.4, main.top + 5.2, 0.4, 0x8d959b, main.back + 0.4, (main.top + 5.2) / 2, z); }
    const sg = textSprite('PEAKRUN', { size: 60, bg: '#1d4f8f', scale: 4 }); sg.position.set(main.back + 11, main.top + 4.4, 0); W.add(sg); }
  const back = stand(FEN + 3.6, 1, -42, 42, 9, 0.4, 0.8, 0.5, 0.48);
  { const pl = []; for (let z = -40; z <= 40; z += 8) put(pl, back.back + 0.15, back.top / 2 + 0.6, z); inst(new THREE.BoxGeometry(0.2, back.top + 1.2, 0.2), toon({ color: 0x8d959b }), pl); }
  const seatG = new THREE.BoxGeometry(0.42, 0.1, 0.42), fanG = new THREE.BoxGeometry(0.36, 1, 0.26), headG = new THREE.SphereGeometry(0.12, 8, 6);
  inst(seatG, toon({ color: 0xffffff }), seats, seatC); const fm = inst(fanG, toon({ color: 0xffffff }), fans, fanC); const hm = inst(headG, toon({ color: 0xffffff }), heads, headC);
  world.trackFans = { fm, hm, base: fans.map(m => m.clone()), hbase: heads.map(m => m.clone()), ph: fans.map(() => r() * 6.28), up: fans.map(() => r() < 0.18) };

  // talus gazonnés et arbres derrière les virages
  { const tr = [], cr = [], crC = [];
    for (const sgn of [-1, 1]) for (let k = 0; k < 34; k++) { const a = (k / 33 - 0.5) * Math.PI * 0.95, rr = FEN + 14 + r() * 18, x = Math.sin(a) * rr, z = sgn * (L / 2 + Math.cos(a) * rr), s = 0.8 + r() * 0.7;
      put(tr, x, 1.2 * s, z, 0, s); put(cr, x, 3.6 * s, z, r() * 6, s * (1.6 + r() * 0.6)); crC.push(col.set(win ? [0x5e7d66, 0x6f8a74][k % 2] : [0x4f8a3c, 0x6aa04a, 0x3f7a34][k % 3]).clone()); }
    inst(new THREE.CylinderGeometry(0.18, 0.25, 2.4, 6), toon({ color: 0x6b4a30 }), tr); inst(new THREE.IcosahedronGeometry(1, 1), toon({ color: 0xffffff }), cr, crC);
    for (const sgn of [-1, 1]) { const g = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); const m = new THREE.Mesh(g, toon({ color: win ? 0xdfe7ee : 0x5f9442 })); m.scale.set(70, 4, 22); m.position.set(0, -0.3, sgn * (L / 2 + FEN + 26)); m.userData.ground = true; W.add(m); } }

  // tableau d'affichage derrière le virage 2
  { const z = -(L / 2 + FEN + 9); box(23, 10, 0.8, 0x2a3136, 0, 9, z);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(21.5, 8.5), new THREE.MeshBasicMaterial({ map: boardTex(night), color: night ? 0xffffff : 0xd8d8d8 })); sc.position.set(0, 9, z + 0.42); W.add(sc);
    for (const sx of [-8, 8]) box(0.6, 4, 0.6, 0x5b646a, sx, 2, z); }
  // poteau de chronométrage à la ligne d'arrivée (côté pelouse) et cabine photo-finish en haut de la tribune
  { const x = -(R0 - 0.8); box(0.12, 2.2, 0.12, 0xdfe5e8, x, 1.1, L / 2); const clk = textSprite('0:00', { size: 64, bg: '#111', color: '#ff5a3c', scale: 0.9 }); clk.position.set(x, 2.6, L / 2); W.add(clk);
    box(3, 2.2, 3, 0xf2f2f2, main.back + 2, main.top + 1.1, L / 2); box(2.2, 0.9, 0.05, new THREE.MeshBasicMaterial({ color: 0x223344 }), main.back + 3.52, main.top + 1.4, L / 2, Math.PI / 2); }

  // projecteurs aux quatre coins (allumés le soir)
  { const glow = new THREE.MeshBasicMaterial({ color: night || world.dusk ? 0xfff6d8 : 0xdfe3e2 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (FEN + 16), z = sz * (L / 2 + 34), h = 34;
      (world.floods ??= []).push(new THREE.Vector3(x, h, z)); box(0.9, h, 0.9, 0x7d858b, x, h / 2, z); const hd = new THREE.Group(); hd.position.set(x, h + 1.5, z); hd.lookAt(0, 0, 0);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(7, 3.4, 0.5), toon({ color: 0x4a5258 })); hd.add(fr);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 0.1), glow); l.position.set(-2.55 + i * 1.7, -0.75 + j * 1.5, 0.3); hd.add(l); }
      W.add(hd); } }
  if (night || world.dusk) W.add(new THREE.HemisphereLight(0xfff4dc, 0x3a4a3a, night ? 1.5 : 0.6)); // le stade est éclairé : piste et pelouse bien visibles
  return { FEN };
}

// le public bouge un peu : quelques spectateurs debout se balancent et lèvent les bras quand on passe devant
export function trackFrame(world, t, px, pz) {
  const F = world.trackFans; if (!F || !F.fm) return;
  if ((world._tfT = (world._tfT || 0) + 1) % 3) return;
  const m = new THREE.Matrix4(), e = m.elements;
  for (let i = 0; i < F.base.length; i++) { if (!F.up[i]) continue;
    const b = F.base[i].elements, dx = b[12] - px, dz = b[14] - pz, near = dx * dx + dz * dz < 900 ? 1 : 0.35, j = Math.max(0, Math.sin(t * 6 + F.ph[i])) * 0.12 * near;
    m.copy(F.base[i]); e[13] += j; F.fm.setMatrixAt(i, m); m.copy(F.hbase[i]); e[13] += j; F.hm.setMatrixAt(i, m); }
  F.fm.instanceMatrix.needsUpdate = true; F.hm.instanceMatrix.needsUpdate = true;
}
