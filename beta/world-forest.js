// Style « couchant peint », sentiers : forêt profonde dans la brume turquoise et dorée (grands troncs à contre-jour, buissons
// cramoisis, arbres pâles, souches), entrecoupée d'éclaircies : prairies ouvertes, rangs de sapins élancés, haies, murets de pierre sèche et clôtures,
// ciel rose et mauve, montagnes bleues. Le feuillage est fait de petites touches plates toujours tournées vers la caméra,
// comme des coups de pinceau : silhouettes découpées, grandes masses de couleur. Tout est original et dessiné par le code.
import * as THREE from './three.module.min.js';
import { rnd } from './world-provence.js';

const TX = {}, WT = { value: 0 }; // temps du vent
export const forestWind = dt => { WT.value += dt; };
function tex(key, w, h, draw, wrap) {
  if (TX[key]) return TX[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return (TX[key] = t);
}
const hex = c => new THREE.Color(c), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- Touches de pinceau ---------- */
// masse de feuilles : presque un aplat, bord dentelé de petites feuilles
export const texBlob = () => tex('blob', 256, 256, g => {
  const r = rnd(4), leaf = (x, y, a, l) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.7, l, 0); g.quadraticCurveTo(0, l * 0.7, -l, 0); g.fill(); g.restore(); };
  g.fillStyle = '#f1f1ec'; g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * 6.283, q = 84 * (1 + 0.1 * Math.sin(a * 4 + 1) + 0.07 * Math.sin(a * 7)); g[k ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * q, 128 + Math.sin(a) * q); } g.fill();
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, q = (80 + r() * 26) * (1 + 0.1 * Math.sin(a * 4 + 1) + 0.07 * Math.sin(a * 7)); leaf(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, a + (r() - 0.5) * 2, 8 + r() * 9); }
  for (let i = 0; i < 34; i++) { g.fillStyle = r() < 0.5 ? '#ffffff' : '#dcdfd6'; const a = r() * 6.283, q = Math.sqrt(r()) * 74; leaf(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, r() * 3, 7 + r() * 8); }
});
// touffe de conifère : large, retombante, dents tournées vers le bas et l'extérieur
export const texFir = () => tex('fir', 256, 256, g => {
  const r = rnd(12); g.fillStyle = '#f1f1ec'; g.beginPath(); g.moveTo(128, 34); g.quadraticCurveTo(214, 86, 226, 158); g.lineTo(128, 186); g.lineTo(30, 158); g.quadraticCurveTo(42, 86, 128, 34); g.fill();
  for (let i = 0; i < 120; i++) { const t = r(), x = 18 + t * 220, k = Math.abs(t - 0.5) * 2, y = 176 - k * 26 + (r() - 0.5) * 30, l = 16 + r() * 32, dx = (t - 0.5) * 34 + (r() - 0.5) * 10; g.beginPath(); g.moveTo(x - 8, y - 14); g.lineTo(x + dx, y + l); g.lineTo(x + 8, y - 14); g.fill(); }
  for (let i = 0; i < 40; i++) { const s = r() < 0.5 ? -1 : 1, t = r(), x = 128 + s * (12 + t * 88), y = 42 + t * 108; g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + s * (14 + r() * 14), y + 12 + r() * 12); g.lineTo(x + 6, y + 14); g.fill(); }
  g.strokeStyle = '#dde0d6'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = 60 + r() * 136, y = 90 + r() * 70; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - 128) * 0.12, y + 16); g.stroke(); }
});
// touffe d'herbe courte, en aplat, qui se fond dans la prairie
export const texTuft = () => tex('tuft', 256, 128, (g, w, h) => { const r = rnd(21); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(128, 128, 104, 26, 0, 0, 6.3); g.fill(); for (let i = 0; i < 70; i++) { const t = r(), x = 22 + t * 212, k = 1 - Math.pow(Math.abs(t - 0.5) * 2, 2), l = 16 + k * (24 + r() * 62), dx = (t - 0.5) * 34 + (r() - 0.5) * 18; g.beginPath(); g.moveTo(x - 6, h); g.quadraticCurveTo(x, h - l * 0.6, x + dx, h - l); g.quadraticCurveTo(x + 6, h - l * 0.5, x + 7, h); g.fill(); } });
// prairie : grands aplats à bord d'herbe, deux tons proches, presque pas de grain
export const texMeadow = () => tex('meadow', 1024, 1024, (g, w, h) => {
  const r = rnd(33); g.fillStyle = '#f2f4ea'; g.fillRect(0, 0, w, h);
  const patch = (cx, cy, R, c) => { g.fillStyle = c; const p = r() * 6, q = r() * 6, e = 0.45 + r() * 0.5; for (let k = 0; k < R * R * 0.13; k++) { const a = r() * 6.283, L = R * (1 + 0.28 * Math.sin(a * 3 + p) + 0.14 * Math.sin(a * 7 + q)), d = Math.sqrt(r()) * L, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * e, l = 5 + r() * 7; for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { const X = x + ox, Y = y + oy; if (X < -20 || X > w + 20 || Y < -20 || Y > h + 20) continue; g.beginPath(); g.ellipse(X, Y, 2.6, l * 0.75, (r() - 0.5) * 0.7, 0, 6.3); g.fill(); } } };
  for (let i = 0; i < 13; i++) patch(r() * w, r() * h, 70 + r() * 110, '#dde3d0'); for (let i = 0; i < 10; i++) patch(r() * w, r() * h, 40 + r() * 80, '#ffffff'); for (let i = 0; i < 9; i++) patch(r() * w, r() * h, 26 + r() * 60, '#cdd6c0');
}, true);
// terre du sentier : aplats bruns, mottes et cailloux clairsemés
export const texEarth = () => tex('earth', 512, 1536, (g, w, h) => {
  const r = rnd(51); g.fillStyle = '#efe6dc'; g.fillRect(0, 0, w, h);
  const bl = (x, y, a, b, c) => { g.fillStyle = c; for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { g.beginPath(); const p = x * 0.1; for (let k = 0; k <= 18; k++) { const t = k / 18 * 6.283, q = 1 + 0.18 * Math.sin(t * 3 + p) + 0.1 * Math.sin(t * 7 + p); g[k ? 'lineTo' : 'moveTo'](x + ox + Math.cos(t) * a * q, y + oy + Math.sin(t) * b * q); } g.fill(); } };
  for (let i = 0; i < 30; i++) bl(r() * w, r() * h, 26 + r() * 80, 26 + r() * 90, r() < 0.6 ? '#e3d8cd' : '#f8f0e6'); for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, a = 3 + r() * 7; bl(x + 1, y + 3, a, a * 0.7, '#a8968f'); bl(x, y, a, a * 0.65, '#d2c4bb'); }
}, true);
// bord du sentier : même terre, mais déchiquetée (l'opacité est tranchée net, sans fondu)
export const texRag = () => tex('rag', 256, 256, (g, w, h) => { const r = rnd(61), d = g.createImageData(w, h), N = []; for (let k = 0; k < 7; k++) N.push([1 + Math.floor(r() * 7), 1 + Math.floor(r() * 7), r() * 6.283, 0.5 + r()]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (const [a, b, p, q] of N) v += Math.sin(x / w * 6.283 * a + y / h * 6.283 * b * (a % 2 ? 1 : -1) + p) * q; const k = (y * w + x) * 4; d.data[k] = 232; d.data[k + 1] = 221; d.data[k + 2] = 210; d.data[k + 3] = Math.max(0, Math.min(255, 165 + v * 26 + (r() - 0.5) * 24)); } g.putImageData(d, 0, 0); }, true);
// immense nuage de soir : masses roses, liserés clairs en coups de pinceau
const texEve = v => tex('eve' + v, 1024, 512, (g, w, h) => {
  const r = rnd(700 + v * 13), B = [], n = 15 + v * 2; for (let i = 0; i < n; i++) { const t = (i + r()) / n, e = Math.sin(Math.PI * (0.08 + 0.84 * t)), R = 50 + 88 * e * (0.5 + r() * 0.6); B.push([110 + t * (w - 220), h - 110 - R * 0.55 - r() * 170 * e, R]); }
  const blot = (x, y, R, c, sq = 0.86) => { g.fillStyle = c; const p = r() * 6; g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.283, q = R * (1 + 0.08 * Math.sin(a * 5 + p) + 0.06 * Math.sin(a * 11 + p) + (r() - 0.5) * 0.06); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.15, y + Math.sin(a) * q * sq); } g.fill(); };
  for (const [x, y, R] of B) blot(x, y, R, '#d793b2'); for (const [x, y, R] of B) blot(x + 8, y + R * 0.3, R * 0.86, '#c98bb0'); for (const [x, y, R] of B) if (r() < 0.6) blot(x + 14, y + R * 0.62, R * 0.6, '#b783b4');
  g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round'; for (const [x, y, R] of B) if (r() < 0.55) for (let k = 0; k < 4; k++) { const a = 3.5 + r() * 1.7, q = R * (0.72 + r() * 0.26); g.strokeStyle = r() < 0.6 ? '#eebfc4' : '#e2a2bc'; g.lineWidth = 3 + r() * 6; g.beginPath(); for (let j = 0; j < 5; j++) { const b = a + j * 0.09; g[j ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q * 1.15, y + Math.sin(b) * q * 0.86 + (r() - 0.5) * 5); } g.stroke(); }
  g.globalCompositeOperation = 'destination-out'; const gr = g.createLinearGradient(0, h - 170, 0, h - 40); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, h - 170, w, 170); g.globalCompositeOperation = 'source-over';
});

// tige à petites feuilles (fougères et plantes bleues du sous-bois)
const texSprig = () => tex('sprig', 256, 256, (g, w, h) => { const r = rnd(71); for (let k = 0; k < 7; k++) { const x0 = 128 + (k - 3) * 15 + r() * 8, dx = (k - 3) * 22 + (r() - 0.5) * 20, H = 130 + r() * 105, P = t => [x0 + dx * t * t, h - H * t]; g.fillStyle = r() < 0.5 ? '#ffffff' : '#dfe8e2'; g.strokeStyle = g.fillStyle; g.lineWidth = 4; g.beginPath(); for (let j = 0; j <= 8; j++) g[j ? 'lineTo' : 'moveTo'](...P(j / 8)); g.stroke(); for (let j = 2; j < 13; j++) { const t = j / 12.5, [x, y] = P(t), l = 19 * (1.1 - t * 0.75); for (const s of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(s > 0 ? -0.7 : Math.PI + 0.7); g.beginPath(); g.ellipse(l * 0.7, 0, l * 0.72, l * 0.3, 0, 0, 6.3); g.fill(); g.restore(); } } } });

/* ---------- Matière « touche de pinceau » : chaque carte se tourne vers la caméra, dans le shader ---------- */
const PV = `vec4 mvPosition = vec4( transformed, 1.0 ); float pk = 1.0;
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition; pk = length( instanceMatrix[0].xyz );
#endif
  { float ph = mvPosition.x * 0.21 + mvPosition.z * 0.17; float s = sin( uWT * 1.3 + ph ) * 0.6 + sin( uWT * 2.7 + ph * 2.3 + position.y ) * 0.3; mvPosition.x += s * 0.012 * max( 0.0, position.y ) * pk; }
  mvPosition = modelViewMatrix * mvPosition; mvPosition.xy += card * pk; gl_Position = projectionMatrix * mvPosition;`;
export function puff(m, map) {
  const hook = sh => { sh.uniforms.uWT = WT; sh.vertexShader = 'attribute vec2 card; uniform float uWT;\n' + sh.vertexShader.replace('#include <project_vertex>', PV); };
  m.onBeforeCompile = hook; m.customProgramCacheKey = () => 'puff'; const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 }); d.onBeforeCompile = hook; d.customProgramCacheKey = () => 'puffd'; m.userData.puff = d; return m;
}
// L : [x, y, z, demi-largeur, demi-hauteur, normale, ton, rotation]
export function cards(L) {
  const pos = [], nor = [], uv = [], col = [], card = []; for (const [x, y, z, w, h, n, c, t = 0] of L) { const l = Math.hypot(...n) || 1, C = Math.cos(t), S = Math.sin(t); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { pos.push(x, y, z); nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push((a + 1) / 2, (b + 1) / 2); col.push(...c); card.push(a * w * C - b * h * S, a * w * S + b * h * C); } }
  const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['card', card, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); return g;
}
// tons : ombre bleutée en bas et au cœur, lumière jaune-vert en haut
const tone = t => { const a = [0.5, 0.6, 0.74], b = [0.86, 0.92, 0.84], c = [1.32, 1.24, 0.86], q = t < 0.42 ? a : t < 0.74 ? b : c; return q; };
export function firGeo(seed, lod, tn = tone) { // sapin élancé, 10 m : étages serrés de touffes retombantes
  const r = rnd(seed), L = [], T = lod ? 6 : 16; for (let i = 0; i < T; i++) { const t = i / (T - 1), y = 1.25 + t * 8.2, R = 1.72 * Math.pow(1 - t, 0.8) + 0.03, n = lod ? (t < 0.6 ? 3 : 1) : Math.max(1, Math.round(10 * (1 - t) + 0.6)), s = (lod ? 1.25 : 0.66) * (1 - 0.62 * t) + 0.12;
      L.push([0, y + 0.1, 0, s * (lod ? 1.2 : 1.7), s * 1.3, [0, 1, 0], tn(0.2 + t * 0.25)]);
      for (let k = 0; k < n; k++) { const a = (k + (i % 2) * 0.5 + r() * 0.35) / n * 6.283, q = R * (0.72 + r() * 0.3); L.push([Math.cos(a) * q, y - 0.12 + (r() - 0.5) * 0.35, Math.sin(a) * q, s * (0.85 + r() * 0.3), s * (0.78 + r() * 0.25), [Math.cos(a), 0.5, Math.sin(a)], tn(0.26 + 0.34 * t + r() * 0.42), (r() - 0.5) * 0.35]); } }
  L.push([0, 10, 0, 0.2, 0.62, [0, 1, 0], tn(0.6)]); return cards(L);
}
// boules de feuillage : [[x, y, z, rayon], …] ; n touches par boule
export function massGeo(seed, B, n, tn = tone) {
  const r = rnd(seed), L = [], y0 = Math.min(...B.map(b => b[1] - b[3])), y1 = Math.max(...B.map(b => b[1] + b[3]));
  for (const [x, y, z, R] of B) { L.push([x, y - R * 0.1, z, R * 0.92, R * 0.85, [0, 0.6, 0], tn(0.2), r() * 6]); for (let k = 0; k < n; k++) { const v = 1 - 1.75 * (k + 0.5) / n, q = Math.sqrt(Math.max(0, 1 - v * v)), a = k * 2.4 + r() * 0.6, X = Math.cos(a) * q, Z = Math.sin(a) * q, s = R * (0.42 + r() * 0.16), Y = y + v * R * 0.66; L.push([x + X * R * 0.7, Y, z + Z * R * 0.7, s, s * 0.88, [X, v + 0.35, Z], tn((Y - y0) / (y1 - y0) * 0.72 + 0.12 + (r() - 0.5) * 0.24 + v * 0.14), r() * 6]); } }
  return cards(L);
}

// grand conifère de 27 m : seulement la ramure, haute et clairsemée, en longues draperies
function giantGeo(seed) { const r = rnd(seed), L = []; for (let i = 0; i < 17; i++) { const t = i / 16, y = 9.5 + t * 16.5, R = 2.9 * Math.pow(1 - t, 0.7) * (0.75 + r() * 0.5) + 0.1, n = Math.max(1, Math.round(6 * (1 - t * 0.7))); for (let k = 0; k < n; k++) { if (r() < 0.16) continue; const a = (k + r() * 0.7) / n * 6.283, q = R * (0.35 + r() * 0.65), s = 1.08 * (1 - 0.55 * t); L.push([Math.cos(a) * q, y - q * 0.32, Math.sin(a) * q, s * (0.7 + r() * 0.4), s * (1.15 + r() * 0.6), [Math.cos(a), 0.5, Math.sin(a)], tone(0.2 + r() * 0.45), (r() - 0.5) * 0.4]); } } L.push([0, 26.6, 0, 0.35, 1.1, [0, 1, 0], tone(0.5)]); return cards(L); }

/* ---------- Petits décors ---------- */
function fuse(L) { const G = L.map(([g, c]) => [g.index ? g.toNonIndexed() : g, hex(c)]), P = [], N = [], C = []; for (const [g, c] of G) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let k = 0; k < g.attributes.position.count; k++) C.push(c.r, c.g, c.b); } const o = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) o.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return o; }
const box = (w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return g; };
function rough(g, k, seed) { // arêtes cassées : les sommets confondus bougent ensemble
  const r = rnd(seed), m = {}, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], id = q.map(v => v.toFixed(3)).join(), d = m[id] || (m[id] = [(r() - 0.5) * k, (r() - 0.5) * k, (r() - 0.5) * k]); p.setXYZ(i, q[0] + d[0], q[1] + d[1], q[2] + d[2]); } const o = g.index ? g.toNonIndexed() : g; o.computeVertexNormals(); return o; }
const WOOD = [0x7d6c62, 0x6d5d58, 0x8c7a6a], STONE = [0x8b8294, 0x7a7086, 0x9d92a0, 0x6d647a, 0xa89ca4];
function fenceGeo(seed, broken) { const r = rnd(seed), L = [], w = () => WOOD[Math.floor(r() * 3)]; L.push([rough(box(0.17, 1.35, 0.17, 0, 0.6, -2), 0.05, seed), w()]); [0.42, 0.76, 1.08].forEach((y, k) => { if (broken && k === 2) L.push([rough(box(0.07, 0.13, 3.7, 0.12, 0.55, 0.1, 0.06, 0.26), 0.04, seed + k), w()]); else L.push([rough(box(0.07, 0.13, 4.1, 0.06, y + (r() - 0.5) * 0.06, 0, 0, (r() - 0.5) * 0.03), 0.04, seed + k), w()]); }); return fuse(L); }
export function wallGeo(seed) { const r = rnd(seed), L = []; for (let row = 0; row < 4; row++) { let z = -2.08 + (row % 2) * 0.16; while (z < 1.95) { const l = Math.min(0.34 + r() * 0.42, 2.1 - z), h = 0.25 + r() * 0.05; L.push([rough(box(0.62 - row * 0.05 + (r() - 0.5) * 0.12, h, l - 0.02, (r() - 0.5) * 0.06, 0.1 + row * 0.235, z + l / 2, (r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08), 0.07, Math.floor(r() * 1e6) + 1), STONE[Math.floor(r() * 5)]]); z += l; } } return fuse(L); }
export const rockGeo = (seed, cs = [0xb0a4b0, 0x7e748c, 0x93aa58], cov = 0.6) => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, r = rnd(seed), m = {}, C = []; for (let k = 0; k < p.count; k++) { const q = [p.getX(k), p.getY(k), p.getZ(k)], id = q.map(v => v.toFixed(2)).join(), f = m[id] || (m[id] = 0.76 + r() * 0.4); p.setXYZ(k, q[0] * f, Math.max(-0.25, q[1] * f * 0.72) + 0.2, q[2] * f); } g.computeVertexNormals(); const n = g.attributes.normal, a = hex(cs[0]), b = hex(cs[1]), c = hex(cs[2]); for (let k = 0; k < p.count; k += 3) { const v = n.getY(k), t = v > 0.8 && r() < cov ? c : v > 0.3 ? a : b; for (let j = 0; j < 3; j++) C.push(t.r, t.g, t.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
export const sheepGeo = () => { const e = (r, x, y, z, sx, sy, sz) => { const g = new THREE.IcosahedronGeometry(r, 1); g.scale(sx, sy, sz); g.translate(x, y, z); return g; }; return fuse([[rough(e(0.36, 0, 0.62, 0, 0.85, 0.82, 1.3), 0.07, 3), 0xf3e6e4], [e(0.15, 0, 0.8, 0.52, 0.8, 0.95, 1.25), 0x5a4a5c], [e(0.13, 0, 0.93, 0.44, 1, 0.7, 0.9), 0xf3e6e4], ...[[-0.16, -0.24], [0.16, -0.24], [-0.16, 0.26], [0.16, 0.26]].map(([x, z]) => [box(0.07, 0.36, 0.07, x, 0.18, z), 0x4f4052])]); };
const barnGeo = () => { const roof = s => { const g = new THREE.BoxGeometry(3.5, 0.16, 7); g.rotateZ(-s * 0.72); g.translate(s * 1.25, 4.05, 0); return g; }, gab = new THREE.CylinderGeometry(0.01, 2.6, 2.1, 4, 1); return fuse([[box(4.6, 3, 6.2, 0, 1.5, 0), 0xc9b2a6], [roof(1), 0xa9645c], [roof(-1), 0x9a5a5a], [(() => { const s = new THREE.Shape(); s.moveTo(-2.3, 0); s.lineTo(2.3, 0); s.lineTo(0, 2); const g = new THREE.ExtrudeGeometry(s, { depth: 6.2, bevelEnabled: false }); g.translate(0, 3, -3.1); return g; })(), 0xbfa79e], [box(1.4, 2.1, 0.1, 0, 1.05, 3.12), 0x6b4d54], [box(1.4, 2.1, 0.1, 0, 1.05, -3.12), 0x6b4d54], [box(0.1, 0.9, 0.9, 2.32, 1.8, 1.2), 0xffd79a], [box(0.1, 0.9, 0.9, -2.32, 1.8, 1.2), 0xffd79a], [box(0.6, 1.7, 0.6, 0.9, 4.9, -1.6), 0x9b8c98]]); };

// tronc géant : fût sombre, racines évasées, chicots de branches cassées
function trunkGeo(seed) { const r = rnd(seed), g = new THREE.CylinderGeometry(0.12, 0.46, 27, 9, 9); g.translate(0, 13.2, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), a = Math.atan2(p.getZ(k), p.getX(k)), f = 1 + 0.1 * Math.sin(a * 3 + y * 0.4) + (y < 1.5 ? 0.42 * (1 - Math.max(0, y) / 1.5) * (1 + 0.4 * Math.sin(a * 4)) : 0); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); } g.computeVertexNormals(); const L = [[g, 0x5a5068]];
  for (let k = 0; k < 15; k++) { const y = 3.4 + k * 0.72 + r() * 0.5, a = r() * 6.283, l = 0.5 + r() * 1.5, c = new THREE.ConeGeometry(0.055, l, 4); c.translate(0, l / 2, 0); c.rotateZ(-1.75 + r() * 0.5); c.rotateY(a); const d = 0.4 * (1 - y / 32); c.translate(Math.cos(a) * d, y, -Math.sin(a) * d); L.push([c, 0x4c4460]); } return fuse(L); }
// arbre pâle et nu, ramifié
function paleGeo(seed) { const r = rnd(seed), L = [], v = (p, d, l, w, n) => { const e = p.clone().addScaledVector(d, l), g = new THREE.CylinderGeometry(w * 0.62, w, l, n > 2 ? 5 : 3, 1, true); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); g.translate(p.x, p.y, p.z); L.push([g, n > 2 ? 0xd9d6d8 : 0xe9e4e0]); if (n <= 0) return; const m = n > 3 ? 1 : 2 + (r() < 0.35 ? 1 : 0); for (let k = 0; k < m; k++) { const s = n > 3 ? 0.12 : 0.62, q = d.clone().add(new THREE.Vector3((r() - 0.5) * 2 * s, 0.22 + r() * 0.2, (r() - 0.5) * 2 * s)).normalize(); v(e.clone(), q, l * (n > 3 ? 0.95 : 0.6 + r() * 0.24), w * (n > 3 ? 0.84 : 0.6), n - 1); } }; v(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(0.04, 1, 0.02).normalize(), 1.75, 0.1, 5); return fuse(L); }
// souche fendue
function stumpGeo(seed) { const r = rnd(seed), g = new THREE.CylinderGeometry(0.42, 0.6, 1.5, 11, 3, true), p = g.attributes.position, J = []; for (let k = 0; k < 12; k++) J.push(k % 2 ? 0.12 + r() * 0.5 : -r() * 0.3); J[11] = J[0]; for (let k = 0; k < p.count; k++) { const y = p.getY(k), i = k % 12, a = i / 11 * 6.283; if (y > 0.7) p.setY(k, 0.75 + J[i]); if (y < -0.7) { const f = 1.25 + 0.25 * Math.sin(a * 4); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); } } g.translate(0, 0.65, 0); g.computeVertexNormals(); const c = new THREE.CylinderGeometry(0.4, 0.4, 0.05, 9); c.translate(0, 1.0, 0); return fuse([[g, 0x5c4e62], [c, 0xa08478]]); }

export function forestKit(toon) {
  const tm = (map, o = {}) => puff(toon({ color: 0xffffff, map, alphaTest: 0.5, vertexColors: true, ...o }), map), solid = toon({ color: 0xffffff, vertexColors: true });
  const earth = texEarth(); earth.repeat.set(1, 1 / 3); const mead = texMeadow(); mead.repeat.set(0.24, 0.24);
  const M = { fir: tm(texFir()), blob: tm(texBlob()), tuft: tm(texTuft()), solid, big: toon({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }), sprig: tm(texSprig(), { emissive: 0x2aa8a0, emissiveMap: texSprig(), emissiveIntensity: 0 }), trunk: toon({ color: 0x766866 }), ground: toon({ vertexColors: true, map: mead }), trail: toon({ color: 0x9c8474, map: texEarth() }), stone: toon({ color: 0xd9c2a8 }), verge: toon({ color: 0x9c8474, map: texRag(), vertexColors: true, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }) };
  const tuft = (() => { const r = rnd(5), L = []; for (let k = 0; k < 5; k++) { const w = 0.3 + r() * 0.26; L.push([(r() - 0.5) * 1.5, 0.08 + w * 0.2, (r() - 0.5) * 1.5, w, w * 0.5, [0, 1, 0], r() < 0.5 ? [1.02, 1.02, 0.98] : [1.14, 1.12, 0.96]]); } return cards(L); })();
  const trunk = (() => { const g = new THREE.CylinderGeometry(0.13, 0.24, 2.6, 7); g.translate(0, 1, 0); return g; })();
  const G = { fir0: firGeo(3), fir1: firGeo(11), firF: firGeo(5, true), oak: massGeo(7, [[0, 4.3, 0, 1.75], [1.35, 3.5, 0.4, 1.3], [-1.3, 3.6, -0.4, 1.35], [0.2, 3.3, -1.2, 1.2], [-0.1, 5.4, 0.2, 1.15]], 12), oakF: massGeo(8, [[0, 4.2, 0, 1.9], [1.1, 3.6, 0, 1.4], [-1.1, 3.6, 0, 1.4]], 4), bush: massGeo(9, [[0, 0.5, 0, 0.85], [0.8, 0.34, 0.2, 0.62], [-0.72, 0.36, -0.2, 0.66]], 9), tuft, trunk, rock0: rockGeo(4), rock1: rockGeo(17), fence: fenceGeo(2), fenceB: fenceGeo(9, true), wall0: wallGeo(5), wall1: wallGeo(23), sheep: sheepGeo(), barn: barnGeo(),
    giant: trunkGeo(3), giant2: trunkGeo(19), crown0: giantGeo(4), crown1: giantGeo(15), pale0: paleGeo(6), pale1: paleGeo(27), stump: stumpGeo(8), maple: massGeo(31, [[0, 2.1, 0, 1.05], [1.05, 1.6, 0.3, 0.85], [-1.0, 1.7, -0.3, 0.9], [0.3, 1.15, -0.8, 0.75], [-0.35, 1.0, 0.7, 0.7]], 9), slab: rough(new THREE.CylinderGeometry(0.5, 0.56, 0.14, 7), 0.12, 6),
    log: (() => { const g = new THREE.CylinderGeometry(0.3, 0.38, 5.4, 8, 3); g.rotateX(Math.PI / 2); g.translate(0, 0.3, 0); const m = new THREE.CylinderGeometry(0.34, 0.41, 3.2, 8, 1, false, 0.6, 2); m.rotateX(Math.PI / 2); m.translate(0, 0.31, 0.3); return fuse([[rough(g, 0.1, 4), 0x5f5264], [m, 0x7ba052]]); })(), sprig: (() => { const r = rnd(8), L = []; for (let k = 0; k < 3; k++) { const w = 0.3 + r() * 0.16; L.push([(r() - 0.5) * 0.9, w * 0.92, (r() - 0.5) * 0.9, w, w, [0, 1, 0], r() < 0.5 ? [1, 1, 1] : [1.2, 1.18, 1.05], (r() - 0.5) * 0.2]); } return cards(L); })() };
  const C = L => L.map(hex);
  return { G, M, matOf: { fir0: M.fir, fir1: M.fir, firF: M.fir, oak: M.blob, oakF: M.blob, bush: M.blob, tuft: M.tuft, trunk: M.trunk, rock0: solid, rock1: solid, fence: solid, fenceB: solid, wall0: solid, wall1: solid, sheep: solid, barn: solid, giant: M.big, giant2: M.big, crown0: M.fir, crown1: M.fir, pale0: solid, pale1: solid, stump: M.big, maple: M.blob, slab: M.stone, log: solid, sprig: M.sprig },
    col: { fir: C([0x54713f, 0x4b683f, 0x5f7c42, 0x456142]), oak: C([0x71904a, 0x82994a, 0x648548, 0x93a04c]), bush: C([0x7d9e52, 0x6c9050, 0x8aa656, 0x5f854c]), tuft: C([0x7fa253, 0x769a50, 0x8aab58]), lav: C([0x9a86bd, 0xb08cb8]), deep: C([0x3f6660, 0x466f63, 0x3a5c60, 0x4f7560]), red: C([0xc23a54, 0xa92f55, 0xd4504e, 0x8f2f5a]), teal: C([0x58b8a4, 0x49a59c, 0x6cc6a4, 0x3f9296]), gold: C([0xe6c266, 0xd9a85a]) },
    ground: { m0: hex(0x5f8f60), m1: hex(0x4f7f60), p0: hex(0x93a060), p1: hex(0x86965a), v0: hex(0x84a855), v1: hex(0x7ba052) } };
}

/* ---------- Mise en scène : un côté fermé par les sapins, l'autre ouvert sur la prairie, puis l'inverse ---------- */
export function forestNature(X, c) {
  const { P, a, b, r, STEP, ZF, ZP, ZV, groundY, inst, grp, hq, HWat } = c, { G, matOf, col } = X, A = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), xa = new THREE.Vector3(1, 0, 0), one = L => L[Math.floor(r() * L.length)];
  const put = (k, i, lat, dz, y, rot, s, sy = s, cl = null, pitch = 0) => { const h = P.h[i]; v.set(P.x[i] + Math.cos(h) * lat + Math.sin(h) * dz, y, P.z[i] - Math.sin(h) * lat + Math.cos(h) * dz); q.setFromAxisAngle(up, h + rot); if (pitch) q.multiply(q2.setFromAxisAngle(xa, pitch)); m4.compose(v, q, sc.set(s, sy, s)); (A[k] = A[k] || { m: [], c: [] }).m.push(m4.clone()); if (cl) A[k].c.push(cl); };
  const tint = c => c.clone().multiplyScalar(0.9 + r() * 0.2);
  const fir = (i, lat, s) => { const y = groundY(i, lat) - 0.15, dz = (r() - 0.5) * 3.6, c = tint(one(col.fir)), rot = r() * 6.28; put(r() < 0.5 ? 'fir0' : 'fir1', i, lat, dz, y, rot, s, s * (0.95 + r() * 0.25), c); put('firF', i, lat, dz, y, rot, s, s * 1.08, c); put('trunk', i, lat, dz, y, 0, s); };
  const oak = (i, lat, s) => { const y = groundY(i, lat) - 0.1, dz = (r() - 0.5) * 3, c = tint(one(col.oak)), rot = r() * 6.28; put('oak', i, lat, dz, y, rot, s, s, c); put('oakF', i, lat, dz, y, rot, s, s, c); put('trunk', i, lat, dz, y, 0, s, s * 1.2); };
  const bush = (i, lat, s) => put('bush', i, lat, (r() - 0.5) * 4, groundY(i, lat) - 0.1, r() * 6.28, s, s, tint(one(col.bush)));
  const rock = (i, lat, s, dz = (r() - 0.5) * 4) => put(r() < 0.5 ? 'rock0' : 'rock1', i, lat, dz, groundY(i, lat) - s * 0.3, r() * 6.28, s, s * (0.75 + r() * 0.4));
  // forêt profonde : fûts géants tout près du sentier (la ramure passe au-dessus), sapins, taches cramoisies, arbres pâles
  const deepSide = (i, s, HW, flip) => {
    const den = 0.5 + 0.5 * Math.sin(i * 0.047 + (s > 0 ? 2 : 0)); // clairières de lumière
    const giant = (lat, k) => { const y = groundY(i, lat) - 0.2, dz = (r() - 0.5) * 3.4, rot = r() * 6.28; put(r() < 0.5 ? 'giant' : 'giant2', i, lat, dz, y, rot, k, k); put(r() < 0.5 ? 'crown0' : 'crown1', i, lat, dz, y, rot, k, k, tint(one(col.deep))); };
    if (r() < 0.1 + 0.1 * den) giant(s * (HW + 1.9 + r() * 3.2), 0.8 + r() * 0.45); const n = hq ? 2 : 1; for (let k = 0; k < n; k++) if (r() < 0.62) giant(s * (HW + 7 + Math.pow(r(), 1.3) * 34), 0.75 + r() * 0.65);
    if (r() < 0.4) { const lat = s * (HW + 5.5 + r() * 26), y = groundY(i, lat) - 0.15, k = 0.6 + r() * 0.9, c = tint(one(col.deep)); put(flip ? 'fir0' : 'fir1', i, lat, 0, y, r() * 6.28, k, k * 1.35, c); put('firF', i, lat, 0, y, 0, k, k * 1.4, c); put('trunk', i, lat, 0, y, 0, k); }
    if (r() < 0.27) { const lat = s * (HW + 2.2 + r() * 13), k = 0.8 + r() * 0.75; put(flip ? 'pale0' : 'pale1', i, lat, (r() - 0.5) * 3, groundY(i, lat) - 0.05, r() * 6.28, k, k * 1.1); }
    const reds = Math.sin(i * 0.11 + s * 1.9) > 0.35; if (r() < (reds ? 0.5 : 0.05)) { const lat = s * (HW + 2.9 + r() * 7), k = 0.7 + r() * 0.75; put('maple', i, lat, (r() - 0.5) * 3, groundY(i, lat) - 0.25, r() * 6.28, k, k * 0.85, tint(one(col.red))); }
    if (r() < 0.5) { const lat = s * (HW + 2.4 + r() * 13), k = 0.6 + r() * 0.8; put('bush', i, lat, (r() - 0.5) * 4, groundY(i, lat) - 0.12, r() * 6.28, k, k * 0.85, tint(one(reds && r() < 0.4 ? col.red : col.deep))); }
    if (r() < 0.075) { const lat = s * (HW + 1.5 + r() * 7), k = 0.75 + r() * 0.6; put('stump', i, lat, 0, groundY(i, lat) - 0.12, r() * 6.28, k, k * (0.8 + r() * 0.7)); }
    if (r() < 0.05) { const lat = s * (HW + 3.6 + r() * 8); put('log', i, lat, 0, groundY(i, lat) - 0.08, r() * 3, 0.9 + r() * 0.4); }
    if (r() < 0.12) rock(i, s * (HW + 2.6 + r() * 13), 0.4 + Math.pow(r(), 2) * 2);
    for (let k = 0; k < (hq ? 13 : 5); k++) { const L = s * (HW + 0.55 + Math.pow(r(), 1.35) * 11), t = 0.6 + r() * 0.8; put('sprig', i, L, r() * STEP, groundY(i, L) - 0.02, r() * 6, t, t, tint(one(r() < 0.06 ? col.gold : col.teal))); }
    for (let k = 0; k < (hq ? 13 : 5); k++) { const L = s * (HW + 0.35 + Math.pow(r(), 1.5) * 12), t = 0.6 + r() * 0.7; put('tuft', i, L, r() * STEP, groundY(i, L) + 0.03, r() * 6, t, t, tint(one(r() < 0.5 ? col.teal : col.tuft))); }
    if (r() < 0.4) for (let k = 0; k < 2; k++) { const L = s * (HW * 0.8 + r() * 1.2), t = 0.35 + r() * 0.5; put('slab', i, L, r() * STEP, P.y[i] - 0.03, r() * 6, t, 0.6); } // pierres plates au bord
  };
  for (let i = a; i < b; i++) {
    const zf = ZF[i], zp = ZP[i], zv = ZV[i], HW = HWat(i), wide = zv > 0.05 ? 15 * smooth(0, 0.6, zv) : 0;
    const deep = zf > 0.5 && zv < 0.3;
    for (const s of [-1, 1]) {
      if (deep) { deepSide(i, s, HW, r() < 0.5); continue; }
      const g = Math.sin(i * 0.061 + (s > 0 ? 2.6 : 0)) + 0.55 * Math.sin(i * 0.023 + (s > 0 ? 4.4 : 1)) + (zf - 0.42) * 1.05 - zp * 1.1, wood = g > 0.15, edge = HW + 5.2 + wide;
      if (wood) { // lisière : rang de sapins, puis la forêt derrière
        const n = hq ? 3 : 2; for (let k = 0; k < n; k++) if (r() < 0.86) fir(i, s * (edge + 1.5 + Math.pow(r(), 1.5) * 25), 0.8 + r() * 0.62); if (r() < 0.16) oak(i, s * (edge + r() * 5), 0.9 + r() * 0.4); if (r() < 0.5) bush(i, s * (edge - 1.2 + r() * 2.4), 0.8 + r() * 0.8); }
      else { // prairie : bosquets, arbres isolés, rochers ; la forêt reprend au loin
        if (r() < 0.3) fir(i, s * (40 + wide + r() * 24), 0.95 + r() * 0.6); if (r() < 0.065) oak(i, s * (edge + 3 + r() * 20), 1 + r() * 0.5); if (r() < 0.2) { const l = edge + r() * 18, n = 1 + Math.floor(r() * 4); for (let k = 0; k < n; k++) bush(i, s * (l + r() * 4), 0.9 + r() * 1.3); }
        if (r() < 0.05 + 0.22 * zp) rock(i, s * (HW + 2.4 + wide * 0.6 + r() * 16), 0.4 + Math.pow(r(), 2) * 1.9);
        if (zv < 0.1 && r() < 0.03) { const l = HW + 9 + r() * 16, n = 2 + Math.floor(r() * 4); for (let k = 0; k < n; k++) { const L = s * (l + r() * 6); put('sheep', i, L, (r() - 0.5) * 9, groundY(i, L), r() * 6.28, 1 + r() * 0.2); } }
        if (zv < 0.05 && i % 97 === (s > 0 ? 31 : 77)) { const L = s * 30; put('barn', i, L, 0, groundY(i, L) - 0.4, s * 0.9, 1.15); oak(i, s * 24, 1.3); bush(i, s * 26, 1.4); }
      }
      // clôtures et murets, par longues sections, avec des brèches
      if (zv < 0.05 && zp < 0.6 && i + 1 < P.n) { const sec = Math.floor((i + (s > 0 ? 9 : 0)) / 19), u = Math.sin(sec * 91.7 + s * 13.1) * 43758.5; const f = u - Math.floor(u), k = (i + (s > 0 ? 9 : 0)) % 19; if (f < 0.46 && k > 1 && k < 17 && r() < 0.93) { const L = s * (HW + 2.5), y = (groundY(i, L) + groundY(i + 1, L)) / 2 + 0.06, pt = -Math.atan2(groundY(i + 1, L) - groundY(i, L), STEP); if (f < 0.25) put(r() < 0.14 ? 'fenceB' : 'fence', i, L, STEP / 2, y, 0, 1, 1, null, pt); else put(r() < 0.5 ? 'wall0' : 'wall1', i, L, STEP / 2, y - 0.08, 0, 1, 0.85 + r() * 0.2, null, pt); if (r() < 0.16) bush(i, L + s * 0.9, 0.55 + r() * 0.5); } }
      // herbe en touffes basses, de la même couleur que le sol ; quelques taches de lavande
      const nt = hq ? 9 : 4; for (let k = 0; k < nt; k++) { const L = s * (HW + 0.75 + Math.pow(r(), 1.7) * 15); put('tuft', i, L, r() * STEP, groundY(i, L) + 0.03, r() * 6.28, 0.7 + r() * 0.6, 0.7 + r() * 0.6, one(col.tuft)); }
      for (let k = 0; k < (hq ? 4 : 2); k++) { const L = s * (HW + 0.3 + r() * 0.35), t = 0.38 + r() * 0.35; put('tuft', i, L, r() * STEP, groundY(i, L) + 0.03, r() * 6.28, t, t, tint(one(col.tuft))); }
      if (!wood && r() < 0.07) { const l = HW + 1.6 + r() * 7; for (let k = 0; k < 7; k++) { const L = s * (l + r() * 1.8); put('tuft', i, L, r() * STEP, groundY(i, L) + 0.05, r() * 6, 0.7, 0.7, one(col.lav)); } }
      if (r() < 0.45) for (let k = 0; k < 3; k++) rock(i, s * (HW * 0.95 + r() * 0.55), 0.05 + r() * 0.1, r() * STEP); // cailloux du bord
    }
  }
  const LOD = { fir0: 'n', fir1: 'n', oak: 'n', firF: 'f', oakF: 'f', tuft: 'd', sprig: 'd', slab: 'd' }; for (const k in A) { const n0 = grp.children.length; inst(G[k], matOf[k], A[k].m, A[k].c.length ? A[k].c : null, 0, LOD[k], k !== 'tuft' && k !== 'sprig'); const im = grp.children[n0]; if (im && k.startsWith('giant')) im.receiveShadow = false; // sinon la limite de la carte d'ombres se voit sur les fûts
    if (im && im.material.userData.puff) { im.customDepthMaterial = im.material.userData.puff; im.receiveShadow = k === 'tuft' || k === 'sprig'; im.castShadow = k !== 'tuft' && k !== 'sprig' && k !== 'firF' && k !== 'oakF'; } }
}

/* ---------- Ciel du soir : rose, mauve et bleu, un nuage immense, montagnes bleues en couches ---------- */
export const EVENING = { top: 0x6670c4, bot: 0xeea3b4, glow: 0xffc3a0, fog: 0xc9a2cc, tint: 0x9d9ac4, sun: [0xffd9b4, 2.35], hemi: [0xe6e0ff, 0x7c8a94, 1.75], grade: { sh: [0.006, -0.004, 0.03], hi: [0.02, 0.006, 0.0], sat: 1.06 } };
export function eveningSky(seed) {
  const S = new THREE.Group(), r = rnd(seed), clouds = [];
  for (let i = 0; i < 9; i++) { const big = i < 4, m = new THREE.SpriteMaterial({ map: texEve(i % 3), transparent: true, depthWrite: false, fog: false, opacity: big ? 1 : 0.82 }), s = new THREE.Sprite(m), a = (big ? i / 4 : (i - 3.5) / 5) * 6.283 + r() * 0.5, d = big ? 400 : 390, k = big ? 420 + r() * 120 : 170 + r() * 90; s.position.set(Math.cos(a) * d, big ? 120 + r() * 30 : 210 + r() * 50, Math.sin(a) * d); s.scale.set(k, k * 0.5, 1); s.renderOrder = -7; s.userData.a = a; s.userData.d = d; S.add(s); clouds.push(s); }
  const range = (R, h0, h1, c0, c1, ro, peaks, jag) => { const q = rnd(seed + R), N = 420, H = [], K = []; for (let k = 0; k < peaks; k++) K.push([(k + q() * 0.7) / peaks * 6.283, 0.34 + q() * 0.4, 0.4 + q() * 0.6]); for (let i = 0; i <= N; i++) { const a = (i % N) / N * 6.283; let h = 0.24 + 0.07 * Math.sin(a * 5 + seed) + 0.05 * Math.sin(a * 11); for (const [c, w, t] of K) { const d = Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) / w; if (d < 1) h = Math.max(h, t * Math.pow(1 - d, 0.82) * (0.92 + 0.08 * Math.sin(d * 17))); } H.push(h0 + (h1 - h0) * h + (q() - 0.5) * jag); } H[N] = H[0];
    const pos = [], col = [], lo = hex(c0), hi = hex(c1), t = new THREE.Color(); for (let i = 0; i < N; i++) { const A = i / N * 6.283, B = (i + 1) / N * 6.283, V = (a, h) => [Math.cos(a) * R, h, Math.sin(a) * R], up = H[i + 1] >= H[i]; const quad = (y0a, y0b, y1a, y1b, c, d) => { for (const [p, e] of [[V(A, y0a), c], [V(B, y0b), c], [V(B, y1b), d], [V(A, y0a), c], [V(B, y1b), d], [V(A, y1a), d]]) { pos.push(...p); col.push(e.r, e.g, e.b); } }; t.copy(hi).multiplyScalar(up ? 1.07 : 0.93); quad(-40, -40, H[i] * 0.3, H[i + 1] * 0.3, lo, lo); quad(H[i] * 0.3, H[i + 1] * 0.3, H[i], H[i + 1], lo, t.clone()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false })); m.renderOrder = ro; m.frustumCulled = false; S.add(m); };
  range(440, 30, 250, 0xaa98d0, 0x8486cc, -6, 6, 1.6); range(400, 20, 160, 0x9490c8, 0x6b78bc, -5, 9, 1); range(360, 12, 62, 0x8d92b4, 0x5d759c, -4, 13, 2.6);
  return { S, clouds };
}

/* ---------- Deux ambiances qui se fondent en courant : 0 = éclaircie au ciel rose, 1 = forêt dans la brume ---------- */
const lerpC = (a, b, t) => hex(a).lerp(hex(b), t), mix = (a, b, t) => a + (b - a) * t;
const MIST = { top: 0x2b8fa8, bot: 0x74d6d6, glow: 0xffc964, fog: 0x5fc3cb, sun: [0xffe2a4, 2.5], hemi: [0x86d0dc, 0x35488a, 1.35], near: 5, far: 125, off: 0.1, el: 0.24 };
export function applyMood(W, t) {
  const E = EVENING, M = MIST, S = W.scene, U = W.skyU, fog = lerpC(E.fog, M.fog, t);
  U.top.value.copy(lerpC(E.top, M.top, t)); U.bot.value.copy(lerpC(E.bot, M.bot, t)); U.glow.value.copy(lerpC(E.glow, M.glow, t)); U.gk.value = mix(0.75, 1, t);
  if (S.fog) { S.fog.color.copy(fog); S.fog.near = mix(34, M.near, t); S.fog.far = mix(270, M.far, t); }
  W.sun.color.copy(lerpC(E.sun[0], M.sun[0], t)); W.sun.intensity = mix(E.sun[1], M.sun[1], t); W.hemiL.color.copy(lerpC(E.hemi[0], M.hemi[0], t)); W.hemiL.groundColor.copy(lerpC(E.hemi[1], M.hemi[1], t)); W.hemiL.intensity = mix(E.hemi[2], M.hemi[2], t);
  W.sunOff = mix(1.05, M.off, t); W.sunEl = mix(0.32, M.el, t);
  for (const m of W.eveMats) { m.opacity = (m.userData.o0 || (m.userData.o0 = m.opacity)) * (1 - smooth(0.1, 0.75, t)); m.visible = m.opacity > 0.01; }
  if (W.sunSpr) W.sunSpr.material.opacity = 1 - 0.55 * t; W.mist = t;
}
