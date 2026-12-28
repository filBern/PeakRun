// Style « couchant peint » : route côtière pavée, envahie d'herbe, entre deux parapets de pierre,
// poteaux électriques et fils, falaise couverte de lierre d'un côté, la mer et des îles dans la brume de l'autre.
// Formes simples, ombrage peint en aplats, lumière dorée de fin de journée et ombres longues.
import * as THREE from './three.module.min.js';

// Parapet modélisé (GLB, mur et couronnement d'un seul tenant). Chargé une seule fois ; tant qu'il n'est pas là,
// ou s'il est introuvable ou invalide, le décor garde les formes simples de coastKit().
const PARAPET_URL = './models/parapet.glb', PARAPET_W = 0.72, PARAPET_H = 1.02, PARAPET_MAX_TRI = 400;
let _parapet = null, _parapetGeo = null;
function loadParapet() {
  return _parapet || (_parapet = import('./fx/loaders/GLTFLoader.js')
    .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(new URL(PARAPET_URL, import.meta.url).href))
    .then(g => (_parapetGeo = fitParapet(g.scene)))
    .catch(e => { console.warn('parapet: simple shape kept', e && e.message); return null; }));
}
// met le modèle au gabarit du mur : longueur 1 selon z (étirée ensuite à la longueur du segment), pied à y = 0, centré
function fitParapet(root) {
  root.updateMatrixWorld(true); const gs = [];
  root.traverse(o => { if (!o.isMesh) return; const g = new THREE.BufferGeometry(), src = o.geometry; g.setAttribute('position', src.attributes.position.clone()); if (src.attributes.color) g.setAttribute('color', src.attributes.color.clone()); if (src.index) g.setIndex(src.index.clone()); g.applyMatrix4(o.matrixWorld); const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); gs.push(f); }); // facettes franches
  if (!gs.length) throw new Error('empty model');
  const geo = mergeGeo(gs), size = new THREE.Vector3(), mid = new THREE.Vector3(), tri = geo.attributes.position.count / 3;
  if (gs.every(g => g.attributes.color)) { const c = new Float32Array(tri * 9); let o = 0; for (const g of gs) { const a = g.attributes.color; for (let k = 0; k < a.count; k++) { c[o++] = a.getX(k); c[o++] = a.getY(k); c[o++] = a.getZ(k); } } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  if (tri > PARAPET_MAX_TRI) throw new Error('too many triangles: ' + tri);
  geo.computeBoundingBox(); geo.boundingBox.getSize(size);
  if (size.x > size.z) { geo.rotateY(Math.PI / 2); geo.computeBoundingBox(); geo.boundingBox.getSize(size); }
  if (!(size.x > 0 && size.y > 0 && size.z > 0)) throw new Error('flat model');
  geo.boundingBox.getCenter(mid); geo.translate(-mid.x, -geo.boundingBox.min.y, -mid.z); geo.scale(PARAPET_W / size.x, PARAPET_H / size.y, 1 / size.z);
  // pas de texture dans le modèle : la pierre (ou, s'il a ses propres couleurs, un simple grain de pinceau) peinte est projetée selon l'orientation de chaque facette
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let k = 0; k < p.count; k++) { const nx = Math.abs(n.getX(k)), ny = Math.abs(n.getY(k)), nz = Math.abs(n.getZ(k));
    uv[k * 2] = nz > nx && nz > ny ? p.getX(k) / 2.6 : p.getZ(k) * 1.6; uv[k * 2 + 1] = ny > nx && ny > nz ? p.getX(k) / 0.78 : p.getY(k) / 0.78; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.computeBoundingBox(); geo.computeBoundingSphere(); return geo;
}

const TEX = {};
function tex(key, w, h, draw) {
  if (TEX[key]) return TEX[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return (TEX[key] = t);
}
const rnd = seed => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; };
// pavés ronds, joints sombres, mousse et herbe entre les pierres
export const texCobble = () => tex('cobble', 512, 512, (g, w, h) => {
  const r = rnd(11); g.fillStyle = '#7f8462'; g.fillRect(0, 0, w, h); // joints : terre et mousse
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(92,120,60,.55)' : 'rgba(70,74,58,.5)'; g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 9, 0, 6.3); g.fill(); }
  const rows = 14, rh = h / rows;
  for (let y = 0; y < rows; y++) { let x = (y % 2) * 14 - 10; while (x < w + 20) {
    const sw = 26 + r() * 20, cx = x + sw / 2, cy = y * rh + rh / 2 + (r() - 0.5) * 4, rx = sw / 2 - 2.2, ry = rh / 2 - 2.4, base = 172 + r() * 22, tint = r();
    const col = (k, a = 1) => `rgba(${Math.round(base * k + 14 * tint)},${Math.round(base * k * 0.96)},${Math.round(base * k * 0.86)},${a})`;
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      g.fillStyle = col(0.84); g.beginPath(); g.ellipse(cx + ox + 1.2, cy + oy + 1.6, rx, ry, 0, 0, 6.3); g.fill(); // ombre portée de la pierre
      g.fillStyle = col(1); g.beginPath(); g.ellipse(cx + ox, cy + oy, rx, ry, (r() - 0.5) * 0.3, 0, 6.3); g.fill();
      g.fillStyle = col(1.07, 0.4); g.beginPath(); g.ellipse(cx + ox - rx * 0.25, cy + oy - ry * 0.3, rx * 0.5, ry * 0.4, 0, 0, 6.3); g.fill(); // reflet de lumière
    }
    x += sw + 1.5 + r() * 2.5; } }
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h; g.fillStyle = `rgba(${90 + r() * 30},${125 + r() * 30},${55 + r() * 20},.75)`; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + (r() - 0.5) * 16, y + (r() - 0.5) * 8, 2 + r() * 4, 0, 6.3); g.fill(); } } // touffes d'herbe dans les joints
});
// pierre des parapets : blocs irréguliers, chauds et un peu délavés
export const texStone = () => tex('stone', 256, 128, (g, w, h) => {
  const r = rnd(5); g.fillStyle = '#8f846f'; g.fillRect(0, 0, w, h);
  const rows = 4, rh = h / rows;
  for (let y = 0; y < rows; y++) { let x = (y % 2) * 22 - 20; while (x < w + 20) { const bw = 34 + r() * 30, c = 178 + r() * 40;
    g.fillStyle = `rgb(${c},${Math.round(c * 0.93)},${Math.round(c * 0.8)})`; g.fillRect(x + 1.5, y * rh + 1.5, bw - 3, rh - 3);
    g.fillStyle = 'rgba(255,240,215,.18)'; g.fillRect(x + 1.5, y * rh + 1.5, bw - 3, 4); x += bw; } }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(96,120,62,.35)'; g.beginPath(); g.arc(r() * w, h - r() * 30, 3 + r() * 7, 0, 6.3); g.fill(); } // mousse au pied
});
// grain de pinceau presque blanc, pour les modèles qui portent leurs propres couleurs
const texGrain = () => tex('grain', 256, 256, (g, w, h) => {
  const r = rnd(29); g.fillStyle = '#f4f1ec'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, l = 4 + r() * 13, a = r() * 3.14; g.fillStyle = r() < 0.5 ? `rgba(122,100,104,${0.04 + r() * 0.08})` : `rgba(255,255,250,${0.15 + r() * 0.3})`; // petites touches en tous sens (en long, la pierre ressemble à du bois)
    for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { g.beginPath(); g.ellipse(x + ox, y + oy, l, l * (0.45 + r() * 0.4), a, 0, 6.3); g.fill(); } }
});

export function coastKit(toon) {
  const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
  const stone = texStone();
  // parapet : un mur bas, la texture se répète le long du mur (u) selon sa longueur
  const wall = box(0.55, 0.78, 1, 0, 0.39, 0); { const uv = wall.attributes.uv, n = wall.attributes.normal; for (let k = 0; k < uv.count; k++) if (Math.abs(n.getX(k)) > 0.5) uv.setXY(k, uv.getX(k) * 1.6, uv.getY(k)); }
  // pierre de couronnement arrondie (créneau doux, comme sur les vieux parapets)
  const cap = (() => { const g = new THREE.CapsuleGeometry(0.29, 0.42, 3, 8); g.rotateX(Math.PI / 2); g.scale(1, 0.62, 1); g.translate(0, 0.16, 0); return g; })();
  const pole = (() => { const g = new THREE.CylinderGeometry(0.11, 0.15, 11, 7); g.translate(0, 5.5, 0); return g; })();
  const arm = box(2.3, 0.14, 0.14, 0, 10.2, 0), arm2 = box(1.5, 0.12, 0.12, 0, 9.4, 0);
  const insul = (() => { const gs = [-1, -0.35, 0.35, 1].map(x => { const g = new THREE.CylinderGeometry(0.05, 0.07, 0.22, 6); g.translate(x, 10.38, 0); return g; }); return mergeGeo(gs); })();
  const tuft = (() => { const gs = [[0, 0, 0.34], [0.1, 0.06, 0.26], [-0.09, -0.05, 0.28], [0.03, -0.1, 0.22]].map(([x, z, hh]) => { const g = new THREE.ConeGeometry(0.09, hh, 4); g.translate(x, hh / 2, z); return g; }); return mergeGeo(gs); })();
  const blob = (() => { const g = new THREE.IcosahedronGeometry(0.6, 1); g.translate(0, 0.35, 0); return g; })();
  const crag = (() => { const g = new THREE.DodecahedronGeometry(1, 0); g.scale(1.4, 1, 1.1); return g; })();
  const mats = {
    wall: toon({ color: 0xffffff, map: stone }), parapet: toon({ color: 0xffffff, vertexColors: true, map: texGrain() }), cap: toon({ color: 0xffffff }), pole: toon({ color: 0x5961ad }), arm: toon({ color: 0x4b5296 }), insul: toon({ color: 0xd8d3c6 }),
    tuft: toon({ color: 0xffffff }), ivy: toon({ color: 0xffffff }), crag: toon({ color: 0xffffff }),
    wire: new THREE.LineBasicMaterial({ color: 0x2b2230, transparent: true, opacity: 0.85 })
  };
  const C = L => L.map(c => new THREE.Color(c));
  const kit = { geo: { wall, cap, pole, arm, arm2, insul, tuft, blob, crag }, mat: mats,
    col: { cap: C([0xc9bfa6, 0xc0b599, 0xd2c8ae, 0xb8ad93]), tuft: C([0x7fa645, 0x8fb24e, 0x6e9a3c, 0x9cbc58, 0x5f8c36]), ivy: C([0x5d8f35, 0x6fa03e, 0x4f8030, 0x86ad4a]), crag: C([0x8f8a74, 0x857f6c, 0x99927c, 0x7c7866]) }, model: _parapetGeo, simple: [] };
  // modèle prêt plus tard : on remplace les murs déjà posés et on retire les pierres de couronnement séparées
  if (!kit.model) loadParapet().then(geo => { if (!geo) return; kit.model = geo; for (const [k, im] of kit.simple) { if (k === 'cap') { im.removeFromParent(); im.dispose(); } else { im.geometry = geo; if (geo.attributes.color) im.material = mats.parapet; im.computeBoundingSphere(); } } kit.simple.length = 0; });
  return kit;
}
function mergeGeo(gs) { // fusion simple de géométries non indexées
  const parts = gs.map(g => g.index ? g.toNonIndexed() : g), n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out;
}

// côté mer : +lat (à gauche de l'écran, le sens de la course), côté falaise : -lat
export function coastChunk(K, c) {
  const { P, a, b, r, HW, STEP, D, groundY, inst, birches, leafC, LEAF, pick, place, grp } = c, G = K.geo, M = K.mat;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const A = {}; const add = (k, m, col) => { (A[k] = A[k] || { m: [], c: [] }).m.push(m.clone()); if (col) A[k].c.push(col); };
  const put = (k, i, lat, dz, y, rot, sx, sy, sz, col) => { const h = P.h[i]; v.set(P.x[i] + Math.cos(h) * lat + Math.sin(h) * dz, y, P.z[i] - Math.sin(h) * lat + Math.cos(h) * dz); q.setFromAxisAngle(UP, h + rot); sc.set(sx, sy, sz); m4.compose(v, q, sc); add(k, m4, col); };
  const pickC = L => L[Math.floor(r() * L.length)];
  const WL = HW + 0.32; // axe des parapets
  const wire = [], tints = [0xffffff, 0xfff4e6, 0xf1ecec, 0xf8f3e2].map(c => new THREE.Color(c)), r2 = (i, s) => { const t = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return t - Math.floor(t); };
  for (let i = a; i < b; i++) {
    const d = i * STEP, y0 = P.y[i] - 0.05, gate = d < 220 || d > D - 220;
    // parapets et pierres de couronnement (ouverts au départ et à l'arrivée, où se tient le public)
    if (!gate) for (const s of [-1, 1]) {
      const dh = i < P.n - 1 ? Math.atan2(Math.sin(P.h[i + 1] - P.h[i]), Math.cos(P.h[i + 1] - P.h[i])) : 0;
      put('wall', i, s * WL, STEP / 2, y0, dh / 2 + (r2(i, s) < 0.5 ? Math.PI : 0), 1, 1, STEP + 0.12, tints[Math.floor(r2(i + 7, s) * 4)]); // retourné une fois sur deux, teinte légèrement variée : la répétition se voit moins
      for (let k = 0; k < 4; k++) put('cap', i, s * WL, k * STEP / 4 + 0.45, y0 + 0.78, (r() - 0.5) * 0.08, 1, 0.9 + r() * 0.25, 0.92 + r() * 0.12, pickC(K.col.cap));
      if (r() < 0.16) put('ivy', i, s * (WL + 0.05), r() * STEP, y0 + 0.72, r() * 6, 0.9 + r() * 0.8, 0.7 + r() * 0.5, 0.8 + r() * 0.6, pickC(K.col.ivy)); // herbes folles sur le mur
      if (r() < 0.22) put('ivy', i, s * (WL + 0.45), r() * STEP, y0 - 0.35, r() * 6, 0.8, 1.4 + r(), 0.5, pickC(K.col.ivy)); // lierre qui pend à l'extérieur
    }
    // herbe : bandes le long des parapets, touffes au milieu, plaques au hasard
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const sz = 0.9 + r() * 1.1; put('tuft', i, s * (HW - 0.05 - r() * 0.55), r() * STEP, y0 + 0.06, r() * 6, sz, sz * (0.8 + r() * 0.6), sz, pickC(K.col.tuft)); }
    for (let k = 0; k < 3; k++) { const sz = 0.7 + r() * 0.9; put('tuft', i, (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.5), r() * STEP, y0 + 0.06, r() * 6, sz, sz * 0.8, sz, pickC(K.col.tuft)); }
    if (r() < 0.35) { const lat = (r() - 0.5) * 2 * (HW - 1), dz = r() * STEP; for (let k = 0; k < 6; k++) { const sz = 0.6 + r() * 0.8; put('tuft', i, lat + (r() - 0.5) * 1.4, dz + (r() - 0.5) * 1.4, y0 + 0.06, r() * 6, sz, sz * 0.7, sz, pickC(K.col.tuft)); } }
    // poteaux électriques côté mer, tous les 36 m, et leurs fils jusqu'au poteau suivant
    if (i % 9 === 0 && !gate) {
      const lat = WL + 1.1, base = y0 - 2.4;
      put('pole', i, lat, 0, base, 0, 1, 1, 1); put('arm', i, lat, 0, base, 0, 1, 1, 1); put('arm2', i, lat, 0, base, 0, 1, 1, 1); put('insul', i, lat, 0, base, 0, 1, 1, 1);
      if (r() < 0.45) for (let k = 0; k < 3; k++) put('ivy', i, lat, (r() - 0.5) * 0.3, base + 3 + k * 1.3 + r(), r() * 6, 0.55, 0.9, 0.55, pickC(K.col.ivy)); // lierre qui grimpe au poteau
      const j = i + 9; if (j < P.n && j * STEP < D - 220) {
        for (const off of [-1, -0.35, 0.35, 1]) {
          const end = (ii, o) => { const h = P.h[ii], L = lat + o; return new THREE.Vector3(P.x[ii] + Math.cos(h) * L, P.y[ii] - 0.05 - 2.4 + 10.5, P.z[ii] - Math.sin(h) * L); }; // fil accroché à l'isolateur (le bras est en travers de la route)
          const p0 = end(i, off), p1 = end(j, off), N = 12;
          for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N, sag = t => 4 * t * (1 - t) * 1.1; const a0 = p0.clone().lerp(p1, t0), a1 = p0.clone().lerp(p1, t1); a0.y -= sag(t0); a1.y -= sag(t1); wire.push(a0.x, a0.y, a0.z, a1.x, a1.y, a1.z); }
        }
      }
    }
    // falaise couverte de verdure côté terre ; quelques arbres et buissons en contrebas côté mer
    if (r() < 0.8) { const lat = -(WL + 1.2 + Math.pow(r(), 1.5) * 28), s2 = 0.9 + r() * 0.9; put('ivy', i, lat, r() * STEP, groundY(i, lat) - 0.2, r() * 6, s2 * 2.2, s2 * 1.6, s2 * 2.2, pickC(K.col.ivy)); }
    if (r() < 0.12) { const lat = -(WL + 6 + r() * 24); put('crag', i, lat, r() * STEP, groundY(i, lat) + 0.6, r() * 6, 1.5 + r() * 2.5, 1.2 + r() * 2.5, 1.5 + r() * 2, pickC(K.col.crag)); }
    if (r() < 0.35) { const lat = -(WL + 4 + r() * 30), s2 = 0.8 + r() * 0.6; place(birches, i, lat, 2, s2, s2 * (0.9 + r() * 0.3)); leafC.push(pick(LEAF, r())); }
    if (r() < 0.18) { const lat = WL + 4 + r() * 20, s2 = 0.7 + r() * 0.5; place(birches, i, lat, 2, s2, s2); leafC.push(pick(LEAF, r())); }
  }
  const geoOf = { wall: G.wall, cap: G.cap, pole: G.pole, arm: G.arm, arm2: G.arm2, insul: G.insul, tuft: G.tuft, ivy: G.blob, crag: G.crag };
  const matOf = { wall: M.wall, cap: M.cap, pole: M.pole, arm: M.arm, arm2: M.arm, insul: M.insul, tuft: M.tuft, ivy: M.ivy, crag: M.crag };
  const tag = { cap: 'n', tuft: 'd', insul: 'd' };
  for (const k in A) {
    if (k === 'cap' && K.model) continue; // déjà compris dans le modèle
    const n0 = grp.children.length; inst(k === 'wall' && K.model ? K.model : geoOf[k], k === 'wall' && K.model && K.model.attributes.color ? M.parapet : matOf[k], A[k].m, A[k].c.length ? A[k].c : null, 0, tag[k], true);
    if (!K.model && (k === 'wall' || k === 'cap') && grp.children[n0]) K.simple.push([k, grp.children[n0]]);
  }
  if (wire.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const L = new THREE.LineSegments(g, M.wire); grp.add(L); }
}

// horizon de mer : îles et caps en couches de plus en plus pâles dans la brume dorée
export function isles(S, hor, seed) {
  for (const [R, h0, h1, tn, ro] of [[400, 8, 60, 0.62, -4], [340, 4, 34, 0.42, -3]]) {
    const q = rnd(seed + R), pos = [], idx = [], col = new THREE.Color(0x6f6a8c).lerp(hor, tn); let ang = 0;
    while (ang < 6.283) {
      if (q() < 0.35) { ang += 0.05 + q() * 0.25; continue; } // la mer entre les îles
      const w = 0.08 + q() * 0.28, top = h0 + Math.pow(q(), 1.4) * (h1 - h0), n = 9;
      for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, f = t => Math.pow(Math.sin(t * Math.PI), 0.7) * (0.85 + 0.15 * Math.sin(t * 17 + R)), a0 = ang + w * t0, a1 = ang + w * t1, b0 = pos.length / 3;
        pos.push(Math.cos(a0) * R, -30, Math.sin(a0) * R, Math.cos(a0) * R, top * f(t0), Math.sin(a0) * R, Math.cos(a1) * R, top * f(t1), Math.sin(a1) * R, Math.cos(a1) * R, -30, Math.sin(a1) * R);
        idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); }
      ang += w + 0.02;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, depthWrite: false, depthTest: false, fog: false })); m.renderOrder = ro; m.frustumCulled = false; S.add(m);
  }
}
