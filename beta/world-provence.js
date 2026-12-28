// Style « couchant peint », suite : feuillages peints, falaises de grès en strates, viaduc à arches et village provençal
// (départ et arrivée). Tout est original, dessiné par le code : aucune image ni modèle à télécharger.
import * as THREE from './three.module.min.js';

const TX = {};
function tex(key, w, h, draw, wrap = true) {
  if (TX[key]) return TX[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return (TX[key] = t);
}
export const rnd = seed => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; };
const hex = c => new THREE.Color(c), css = (c, k = 1) => { const f = s => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return `rgb(${f(16)},${f(8)},${f(0)})`; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// polygone irrégulier aux coins adoucis (pierre, tache de peinture)
function pebble(g, x, y, rx, ry, r, n = 7) {
  const p = []; for (let k = 0; k < n; k++) { const a = (k + (r() - 0.5) * 0.5) / n * 6.283, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(s), 3.2), -1 / 3.2); p.push([x + c * q * rx * (0.88 + r() * 0.14), y + s * q * ry * (0.88 + r() * 0.14)]); }
  g.beginPath(); for (let k = 0; k <= n; k++) { const a = p[k % n], b = p[(k + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!k) g.moveTo(mx, my); else g.quadraticCurveTo(a[0], a[1], mx, my); } g.closePath(); g.fill();
}

function flag(g, x, y, rx, ry, r) {
  const j = () => (r() - 0.5) * 0.22, p = [[-1 + j(), -1 + j()], [1 + j(), -1 + j()], [1 + j(), 1 + j()], [-1 + j(), 1 + j()]].map(([a, b]) => [x + a * rx, y + b * ry]), c = 0.13 + r() * 0.1;
  g.beginPath(); for (let k = 0; k < 4; k++) { const a = p[(k + 3) % 4], b = p[k], d = p[(k + 1) % 4], i = [b[0] + (a[0] - b[0]) * c, b[1] + (a[1] - b[1]) * c * 1.4], o = [b[0] + (d[0] - b[0]) * c, b[1] + (d[1] - b[1]) * c * 1.4]; if (!k) g.moveTo(...i); else g.lineTo(...i); g.quadraticCurveTo(b[0], b[1], ...o); } g.closePath(); g.fill();
}
/* ---------- Textures peintes ---------- */
// vieux pavés plats, de tailles inégales, posés en rangs qui ondulent ; terre visible dans les joints
export const texPaving = () => tex('paving', 1024, 1024, (g, w, h) => {
  const r = rnd(41); g.fillStyle = '#8d8064'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.4 ? 'rgba(104,118,62,.35)' : r() < 0.5 ? 'rgba(92,72,66,.35)' : 'rgba(158,138,104,.3)'; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 16, 0, 6.3); g.fill(); }
  const T = [0xc9bb98, 0xb9ab8c, 0xd3c6a4, 0xa89c84, 0xc2b08a, 0xb0a190], rows = 14, rh = h / rows;
  for (let y = 0; y < rows; y++) { const cut = []; let s = 0; while (s < w - 30) { const v = 48 + r() * 66; cut.push(v); s += v; } const k = w / s, ph = r() * 40; let x = ph;
    for (const v of cut) { const sw = v * k, cx = x + sw / 2, cy = (y + 0.5) * rh, c = T[Math.floor(r() * T.length)], b = 0.9 + r() * 0.14, sd = Math.floor(r() * 1e9) + 1;
      if (r() < 0.965) for (const ox of [0, -w]) for (const oy of y === 0 || y === rows - 1 ? [0, h, -h] : [0]) { const wv = Math.sin((cx + ox) / w * 6.283 * 2 + y) * 4, X = cx + ox, Y = cy + oy + wv;
        g.fillStyle = 'rgba(84,62,66,.5)'; flag(g, X + 1.5, Y + 3.5, sw / 2 - 2.5, rh / 2 - 3, rnd(sd));
        g.fillStyle = css(c, b); flag(g, X, Y, sw / 2 - 3, rh / 2 - 4, rnd(sd));
        g.fillStyle = css(c, b * 1.05); flag(g, X - sw * 0.04, Y - rh * 0.06, sw / 2 - 11, rh / 2 - 13, rnd(sd + 3)); }
      x += sw; } }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '110,84,84' : '255,240,205'},${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 30, 3 + r() * 9, r() * 3, 0, 6.3); g.fill(); }
});
// herbe qui envahit la route : bordures déchiquetées et plaques au milieu, le reste est transparent
export const texTurf = () => tex('turf', 512, 1536, (g, w, h) => {
  const r = rnd(77), G = [0x76923a, 0x86a043, 0x68852f, 0x94aa4c, 0x9aa550];
  const clump = (x, y, R) => { for (let k = 0; k < R * 7; k++) { const a = r() * 6.283, d = Math.pow(r(), 0.6) * R, X = x + Math.cos(a) * d * 0.8, Y = y + Math.sin(a) * d * 1.25, l = 4 + r() * 7; for (const oy of [0, h, -h]) { if (Y + oy < -30 || Y + oy > h + 30) continue; const c = css(G[Math.floor(r() * 5)], 0.93 + 0.13 * r()); g.fillStyle = c; g.beginPath(); g.moveTo(X - 3, Y + oy); g.lineTo(X + (r() - 0.5) * 8, Y + oy - l); g.lineTo(X + 3, Y + oy + 2); g.closePath(); g.fill(); g.beginPath(); g.ellipse(X, Y + oy, 2.5 + r() * 3, 2 + r() * 2.5, 0, 0, 6.3); g.fill(); } } };
  for (let y = 0; y < h; y += 16) for (const s of [0, 1]) { const e = 10 + 26 * (0.5 + 0.5 * Math.sin(y / h * 6.283 * 3 + s * 2)) + 14 * Math.sin(y / h * 6.283 * 11 + s); clump(s ? w - e * 0.35 : e * 0.35, y + r() * 16, 14 + Math.max(0, e * 0.6)); }
  for (let i = 0; i < 17; i++) { const x = 60 + r() * (w - 120), y = r() * h, n = 1 + Math.floor(r() * 5); for (let k = 0; k < n; k++) clump(x + (r() - 0.5) * 90, y + (r() - 0.5) * 80, 12 + r() * 30); }
}, true);
// masse de feuilles : bord déchiqueté, touches claires et sombres ; la couleur vient de chaque buisson
const texLeaf = () => tex('leaf', 256, 256, (g, w, h) => {
  const r = rnd(9); const leaf = (x, y, a, l, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.55, l, 0); g.quadraticCurveTo(0, l * 0.55, -l, 0); g.fill(); g.restore(); };
  g.fillStyle = 'rgb(168,168,158)'; g.beginPath(); g.arc(128, 128, 74, 0, 6.3); g.fill();
  for (let i = 0; i < 520; i++) { const a = r() * 6.283, lob = 1 + 0.16 * Math.sin(a * 5 + 1) + 0.1 * Math.sin(a * 9), d = Math.sqrt(r()) * 92 * lob, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; leaf(x, y, a + (r() - 0.5) * 1.6, 9 + r() * 9, Math.round(150 + 90 * r() * (1 - (y - 40) / 330) + (i > 380 ? 18 : 0))); }
}, false);
// grès : fines couches horizontales irrégulières et coups de pinceau
const texStrata = () => tex('strata', 256, 512, (g, w, h) => {
  const r = rnd(63); g.fillStyle = '#e9e1da'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h;) { const t = 4 + r() * 22, k = r(); g.fillStyle = k < 0.45 ? `rgba(96,72,78,${0.1 + r() * 0.25})` : k < 0.7 ? 'rgba(255,240,214,.35)' : 'rgba(170,130,110,.16)'; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * 6.283 + y) * 3); for (let x = w; x >= 0; x -= 32) g.lineTo(x, y + t + Math.sin(x / w * 12.566 + y * 2) * 3); g.fill(); y += t; }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(70,52,62,${0.08 + r() * 0.14})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 12 + r() * 46); }
});
const texTiles = () => tex('tiles', 256, 256, (g, w, h) => { // tuiles canal, un peu de travers
  const r = rnd(17), T = [0xc6764c, 0xb7643f, 0xd38a5c, 0xa85a40, 0xcf9468, 0xbb7a58]; g.fillStyle = '#6d3a34'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) { const X = x * w / 12 + (r() - 0.5) * 2, Y = y * h / 8 + (r() - 0.5) * 3, c = T[Math.floor(r() * 6)], b = 0.92 + r() * 0.18; g.fillStyle = css(c, b); g.beginPath(); g.roundRect(X + 1, Y, w / 12 - 3, h / 8 - 2, [0, 0, 8, 8]); g.fill(); g.fillStyle = css(c, b * 1.16); g.fillRect(X + 5, Y + 1, 6, h / 8 - 9); g.fillStyle = 'rgba(80,36,40,.3)'; g.fillRect(X + w / 12 - 7, Y, 4, h / 8 - 5); }
  for (let i = 0; i < 24; i++) { g.fillStyle = 'rgba(140,140,80,.22)'; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 12, 0, 6.3); g.fill(); }
});
// huit façades peintes, toutes différentes : enduit patiné, encadrements de pierre, volets, portes et vitres allumées
const FACES = [ // [enduit, volets, étages, travées, porte, boutique]
  [0xe2c493, 0x7f9478, 3, 3, 0x6b4a34, 0], [0xd19a6c, 0x7c9aa6, 2, 3, 0x4f5f66, 1], [0xeadbb6, 0x6d7a4a, 4, 3, 0x5b4030, 0], [0xc9805a, 0xa9b59a, 3, 2, 0x5a3b2e, 0],
  [0xdcb074, 0x64808c, 3, 4, 0x70503a, 1], [0xe6cfa4, 0x8a9a62, 2, 2, 0x55684e, 0], [0xd8a888, 0x72876c, 4, 2, 0x4e3a34, 1], [0xefe2c4, 0x86a0a8, 3, 3, 0x6e4c3a, 0]];
const HT = [0, 0, 6.6, 9.6, 12.4];
const texFacades = () => tex('facades', 2048, 1024, (g) => {
  FACES.forEach(([wall, shut, fl, nb, door, shop], c) => {
    const r = rnd(300 + c), X0 = (c % 4) * 512, Y0 = Math.floor(c / 4) * 512, S = 512; g.save(); g.beginPath(); g.rect(X0, Y0, S, S); g.clip(); g.translate(X0, Y0);
    g.fillStyle = css(wall); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) { const k = r(); g.fillStyle = k < 0.4 ? css(wall, 1.09) : k < 0.8 ? css(wall, 0.9) : 'rgba(150,96,84,.6)'; g.globalAlpha = 0.1 + r() * 0.24; pebble(g, r() * S, r() * S, 14 + r() * 60, 8 + r() * 34, r, 8); } g.globalAlpha = 1;
    const fh = (S - 26) / fl, bw = S / nb, stone = css(0xd9c8a4);
    { const gr = g.createLinearGradient(0, S - 110, 0, S); gr.addColorStop(0, 'rgba(110,74,78,0)'); gr.addColorStop(1, 'rgba(100,66,74,.42)'); g.fillStyle = gr; g.fillRect(0, S - 110, S, 110); } // pied du mur assombri
    { const gr = g.createLinearGradient(0, 0, 0, 40); gr.addColorStop(0, 'rgba(90,52,66,.55)'); gr.addColorStop(1, 'rgba(90,52,66,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, 40); } // ombre de l'avant-toit
    if (c % 2 === 0) for (let y = 30, k = 0; y < S; y += 25, k++) for (const s of [0, 1]) { const l = k % 2 ? 26 : 38; g.fillStyle = css(0xd2bf9c, 0.92 + r() * 0.14); g.fillRect(s ? S - l : 0, y, l, 22); } // chaîne d'angle
    if (c % 3 === 1) { g.fillStyle = 'rgba(120,80,70,.3)'; for (let k = 0; k < 3; k++) { const x = 60 + r() * 360, y = 90 + r() * 300; for (let q = 0; q < 7; q++) { g.fillStyle = css(0xb99a78, 0.85 + r() * 0.25); g.fillRect(x + (q % 3) * 19 + (q > 3 ? 8 : 0), y + Math.floor(q / 3) * 12, 17, 10); } } } // enduit tombé, pierre visible
    for (let f = 0; f < fl; f++) for (let b = 0; b < nb; b++) {
      const cx = (b + 0.5) * bw, yb = S - f * fh, isDoor = f === 0 && b === (c % nb), top = f === fl - 1 && fl > 2;
      const ww = Math.min(62, bw * 0.3), wh = fh * (f === 0 ? 0.62 : top ? 0.46 : 0.62), y1 = yb - fh * (f === 0 ? 0.12 : 0.2), y0 = y1 - wh;
      if (isDoor || (f === 0 && shop)) { // porte de bois ou vitrine, arc de pierre
        const dw = isDoor ? 74 : Math.min(118, bw * 0.62), dy = yb - fh * 0.76; g.fillStyle = stone; g.beginPath(); g.roundRect(cx - dw / 2 - 11, dy - 13, dw + 22, yb - dy + 13, [dw / 2.4, dw / 2.4, 0, 0]); g.fill();
        g.fillStyle = isDoor ? css(door) : '#4a3a40'; g.beginPath(); g.roundRect(cx - dw / 2, dy, dw, yb - dy, [dw / 2.8, dw / 2.8, 0, 0]); g.fill();
        if (isDoor) { g.fillStyle = css(door, 0.72); for (let k = 1; k < 5; k++) g.fillRect(cx - dw / 2 + k * dw / 5, dy + 10, 2.5, yb - dy); g.fillStyle = css(door, 1.3); g.fillRect(cx - dw / 2 + 6, dy + (yb - dy) * 0.55, dw - 12, 4); g.fillStyle = '#d9b260'; g.beginPath(); g.arc(cx + dw * 0.3, yb - (yb - dy) * 0.42, 4, 0, 6.3); g.fill(); }
        else { g.fillStyle = 'rgba(255,196,110,.9)'; g.fillRect(cx - dw / 2 + 9, dy + 22, dw - 18, (yb - dy) * 0.52); g.fillStyle = css(shut, 0.9); g.fillRect(cx - 3, dy + 10, 6, yb - dy); g.fillRect(cx - dw / 2 + 4, yb - (yb - dy) * 0.3, dw - 8, 6); }
        g.fillStyle = 'rgba(80,46,60,.28)'; g.fillRect(cx - dw / 2, dy + 2, 8, yb - dy); continue;
      }
      g.fillStyle = stone; g.fillRect(cx - ww / 2 - 8, y0 - 9, ww + 16, wh + 17); g.fillStyle = css(0xc4b08c); g.fillRect(cx - ww / 2 - 13, y1 + 5, ww + 26, 8); // encadrement et appui
      const lit = r() < 0.3; g.fillStyle = lit ? '#ffcf86' : r() < 0.5 ? '#6b6474' : '#7d6a70'; g.fillRect(cx - ww / 2, y0, ww, wh); if (!lit) { g.fillStyle = 'rgba(255,190,140,.38)'; g.beginPath(); g.moveTo(cx - ww / 2, y0 + wh * 0.6); g.lineTo(cx + ww / 2, y0); g.lineTo(cx - ww / 2, y0); g.fill(); }
      g.fillStyle = css(0xe9dcc0); g.fillRect(cx - 2.5, y0, 5, wh); g.fillRect(cx - ww / 2, y0 + wh * 0.38, ww, 4); g.fillStyle = 'rgba(70,40,58,.45)'; g.fillRect(cx - ww / 2, y0, ww, 6);
      const closed = r() < 0.14, sw = ww * 0.52; for (const s of [-1, 1]) { const x = closed ? (s < 0 ? cx - ww / 2 : cx) : s < 0 ? cx - ww / 2 - 7 - sw : cx + ww / 2 + 7, W = closed ? ww / 2 : sw;
        g.fillStyle = 'rgba(80,46,60,.32)'; g.fillRect(x + 4, y0 + 4, W, wh + 3); g.fillStyle = css(shut, 0.95 + r() * 0.1); g.fillRect(x, y0 - 2, W, wh + 4); g.fillStyle = css(shut, 0.78); for (let k = 1; k < 11; k++) g.fillRect(x + 4, y0 + k * wh / 11, W - 8, 2.5); g.fillStyle = css(shut, 1.16); g.fillRect(x, y0 - 2, 3, wh + 4); }
    }
    g.restore();
  });
}, false);
const texCanvas = () => tex('awning', 128, 32, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f1e4c8' : '#c07a52'; g.fillRect(k * 16, 0, 16, h); } g.fillStyle = 'rgba(100,60,70,.25)'; g.fillRect(0, 24, w, 8); });
// grands nuages peints : masses mauves, bords découpés, liseré clair du côté du soleil
export const texPaintCloud = v => tex('pcloud' + v, 512, 256, (g, w, h) => {
  const r = rnd(500 + v * 31), B = []; const n = 13 + v * 3; for (let i = 0; i < n; i++) { const t = r(), R = 20 + 42 * Math.sin(Math.PI * (0.12 + 0.76 * t)) * (0.55 + r() * 0.6); B.push([48 + t * (w - 96), h - 54 - R * 0.75 - r() * 34 * Math.sin(Math.PI * t), R]); }
  const blot = (x, y, R, c) => { g.fillStyle = c; g.beginPath(); const m = 26, p = r() * 6; for (let k = 0; k <= m; k++) { const a = k / m * 6.283, q = R * (1 + 0.09 * Math.sin(a * 5 + p) + 0.07 * Math.sin(a * 9 + p * 2) + (r() - 0.5) * 0.09); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.12, y + Math.sin(a) * q * 0.9); } g.fill(); };
  for (const [x, y, R] of B) blot(x, y, R + 5, '#f6bd88'); for (const [x, y, R] of B) blot(x + 1, y + 6, R, '#dfa07a'); for (const [x, y, R] of B) blot(x + 3, y + 15, R * 0.93, '#c08a6e'); for (const [x, y, R] of B) blot(x + 3, y + 28, R * 0.76, '#a97968');
  g.globalCompositeOperation = 'destination-out'; const gr = g.createLinearGradient(0, h - 66, 0, h - 14); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, h - 66, w, 66); g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 9; i++) blot(20 + r() * (w - 40), 22 + r() * 90, 2 + r() * 7, '#eab286'); // lambeaux détachés
}, false);

/* ---------- Formes ---------- */
// fusion avec une couleur par morceau : [[géométrie, couleur], …]
function fuse(L) {
  const G = L.map(([g, c]) => [g.index ? g.toNonIndexed() : g, hex(c)]), n = G.reduce((a, [g]) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of G) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); for (let k = 0; k < g.attributes.position.count; k++) C.set([c.r, c.g, c.b], (o + k) * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) out.setAttribute(k, new THREE.BufferAttribute(a, 3)); return out;
}
const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const cyl = (a, b, h, s, x = 0, y = 0, z = 0) => { const g = new THREE.CylinderGeometry(a, b, h, s); g.translate(x, y, z); return g; };
function raw(pos, nor, uv, col) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; }
// masse de feuillage (rayon 1) : cartes de feuilles autour d'un cœur sombre ; normales en boule pour une lumière douce
function leafGeo(seed, n = 15) {
  const r = rnd(seed), pos = [], nor = [], uv = [], col = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const shade = y => { const t = smooth(-0.75, 0.75, y); return [0.62 + 1.25 * t, 0.7 + 1.2 * t, 0.72 + 0.6 * t]; };
  const vert = (p, u, w) => { pos.push(p.x, p.y, p.z); const m = Math.hypot(p.x, p.y + 0.8, p.z) || 1; nor.push(p.x / m, (p.y + 0.8) / m, p.z / m); uv.push(u, w); col.push(...shade(p.y)); };
  const core = new THREE.IcosahedronGeometry(0.56, 0), cp = core.attributes.position; for (let k = 0; k < cp.count; k++) { v.fromBufferAttribute(cp, k); vert(v, 0.5, 0.5); }
  for (let k = 0; k < n; k++) { const y = 1 - 1.7 * (k + 0.5) / n, q = Math.sqrt(Math.max(0, 1 - y * y)), t = k * 2.4 + r() * 0.5; v.set(Math.cos(t) * q, y, Math.sin(t) * q); c.copy(v).multiplyScalar(0.5 + r() * 0.14); c.y *= 0.82;
    v.x += (r() - 0.5) * 0.8; v.y += (r() - 0.5) * 0.6; v.z += (r() - 0.5) * 0.8; v.normalize(); a.set(-v.z, 0.001, v.x).normalize(); b.crossVectors(v, a); const s = 0.5 + r() * 0.2, w = r() * 6.283, A = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)).multiplyScalar(s), B = b.clone().multiplyScalar(Math.cos(w)).addScaledVector(a, -Math.sin(w)).multiplyScalar(s);
    const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [c.clone().addScaledVector(A, x).addScaledVector(B, z), (x + 1) / 2, (z + 1) / 2]); for (const o of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) vert(...Q[o]); }
  return raw(pos, nor, uv, col);
}
// pilier de grès (rayon 1, hauteur 1) : couches horizontales en ressaut, sommet moussu
function mesaGeo(seed) {
  const r = rnd(seed), N = 11, L = 9, pos = [], uv = [], col = [], ang = [], ar = []; for (let k = 0; k < N; k++) { ang.push((k + (r() - 0.5) * 0.7) / N * 6.283); ar.push(0.8 + r() * 0.36); }
  const ROCK = [0xa09284, 0x8b7f78, 0xb3a28c, 0x7d7274, 0x978a7e].map(hex), MOSS = hex(0x9cb450), DARK = hex(0x645a66);
  const ys = [0]; for (let k = 0; k < L; k++) ys.push(ys[k] + 0.5 + r()); const H = ys[L]; const pt = (k, f, y) => [Math.cos(ang[k % N]) * ar[k % N] * f, y, Math.sin(ang[k % N]) * ar[k % N] * f];
  const tri = (a, b, c, ca, cb, cc, u) => { pos.push(...a, ...b, ...c); uv.push(...u); for (const q of [ca, cb, cc]) col.push(q.r, q.g, q.b); }, quad = (a, b, c, d, lo, hi, k, y0, y1) => { const u0 = k * 0.42, u1 = u0 + 0.42; tri(a, c, b, lo, hi, lo, [u0, y0 * 2.2, u1, y1 * 2.2, u1, y0 * 2.2]); tri(a, d, c, lo, hi, hi, [u0, y0 * 2.2, u0, y1 * 2.2, u1, y1 * 2.2]); };
  let f = 1.04; for (let l = 0; l < L; l++) { const y0 = ys[l] / H, y1 = ys[l + 1] / H, c = ROCK[Math.floor(r() * 5)], lo = c.clone().lerp(DARK, 0.55), f1 = f * (0.965 + r() * 0.03), nf = l === L - 1 ? 0 : Math.max(0.62, f1 * (0.88 + r() * 0.17));
    for (let k = 0; k < N; k++) { const top = r() < 0.55 ? MOSS : c; quad(pt(k, f, y0), pt(k + 1, f, y0), pt(k + 1, f1, y1), pt(k, f1, y1), lo, c, k, y0, y1);
      if (l < L - 1) quad(pt(k, f1, y1), pt(k + 1, f1, y1), pt(k + 1, nf, y1), pt(k, nf, y1), nf < f1 ? top : DARK, nf < f1 ? top : DARK, k, y1, y1); else tri(pt(k, f1, y1), [0, 1.03, 0], pt(k + 1, f1, y1), MOSS, MOSS, MOSS, [0, 0, 0.1, 0.1, 0.2, 0]); }
    f = nf; }
  return raw(pos, null, uv, col);
}
// travée de viaduc : 12 m de long, arche en plein cintre ; le tablier est à y = 0
function vaultGeo(wid, H = 26) {
  const s = new THREE.Shape(), a = 4.6, y = -2.2 - a; s.moveTo(-6, 0); s.lineTo(-6, -H); s.lineTo(-a, -H); s.lineTo(-a, y); for (let k = 1; k < 14; k++) { const t = Math.PI * (1 - k / 14); s.lineTo(Math.cos(t) * a, y + Math.sin(t) * a); } s.lineTo(a, y); s.lineTo(a, -H); s.lineTo(6, -H); s.lineTo(6, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: wid, bevelEnabled: false }); g.translate(0, 0, -wid / 2); g.rotateY(-Math.PI / 2); const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) / 4.4, u.getY(k) / 2.6); return g;
}
// mur percé d'arcades (n arches), l'ouverture va jusqu'au sol ; épaisseur selon x
function arcadeGeo(W, H, n, a, spring, dep, k = 3.2) {
  const s = new THREE.Shape(), p = W / n; s.moveTo(-W / 2, H); s.lineTo(-W / 2, 0); for (let i = 0; i < n; i++) { const c = -W / 2 + (i + 0.5) * p; s.lineTo(c - a, 0); s.lineTo(c - a, spring); for (let j = 1; j < 12; j++) { const t = Math.PI * (1 - j / 12); s.lineTo(c + Math.cos(t) * a, spring + Math.sin(t) * a); } s.lineTo(c + a, spring); s.lineTo(c + a, 0); } s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: false }); g.translate(0, 0, -dep / 2); g.rotateY(-Math.PI / 2); const u = g.attributes.uv; for (let q = 0; q < u.count; q++) u.setXY(q, u.getX(q) / k, u.getY(q) / (k * 0.6)); return g;
}
// maison unité : façade vers -x, une des huit façades peintes 
function houseGeo(c) {
  const e = 2 / 2048, u0 = (c % 4) / 4 + e, u1 = (c % 4 + 1) / 4 - e, v1 = 1 - Math.floor(c / 4) / 2 - e, v0 = v1 - 0.5 + e * 2, pos = [], uv = [], q = (a, b, cc, d, U) => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...[a, b, cc, d][k]); uv.push(...U[k]); } }, F = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const h = 0.5; q([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], F); q([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], F); q([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], F); q([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], F); return raw(pos, null, uv);
}
function roofGeo() { // toit à deux pentes, faîte le long de la rue ; un léger débord
  const pos = [], uv = [], q = (a, b, c, d, U) => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...[a, b, c, d][k]); uv.push(...U[k]); } }, x = 0.56, z = 0.52, y = -0.06, U = [[0, 0], [3, 0], [3, 2], [0, 2]];
  q([-x, y, -z], [-x, y, z], [0, 1, z], [0, 1, -z], U); q([x, y, z], [x, y, -z], [0, 1, -z], [0, 1, z], U); q([-x, y - 0.1, -z], [-x, y - 0.1, z], [-x, y, z], [-x, y, -z], [[0, 0], [3, 0], [3, 0.1], [0, 0.1]]); q([-x, y - 0.1, z], [-x, y - 0.1, -z], [-0.45, y - 0.02, -z], [-0.45, y - 0.02, z], [[0, 0], [0.01, 0], [0.01, 0.01], [0, 0.01]]); return raw(pos, null, uv);
}
const gableGeo = () => raw([-0.5, 0, 0.5, 0.5, 0, 0.5, 0, 0.93, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, 0, 0.93, -0.5]);

function provenceShapes() {
  const blade = (() => { const r = rnd(3), p = [], c = []; for (let k = 0; k < 11; k++) { const a = r() * 6.283, d = r() * 0.16, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.32 + r() * 0.42, b = r() * 6.283, w = 0.022, lx = (r() - 0.5) * 0.28, lz = (r() - 0.5) * 0.28; p.push(x - Math.cos(b) * w, 0, z - Math.sin(b) * w, x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + lx, h, z + lz); c.push(0.8, 0.84, 0.7, 0.8, 0.84, 0.7, 1.75, 1.65, 1.2); } const n = []; for (let k = 0; k < p.length / 3; k++) n.push(0, 0.8, 0.6); return raw(p, n, null, c); })();
  return { blade };
}
export function provenceKit(toon, stone) {
  const M = {
    leaf: toon({ color: 0xffffff, map: texLeaf(), alphaTest: 0.45, vertexColors: true }), mesa: toon({ color: new THREE.Color(1.3, 1.3, 1.36), map: texStrata(), vertexColors: true }), blade: toon({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }), trunk: toon({ color: 0x75665a }),
    vault: toon({ color: 0xa8949a, map: stone }), stone: toon({ color: 0xf0e2c6, map: stone }), face: toon({ color: 0xffffff, map: texFacades() }), roof: toon({ color: 0xffffff, map: texTiles(), side: THREE.DoubleSide }), plain: toon({ color: 0xffffff }), bits: toon({ color: 0xffffff, vertexColors: true }), awn: toon({ color: 0xffffff, map: texCanvas(), side: THREE.DoubleSide }),
    pave: toon({ color: 0xffffff, map: texPaving() }), turf: (() => { const t = texTurf(); t.repeat.set(4 / 9.4, 4 / 32); t.offset.set(0.5, 0); return toon({ color: 0xffffff, map: t, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); })(), floor: toon({ color: 0x7c8c46, side: THREE.DoubleSide }), water: new THREE.MeshBasicMaterial({ color: 0xf0b78c })
  };
  const { blade } = provenceShapes();
  const cyp = (() => { const g = new THREE.LatheGeometry([[0.05, 0.3], [0.62, 0.9], [0.78, 2.2], [0.66, 4], [0.42, 5.8], [0.02, 7.6]].map(([x, y]) => new THREE.Vector2(x, y)), 9).toNonIndexed(), p = g.attributes.position, c = [], n = p.count; for (let k = 0; k < n; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), q = 1 + 0.16 * Math.sin(Math.atan2(z, x) * 5 + y * 3.1); p.setXYZ(k, x * q, y, z * q); const t = 0.95 + 0.6 * smooth(0, 6, y) + 0.2 * Math.sin(y * 5 + x * 9); c.push(t, t, t); } g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })();
  const lathe = (L, s) => new THREE.LatheGeometry(L.map(([x, y]) => new THREE.Vector2(x, y)), s);
  const cafe = (() => { const L = [[cyl(0.42, 0.42, 0.05, 12, 0, 0.74), 0xe9dcc0], [cyl(0.035, 0.035, 0.74, 5, 0, 0.37), 0x4a4048], [cyl(0.24, 0.26, 0.04, 8, 0, 0.02), 0x4a4048], [cyl(0.05, 0.06, 0.16, 6, 0.08, 0.84, 0.1), 0xb5653f]]; for (const a of [0.3, 2.4, 4.4]) { const x = Math.cos(a) * 0.82, z = Math.sin(a) * 0.82, add = (g, c) => { g.rotateY(-a); g.translate(x, 0, z); L.push([g, c]); }; add(box(0.4, 0.05, 0.4, 0, 0.45), 0xa8754a); add(box(0.05, 0.46, 0.4, 0.19, 0.7), 0x8f6040); for (const [p, q] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) add(box(0.04, 0.45, 0.04, p, 0.22, q), 0x6e4a34); } return fuse(L); })();
  const parasol = fuse([[cyl(0.03, 0.03, 2.5, 5, 0, 1.25), 0x6e4a34], [(() => { const g = new THREE.ConeGeometry(1.45, 0.55, 8); g.translate(0, 2.5, 0); return g; })(), 0xf0dfbc]]);
  const pot = fuse([[lathe([[0.02, 0], [0.24, 0], [0.34, 0.46], [0.38, 0.46], [0.38, 0.54], [0.02, 0.54]], 9), 0xbd6f49]]);
  const lamp = fuse([[cyl(0.05, 0.08, 3.4, 6, 0, 1.7), 0x4b4352], [box(0.3, 0.42, 0.3, 0, 3.6), 0xffd490], [(() => { const g = new THREE.ConeGeometry(0.3, 0.26, 4); g.rotateY(0.785); g.translate(0, 3.94, 0); return g; })(), 0x4b4352]]);
  const fountain = fuse([ // bassin à huit pans, vasque, et une figure drapée de pierre sur son socle
    [lathe([[3.1, 0], [3.1, 0.24], [2.75, 0.24], [2.75, 0.85], [2.95, 0.88], [2.95, 1.04], [2.5, 1.04], [2.5, 0.3], [0, 0.3]], 8), 0xd3c2a0], [lathe([[0.85, 0.3], [0.8, 0.7], [0.5, 0.9], [0.46, 1.9], [0.62, 2.05], [1.5, 2.3], [1.56, 2.42], [0.6, 2.42]], 12), 0xc4b190],
    [box(0.95, 0.9, 0.95, 0, 2.85), 0xd9c9a8], [box(1.15, 0.12, 1.15, 0, 3.34), 0xe2d4b6], [lathe([[0.02, 3.4], [0.44, 3.4], [0.36, 3.9], [0.26, 4.35], [0.31, 4.75], [0.27, 5.02], [0.09, 5.1], [0.09, 5.2], [0.02, 5.2]], 9), 0xb8ab98], [(() => { const g = new THREE.IcosahedronGeometry(0.19, 1); g.translate(0, 5.34, 0); return g; })(), 0xb8ab98], [(() => { const g = new THREE.CapsuleGeometry(0.075, 0.6, 2, 6); g.rotateZ(-0.75); g.translate(0.42, 4.55, 0); return g; })(), 0xb0a390], [lathe([[0.03, 4.0], [0.13, 4.04], [0.17, 4.22], [0.08, 4.36], [0.12, 4.42]], 7).translate(0.68, 0.2, 0), 0xa89a86]]);
  const pool = (() => { const g = new THREE.CircleGeometry(2.5, 8); g.rotateX(-Math.PI / 2); g.translate(0, 0.84, 0); return g; })();
  const awning = raw([-1.5, 2.45, -1.7, -1.5, 2.45, 1.7, 0, 3.15, 1.7, -1.5, 2.45, -1.7, 0, 3.15, 1.7, 0, 3.15, -1.7], null, [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
  const gatePts = arcadeGeo(23, 12.6, 1, 5.7, 3.6, 5, 4.4); // porte de la vieille ville : la route passe dessous
  const G = { leaf: leafGeo(5), leaf2: leafGeo(12, 13), mesa0: mesaGeo(3), mesa1: mesaGeo(8), mesa2: mesaGeo(14), blade, cyp, trunk: (() => { const g = new THREE.CylinderGeometry(0.1, 0.2, 3.4, 6); g.translate(0, 1.7, 0); return g; })(), vault: vaultGeo(10.9), pierB: box(11.6, 27, 3.4, 0, -13.55), ledge: box(0.5, 0.34, 12.1, 0, -0.32), roof: roofGeo(), gable: gableGeo(), chim: fuse([[box(0.7, 1.3, 0.5, 0, 0.65), 0xcbb18c], [box(0.85, 0.12, 0.65, 0, 1.32), 0xb0603e]]), arcade: arcadeGeo(8.2, 3.7, 2, 1.5, 1.7, 0.6), gate: gatePts, cafe, parasol, pot, lamp, fountain, pool, awning };
  FACES.forEach((f, c) => { G['h' + c] = houseGeo(c); });
  const matOf = { leaf: M.leaf, leaf2: M.leaf, mesa0: M.mesa, mesa1: M.mesa, mesa2: M.mesa, blade: M.blade, cyp: M.bits, trunk: M.trunk, vault: M.vault, pierB: M.vault, ledge: M.plain, roof: M.roof, gable: M.plain, chim: M.bits, arcade: M.stone, gate: M.stone, cafe: M.bits, parasol: M.bits, pot: M.bits, lamp: M.bits, fountain: M.bits, pool: M.water, awning: M.awn };
  FACES.forEach((f, c) => { matOf['h' + c] = M.face; });
  const C = L => L.map(hex);
  return { G, M, matOf, col: { leaf: C([0x7f9f38, 0x6c8f33, 0x91a844, 0x5d7f33, 0x809a3c]), dark: C([0x587a36, 0x4c6d34, 0x66873a]), gold: C([0xc7b45c, 0xb9ab54, 0xd6c06c, 0x9aa24a]), green: C([0x86a042, 0x769438, 0x9aac4c]), cyp: C([0x4d6b3a, 0x456238, 0x587642]), rock: C([0xffffff, 0xf0e2dc, 0xffeedd, 0xe4dadd]), tile: C([0xffffff, 0xf4e2d6, 0xffeedc, 0xecd6cc]), bloom: C([0xd98a94, 0xe6a07a, 0xc98aa8]) } };
}

/* ---------- Forêt peinte (sentiers) : mêmes emplacements qu'avant, nouvelles formes ---------- */
// rameau de conifère : aiguilles tombantes le long d'une branche
const texBough = () => tex('bough', 256, 256, (g, w, h) => {
  const r = rnd(88); g.lineCap = 'round';
  for (let i = 0; i < 620; i++) { const t = Math.pow(r(), 0.85), x = 128 + (r() - 0.5) * 2 * (18 + 96 * t) * (0.55 + 0.45 * r()), y = 6 + t * 226, v = Math.round(150 + r() * 80 + (i > 430 ? 22 : 0)); g.strokeStyle = `rgb(${v},${v},${Math.round(v * 0.95)})`; g.lineWidth = 5 + r() * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - 128) * 0.12 + (r() - 0.5) * 8, y + 12 + r() * 16); g.stroke(); }
}, false);
function mergeCards(L) { // [[géométrie avec uv et couleurs, x, y, z, échelle, tour], …]
  const pos = [], nor = [], uv = [], col = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0);
  for (const [g, x, y, z, s, t] of L) { q.setFromAxisAngle(U, t || 0); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * 0.86, s)); const A = g.attributes; for (let k = 0; k < A.position.count; k++) { v.fromBufferAttribute(A.position, k).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, k).applyQuaternion(q); nor.push(v.x, v.y, v.z); uv.push(A.uv.getX(k), A.uv.getY(k)); col.push(A.color.getX(k), A.color.getY(k), A.color.getZ(k)); } }
  return raw(pos, nor, uv, col);
}
function firGeo(seed) { // conifère : cinq étages de rameaux qui se recouvrent autour d'un cœur sombre
  const r = rnd(seed), pos = [], nor = [], uv = [], col = []; const vert = (p, n, u, w, c) => { pos.push(...p); const l = Math.hypot(...n); nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(u, w); col.push(c, c * 1.03, c * 0.92); };
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, b = (k + 1) / 7 * 6.283, R = 0.72; for (const [x, y, z] of [[Math.cos(b) * R, 1.05, Math.sin(b) * R], [Math.cos(a) * R, 1.05, Math.sin(a) * R], [0, 5.1, 0]]) vert([x, y, z], [x, 0.9, z + 0.01], 0.5, 0.45, 1.05); }
  const T = 6; for (let t = 0; t < T; t++) { const f = t / (T - 1), y = 1.75 + f * 3.35, R = 1.72 * (1 - f * 0.8), n = Math.round(8 - f * 3), dy = 0.95 - f * 0.25; for (let k = 0; k < n; k++) { const a = (k + (t % 2) * 0.5 + (r() - 0.5) * 0.3) / n * 6.283, w = 3.6 / n * (0.95 + r() * 0.2), R2 = R * (0.9 + r() * 0.22), at = (d, q, h) => [Math.cos(a + q) * d, h, Math.sin(a + q) * d];
      const hw = R2 * w * 0.42, sx = -Math.sin(a) * hw, sz = Math.cos(a) * hw, c0 = at(0.04, 0, y + 0.5), c1 = at(R2, 0, y - dy), A = [c0[0] - sx, c0[1], c0[2] - sz], B = [c0[0] + sx, c0[1], c0[2] + sz], C = [c1[0] + sx, c1[1], c1[2] + sz], D = [c1[0] - sx, c1[1], c1[2] - sz], N = [Math.cos(a) * 0.8, 1.5, Math.sin(a) * 0.8], hi = 2.1 + f * 0.4, lo = 1.5 + f * 0.4, V = [[A, 0, 1, lo * 0.75], [B, 1, 1, lo * 0.75], [C, 1, 0, hi], [D, 0, 0, hi]]; for (const o of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) vert(V[o][0], N, V[o][1], V[o][2], V[o][3]); } }
  return raw(pos, nor, uv, col);
}
export function forestKit(toon) {
  const l1 = leafGeo(5), l2 = leafGeo(12, 13), M = { leaf: toon({ color: 0xffffff, map: texLeaf(), alphaTest: 0.45, vertexColors: true }), fir: toon({ color: 0xffffff, map: texBough(), alphaTest: 0.4, vertexColors: true }), blade: toon({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }), rock: toon({ color: 0xffffff, vertexColors: true }), mesa: toon({ color: new THREE.Color(1.3, 1.3, 1.36), map: texStrata(), vertexColors: true }), trunk: toon({ color: 0x8a7a6a }) };
  const rock = (() => { const r = rnd(31), g = new THREE.IcosahedronGeometry(0.62, 1), p = g.attributes.position, seen = {}, c = [], a = hex(0xffffff), b = hex(0x8d7f88), m = hex(0xa9bd62); for (let k = 0; k < p.count; k++) { const key = [p.getX(k), p.getY(k), p.getZ(k)].map(x => x.toFixed(2)).join(), f = seen[key] || (seen[key] = 0.78 + r() * 0.4); p.setXYZ(k, p.getX(k) * f, Math.max(-0.1, p.getY(k) * f * 0.95) + 0.2, p.getZ(k) * f); } g.computeVertexNormals(); const n = g.attributes.normal; for (let k = 0; k < p.count; k++) { const q = n.getY(k) > 0.72 && r() < 0.85 ? m : a.clone().lerp(b, 1 - smooth(0, 0.65, p.getY(k))); c.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; })();
  const K = provenceShapes();
  return { M, geo: { fir: firGeo(6), crown: mergeCards([[l1, 0, 5.5, 0, 1.75, 0], [l2, 1.15, 4.7, 0.45, 1.25, 1], [l1, -1.05, 4.8, -0.5, 1.3, 2], [l2, 0.2, 4.4, -1.1, 1.15, 3]]), bush: mergeCards([[l1, 0, 0.42, 0, 0.72, 0], [l2, 0.5, 0.3, 0.2, 0.5, 1]]), blade: K.blade, rock, mesa: mesaGeo(8), clump: l1 },
    col: { fir: [0x55753a, 0x4b6a38, 0x64823e, 0x48663c, 0x5d7c3a], leaf: [0x7f9f38, 0x91a844, 0x6f9234, 0xa8ac46, 0xc09a42], bush: [0x7f9f38, 0x6c8f33, 0x8a9c3e], grass: [0xc7b45c, 0xb0b050, 0x93a648, 0xd0bc66], rock: [0xc2b2a2, 0xb3a59c, 0xcfbfa8, 0xa59a98] } };
}

/* ---------- Terrain : village plat, viaducs au-dessus du vide, falaise d'un côté et mer de l'autre ---------- */
export function coastGround({ P, D, STEP, EDGE, seaY }) {
  const VL = Math.min(230, D * 0.24), via = []; // viaducs : 144 m, loin du village
  for (let d = D < 9000 ? D * 0.42 : 1900; d < D - VL - 220; d += 3800) if (d > VL + 160) { const i0 = Math.round((d - 72) / STEP / 3) * 3; via.push([i0, i0 + 36]); }
  const ramp = (L, x) => { for (let k = 1; k < L.length; k++) if (x <= L[k][0]) { const [a, p] = L[k - 1], [b, q] = L[k]; return p + (q - p) * Math.max(0, (x - a) / (b - a)); } return L[L.length - 1][1]; };
  const village = i => { const d = i * STEP; return 1 - smooth(VL - 8, VL + 26, Math.min(d, D - d)); };
  const over = i => { for (const [a, b] of via) if (i >= a - 4 && i <= b + 4) return i >= a && i <= b ? 1 : i < a ? (i - a + 4) / 4 : (b + 4 - i) / 4; return 0; };
  const CL = [[5.4, 0], [9, 0.25], [16, 2.2], [30, 11], [60, 23], [120, 30]], VR = [[5.4, 0], [30, 0], [60, 8], [120, 22]], VS = [[5.4, 0], [30, 0], [60, -30], [120, -40]], WO = [[5.4, 0], [30, 0], [60, 5], [120, 22]];
  const n = i => Math.sin(i * 0.31) * 0.5 + Math.sin(i * 0.083 + 2) * 0.5;
  const y = (i, l) => { const far = Math.abs(l), b = P.y[i] - 0.05, e = far - EDGE, low = l > 45 ? seaY - 1.5 : seaY + 0.6, v = village(i), o = over(i);
    let h = l > 0 ? Math.max(low, b - e * 0.95 - Math.max(0, far - 30) * 0.3) : b + ramp(CL, far) * (1 + 0.22 * n(i));
    if (v > 0) h += ((l > 0 ? Math.max(low, b + ramp(VS, far)) : b + ramp(VR, far)) - h) * v;
    if (o > 0) h += (Math.max(low, b - 24) + (l < 0 ? ramp(WO, far) : 0) - h) * o; return h; };
  return { y, village, over, via, VL, hole: i => over(i) > 0.99 && over(i + 1) > 0.99 };
}

/* ---------- Nature le long de la côte (appelé pour chaque morceau de route) ---------- */
export function coastNature(X, c) {
  const { P, a, b, r, STEP, HW, groundY, inst, grp, ground, seaY } = c, { G, matOf, col, M } = X, A = {}, up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), eu = new THREE.Euler();
  const one = L => L[Math.floor(r() * L.length)], WL = HW + 0.32;
  const add = (k, x, y, z, ry, sx, sy, sz, cl, rx = 0) => { q.setFromEuler(eu.set(rx, ry, 0, 'YXZ')); m4.compose(v.set(x, y, z), q, sc.set(sx, sy, sz)); (A[k] = A[k] || { m: [], c: [] }).m.push(m4.clone()); if (cl) A[k].c.push(cl); };
  const at = (i, lat, dz) => { const h = P.h[i]; return [P.x[i] + Math.cos(h) * lat + Math.sin(h) * dz, P.z[i] - Math.sin(h) * lat + Math.cos(h) * dz]; };
  const bush = (x, y, z, s, L = col.leaf, f = 0.8) => add(r() < 0.5 ? 'leaf' : 'leaf2', x, y, z, r() * 6.283, s, s * f * (0.9 + r() * 0.25), s, one(L));
  const tree = (x, y, z, s) => { add('trunk', x, y - 0.2, z, r() * 6, s, s, s); const L = r() < 0.5 ? col.leaf : col.dark; bush(x, y + 3.9 * s, z, 1.75 * s, L); bush(x + 1.05 * s, y + 3.2 * s, z + 0.4 * s, 1.2 * s, L); bush(x - 0.95 * s, y + 3.35 * s, z - 0.5 * s, 1.25 * s, L); };
  const mesa = (x, y, z, R, H, green, face = null) => { add('mesa' + Math.floor(r() * 3), x, y, z, r() * 6.283, R, H, R * (0.85 + r() * 0.3), one(col.rock)); for (let k = 0; k < green; k++) { const t = face == null ? r() * 6.283 : face + (r() - 0.5) * 3.4, f = 0.15 + Math.pow(r(), 0.8) * 0.85, s = 0.9 + r() * r() * 2.4, n = 1 + Math.floor(r() * 3); for (let j = 0; j < n; j++) { const u = t + j * 0.22, w = R * (0.92 - f * 0.26); bush(x + Math.cos(u) * w, y + H * f - j * s * 0.75, z + Math.sin(u) * w, s * (1 - j * 0.14), r() < 0.7 ? col.leaf : col.dark, 0.72); } } bush(x, y + H * 1.02, z, R * 0.62, col.leaf, 0.4); };
  for (let i = a; i < b; i++) {
    const vi = ground.village(i), ov = ground.over(i), y0 = P.y[i] - 0.05, wall = vi < 0.02 && ov === 0;
    // herbes hautes, dorées au pied de la falaise, vertes contre les parapets
    if (ov < 0.3) for (const s of [-1, 1]) { const n = vi > 0.5 ? 1 : 5; for (let k = 0; k < n; k++) { const [x, z] = at(i, s * (HW - 0.1 - r() * 0.5), r() * STEP), t = 0.7 + r() * 0.7; add('blade', x, y0 + 0.05, z, r() * 6, t, t * 0.9, t, one(col.green)); } }
    if (wall) {
      for (let k = 0; k < 9; k++) { const l = -(WL + 0.6 + r() * 6.5), [x, z] = at(i, l, r() * STEP), t = 1 + r() * 1.1; add('blade', x, groundY(i, l), z, r() * 6, t, t, t, one(col.gold)); }
      // paroi : piliers de grès serrés, couverts de feuillage, avec des ouvertures
      const open = Math.sin(i * 0.052 + 1.3) + 0.5 * Math.sin(i * 0.021) < -0.85;
      if (i % 2 === 0 && !open) { const R = 4 + r() * 3.6, l = -(9.6 + R * 0.95 + r() * 2.5), H = 11 + r() * 15, [x, z] = at(i, l, r() * STEP); mesa(x, groundY(i, l) - 2.5, z, R, H, 12, -P.h[i] - (r() < 0.6 ? 0.5 : 0)); }
      if (i % 4 === 1) { const R = 7 + r() * 5, l = -(27 + r() * 14), H = 20 + r() * 22, [x, z] = at(i, l, 0); mesa(x, groundY(i, l) - 6, z, R, H, 8, -P.h[i] - 0.5); }
      for (let k = 0; k < 2; k++) if (r() < 0.8) { const l = -(WL + 3.6 + r() * 5), [x, z] = at(i, l, r() * STEP); bush(x, groundY(i, l) + 0.35, z, 0.7 + r() * 0.95, r() < 0.6 ? col.leaf : col.dark); }
      if (r() < (open ? 0.45 : 0.1)) { const l = -(WL + 5 + r() * 9), [x, z] = at(i, l, 0); tree(x, groundY(i, l), z, 0.95 + r() * 0.5); }
      // côté mer : fourrés sous le parapet et arbres en contrebas
      for (let k = 0; k < 2; k++) if (r() < 0.6) { const l = WL + 1.6 + r() * 9, [x, z] = at(i, l, r() * STEP); bush(x, groundY(i, l) + 0.3, z, 0.9 + r() * 1.3, r() < 0.5 ? col.leaf : col.dark); }
      if (r() < 0.07) { const l = WL + 3 + r() * 4, [x, z] = at(i, l, 0); tree(x, groundY(i, l), z, 1 + r() * 0.35); }
      // lierre sur les murets
      for (const s of [-1, 1]) if (r() < 0.12) { const [x, z] = at(i, s * (WL + 0.12), r() * STEP); bush(x, y0 + 0.72, z, 0.42 + r() * 0.35); if (r() < 0.6) bush(x, y0 + 0.3, z, 0.4 + r() * 0.3, col.dark); }
    }
    // aiguilles de grès dans la mer
    if (vi < 0.5 && r() < 0.055) { const l = 48 + r() * 85, [x, z] = at(i, l, 0), R = 4 + r() * 7; mesa(x, seaY - 2, z, R, 12 + r() * 26, 5); }
    // viaduc : une travée tous les 12 m
    if (ov === 1 && (i - ground.via.find(z => i >= z[0] && i <= z[1])[0]) % 3 === 0 && i + 3 < P.n && ground.over(i + 3) === 1) { const j = i + 3, dx = P.x[j] - P.x[i], dz = P.z[j] - P.z[i], dy = P.y[j] - P.y[i], L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), pt = -Math.atan2(dy, L), mx = (P.x[i] + P.x[j]) / 2, my = (P.y[i] + P.y[j]) / 2 - 0.14, mz = (P.z[i] + P.z[j]) / 2;
      add('vault', mx, my, mz, ry, 1, 1, L / 12 * 1.01, null, pt); for (const s of [-1, 1]) add('ledge', mx + Math.cos(ry) * s * 5.5, my, mz - Math.sin(ry) * s * 5.5, ry, 1, 1, L / 12, hex(0xc9b6a4), pt); if (r() < 0.6) { const s = r() < 0.5 ? -1 : 1; for (let k = 0; k < 3; k++) bush(P.x[i] + Math.cos(ry) * s * 5.5, my - 1 - k * 1.5, P.z[i] - Math.sin(ry) * s * 5.5, 0.9 + r() * 0.5, col.leaf); } }
    for (const [p, e] of ground.via) if (i === p || i === e) add('pierB', P.x[i], P.y[i] - 0.13, P.z[i], P.h[i], 1, 1, 1);
    if (ov > 0.6) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) if (r() < 0.55) { const l = s * (9 + r() * 34), [x, z] = at(i, l, 0), y = groundY(i, l); if (r() < 0.4) tree(x, y, z, 1.1 + r() * 0.7); else bush(x, y + 0.4, z, 1.3 + r() * 1.5); }
  }
  // sol de la vallée, sous le tablier
  { const p = []; for (let i = a; i < b; i++) if (ground.hole(i)) { const [x0, z0] = at(i, -9, 0), [x1, z1] = at(i, 9, 0), [x2, z2] = at(i + 1, 9, 0), [x3, z3] = at(i + 1, -9, 0), ya = ground.y(i, -9), yb = ground.y(i, 9), yc = ground.y(i + 1, 9), yd = ground.y(i + 1, -9); p.push(x0, ya, z0, x2, yc, z2, x1, yb, z1, x0, ya, z0, x3, yd, z3, x2, yc, z2); }
    if (p.length) { const f = new THREE.Mesh(raw(p), M.floor); f.receiveShadow = true; grp.add(f); } }
  // un second viaduc, au loin, qui traverse la baie : il se voit de côté depuis la route
  if ((a / 50) % 4 === 2 && a * STEP > ground.VL + 60) { const i = a + 25; if (i < P.n - 80 && ground.over(i) === 0 && ground.village(i + 20) === 0) { const h = P.h[i] + 1.8, [x, z] = at(i, 34, 0), dk = Math.max(seaY + 17, P.y[i] - 1.5); for (let k = 0; k < 9; k++) { const X0 = x + Math.sin(h) * (k * 12 + 6), Z0 = z + Math.cos(h) * (k * 12 + 6); add('vault', X0, dk, Z0, h, 0.34, 1, 1.004); for (const s of [-1, 1]) add('ledge', X0 + Math.cos(h) * s * 1.95, dk + 0.7, Z0 - Math.sin(h) * s * 1.95, h, 1, 2.6, 1, hex(0xc9b6a4)); } for (const k of [-0.5, 9.5]) mesa(x + Math.sin(h) * k * 12, seaY - 2, z + Math.cos(h) * k * 12, 11, dk - seaY + 1.5, 12); } }
  flush(X, A, inst);
}
const SWAY = { leaf: 0.5, leaf2: 0.5, blade: 9 }, LOD = { blade: 'd', cafe: 'n', pot: 'n', parasol: 'n' };
function flush(X, A, inst) { for (const k in A) inst(X.G[k], X.matOf[k], A[k].m, A[k].c.length ? A[k].c : null, SWAY[k] || 0, LOD[k], k !== 'blade' && k !== 'pool'); }

/* ---------- Village provençal : au départ (jusqu'à la vieille porte) et à l'arrivée (jusqu'à la place de l'église) ---------- */
export function village(X, c) {
  const { P, D, STEP, at, ground, makeInst, seed } = c, { G, M, col } = X, VL = ground.VL, out = [];
  if (VL < 90) return out;
  for (const end of [0, 1]) {
    const r = rnd(seed + end * 97), grp = new THREE.Group(), A = {}, inst = makeInst(grp), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), one = L => L[Math.floor(r() * L.length)];
    // repère local : d le long de la route (au-delà de l'arrivée, tout droit), lat à gauche (+) ou à droite (-)
    const F = d => { if (d <= D && d >= 0) return at(d); const e = at(d < 0 ? 0 : D), k = d < 0 ? d : d - D; return { x: e.x + Math.sin(e.h) * k, y: e.y, z: e.z + Math.cos(e.h) * k, h: e.h }; };
    const pos = d => end ? D - d : d; // d compté depuis la ligne
    const put = (k, d, lat, y, rot, sx, sy, sz, cl) => { const p = F(d); v.set(p.x + Math.cos(p.h) * lat, p.y + y, p.z - Math.sin(p.h) * lat); q.setFromAxisAngle(up, p.h + rot); m4.compose(v, q, sc.set(sx, sy, sz)); (A[k] = A[k] || { m: [], c: [] }).m.push(m4.clone()); if (cl) A[k].c.push(cl); };
    const bush = (d, lat, y, s, L = col.leaf, f = 0.85, z = 1) => put(r() < 0.5 ? 'leaf' : 'leaf2', d, lat, y, r() * 6.283, s, s * f, s * z, one(L));
    let last = -1;
    const house = (d, lat, rot, w, dep, back = false) => { let c = Math.floor(r() * 8); if (c === last) c = (c + 3) % 8; last = c; const f = FACES[c], h = HT[f[2]] * (0.94 + r() * 0.12), rh = 1.7 + r() * 0.8, tint = hex(0xffffff).lerp(hex(one([0xffe8c8, 0xf4d8c8, 0xfff4e0, 0xe8dccc])), r() * 0.8);
      put('h' + c, d, lat, -0.1, rot, dep, h, w, tint); put('roof', d, lat, h - 0.1, rot, dep, rh, w, one(col.tile)); put('gable', d, lat, h - 0.1, rot, dep, rh, w, hex(f[0]).multiply(tint)); const s = Math.cos(rot) > 0 ? 1 : -1; if (r() < 0.7) put('chim', d + (r() - 0.5) * w * 0.6, lat + (rot % Math.PI ? 0 : s * dep * 0.2), h + rh * 0.35, rot, 1, 1, 1);
      return { c, h, f }; };
    const arc = [], square = [end ? 34 : 58, end ? 74 : 104]; // place : maisons en retrait d'un côté, fontaine, cafés
    for (const s of [-1, 1]) { let d = end ? 4 : 2; const stop = VL - 26;
      while (d < stop) { const w = 6.6 + r() * 3, m = d + w / 2, sq = s < 0 && m > square[0] && m < square[1], dep = 7.5 + r() * 1.5, front = sq ? 24 : 11 + r() * 0.5, lat = s * (front + dep / 2), rot = s > 0 ? 0 : Math.PI, H = house(pos(m), lat, rot, w - 0.05, dep), fr = s * front;
        const k = r(); if (!sq && k < 0.24 && w > 7.4) { put('arcade', pos(m), s * (front - 1.9), 0, rot, 1, 1, w / 8.2); put('roof', pos(m), s * (front - 1.05), 3.65, rot, 2.3, 0.5, w, one(col.tile)); }
        else if (H.f[5] || k > 0.72) { put('awning', pos(m), fr - s * 0.02, 0, rot, 1, 1, 0.85 + r() * 0.3); for (const z of [-1.5, 1.4]) { const t = fr - s * (sq ? 2.6 + r() * 3 : 1.35); put('cafe', pos(m + z), t, 0.02, r() * 6, 1, 1, 1); if (r() < (sq ? 0.7 : 0.25)) put('parasol', pos(m + z), t, 0.02, 0, 1, 1, 1); } }
        if (r() < 0.36) { const z = m + (r() < 0.5 ? -1 : 1) * w * 0.44, n = 7 + Math.floor(r() * 8); for (let j = 0; j < n; j++) { const y = 0.3 + j * 0.5, w2 = 0.25 + j * 0.09; bush(pos(z + (r() - 0.5) * 2 * w2), fr + s * 0.18, y, 0.5 + r() * 0.42, r() < 0.8 ? col.leaf : col.dark, 0.95); } } // vigne grimpante
        if (r() < 0.75) { const z = pos(m + (r() - 0.5) * w * 0.7); put('pot', z, fr - s * 0.45, 0.02, 0, 1, 1, 1); bush(z, fr - s * 0.45, 0.82, 0.45, r() < 0.5 ? col.bloom : col.leaf); }
        const nb = H.f[3], fh = H.h / H.f[2]; for (let j = 0; j < nb; j++) if (r() < 0.4) for (const o of [-0.3, 0.05, 0.35]) bush(pos(m) + ((j + 0.5) / nb - 0.5) * w * s * -1 + o, fr - s * 0.12, fh * 1.12, 0.26, r() < 0.6 ? col.bloom : col.leaf, 0.8); // jardinières
        if (r() < 0.6) { const l2 = s * (front + dep + 6 + r() * 3); house(pos(m), l2, rot, w, 7, true); } // deuxième rang, plus haut sur les toits
        d += w; if (r() < 0.28) d += 2.2 + r() * 1.4; } // ruelle
      for (let e = 14; e < stop; e += 26) put('lamp', pos(e + s * 5), s * 9.4, 0, 0, 1, 1, 1);
    }
    // place : fontaine, cyprès, platanes
    { const fd = pos((square[0] + square[1]) / 2), fl = -16; put('fountain', fd, fl, 0, Math.PI / 2, 1, 1, 1); put('pool', fd, fl, 0, 0, 1, 1, 1);
      for (const [a, b] of [[-13, -20.5], [13, -20.5], [-12, -11.5], [12, -11.5]]) { const s = 1.15 + r() * 0.2; put('trunk', fd + a, b, 0, r() * 6, 1.3 * s, s, 1.3 * s); for (const [x, y, z, R] of [[0, 4.4, 0, 1.9], [1.2, 3.8, 0.5, 1.4], [-1.1, 3.9, -0.6, 1.45]]) bush(fd + a + z * s, b + x * s, y * s, R * s); }
      for (let k = 0; k < 9; k++) put('cyp', pos(8 + k * (VL - 40) / 9 + r() * 8), (k % 2 ? 1 : -1) * (31 + r() * 6), -0.3, r() * 6, 1.2, 1.15 + r() * 0.5, 1.2, one(col.cyp)); }
    if (!end) { const g = VL - 16; put('gate', g, 0, -0.1, Math.PI / 2, 1, 1, 1); put('roof', g, 0, 12.4, Math.PI / 2, 5.6, 1.7, 23, col.tile[0]); put('gable', g, 0, 12.4, Math.PI / 2, 5.6, 1.7, 23, hex(0xd8c4a0)); for (const s of [-1, 1]) { for (let k = 0; k < 16; k++) bush(g - 2.7, s * (9.6 - r() * k * 0.18), 0.5 + k * 0.6, 0.8 + r() * 0.6); put('cyp', g + 6, s * 10, -0.2, 0, 1.2, 1.2, 1.2, col.cyp[0]); } }
    else { const g = VL - 16; put('gate', pos(g), 0, -0.1, Math.PI / 2, 1, 1, 1); put('roof', pos(g), 0, 12.4, Math.PI / 2, 5.6, 1.7, 23, col.tile[1]); put('gable', pos(g), 0, 12.4, Math.PI / 2, 5.6, 1.7, 23, hex(0xd8c4a0)); for (const s of [-1, 1]) for (let k = 0; k < 16; k++) bush(pos(g) - 2.7, s * (9.6 - r() * k * 0.18), 0.5 + k * 0.6, 0.8 + r() * 0.6);
      // au bout de la course : place de l'église, fontaine et maisons en demi-cercle
      put('fountain', D + 26, 0, 0, Math.PI, 1.25, 1.25, 1.25); put('pool', D + 26, 0, 0, 0, 1.25, 1.25, 1.25);
      for (const [d, l, ro] of [[9, 15.5, 0], [18, 17, 0], [27, 18.5, 0], [36, 20, 0]]) for (const s of [-1, 1]) house(D + d, s * l, s > 0 ? ro : Math.PI, 8.9, 8);
      for (const l of [-24, -15.2, 15.2, 24]) house(D + 50, l, Math.PI / 2 * -1, 8.7, 8);
      put('church', D + 52, 2, 0, 0, 1, 1, 1); for (const s of [-1, 1]) { put('cyp', D + 41, s * 9.5, 0, 0, 1.3, 1.4, 1.3, col.cyp[1]); put('lamp', D + 30, s * 8, 0, 0, 1, 1, 1); for (const k of [14, 19, 24]) { put('cafe', D + k, s * (10.2 + (k - 14) * 0.1), 0.02, r() * 6, 1, 1, 1); put('parasol', D + k, s * (10.2 + (k - 14) * 0.1), 0.02, 0, 1, 1, 1); } }
      X.G.church = X.G.church || churchGeo(); X.matOf.church = M.bits; }
    // pavage de la place et des trottoirs
    { const p = [], u = [], d0 = end ? D - VL + 4 : 0, d1 = end ? D + 58 : VL - 4, E = []; for (let d = d0; d < d1; d += 4) { E.push(d); if (d < D - 0.05 && d + 4 > D + 0.05) E.push(D); } E.push(d1); for (let k = 0; k < E.length - 1; k++) { const A0 = F(E[k]), A1 = F(E[k + 1]), past = E[k] >= D - 0.01; for (const [l0, l1] of past ? [[-32, 32]] : [[-32, -4.55], [4.55, 13]]) { const V = [[A0, l0], [A1, l0], [A1, l1], [A0, l1]], K = [E[k] / 4, E[k + 1] / 4, E[k + 1] / 4, E[k] / 4]; for (const o of [0, 1, 2, 0, 2, 3]) { const [f, l] = V[o]; p.push(f.x + Math.cos(f.h) * l, f.y + 0.012, f.z - Math.sin(f.h) * l); u.push(l / 4, K[o]); } } }
      const n = []; for (let k = 0; k < p.length / 3; k++) n.push(0, 1, 0); const g = new THREE.Mesh(raw(p, n, u), X.M.pave2 || (X.M.pave2 = (() => { const m = X.M.pave.clone(); m.side = THREE.DoubleSide; m.color.set(0xf4e6d6); return m; })())); g.receiveShadow = true; g.userData.ground = true; grp.add(g); }
    flush(X, A, inst); grp.userData.d0 = end ? D - VL : 0; grp.userData.d1 = end ? D + 80 : VL; out.push(grp);
  }
  return out;
}
function churchGeo() { // petite église romane : pignon, rosace, clocher carré et sa flèche de tuiles
  const L = [], S = 0xdcc8a2, S2 = 0xcbb592, T = 0xbb6c46, K = 0x57424c, q = (g, c) => L.push([g, c]);
  q(box(11, 9, 14, 0, 4.5, 7), S); { const s = new THREE.Shape(); s.moveTo(-5.9, 0); s.lineTo(5.9, 0); s.lineTo(0, 3.6); const g = new THREE.ExtrudeGeometry(s, { depth: 14.6, bevelEnabled: false }); g.translate(0, 9, -0.3); q(g, T); const g2 = new THREE.ExtrudeGeometry((() => { const t = new THREE.Shape(); t.moveTo(-5.3, 0); t.lineTo(5.3, 0); t.lineTo(0, 3.2); return t; })(), { depth: 0.2, bevelEnabled: false }); g2.translate(0, 9, -0.36); q(g2, S); }
  const arch = (w, h, x, y, z, c) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); const g = new THREE.ShapeGeometry(s, 10); g.rotateY(Math.PI); g.translate(x, y, z); q(g, c); };
  arch(4, 5.4, 0, 0, -0.06, S2); arch(3.1, 4.8, 0, 0, -0.1, 0xb9a07c); arch(2.3, 4.2, 0, 0, -0.14, 0x6b4a36); { const g = new THREE.CircleGeometry(1.15, 16); g.rotateY(Math.PI); g.translate(0, 7.6, -0.08); q(g, S2); const g2 = new THREE.CircleGeometry(0.85, 12); g2.rotateY(Math.PI); g2.translate(0, 7.6, -0.12); q(g2, 0xffcf86); }
  for (const x of [-5.4, 5.4]) q(box(0.8, 9.4, 0.8, x, 4.7, 0), S2);
  q(box(4.6, 17, 4.6, -7.6, 8.5, 3), S); for (const y of [6, 11.4, 16.9]) q(box(5.1, 0.35, 5.1, -7.6, y, 3), S2); arch(1.5, 3, -8.55, 12.6, 0.66, K); arch(1.5, 3, -6.65, 12.6, 0.66, K); arch(0.8, 2, -7.6, 7.6, 0.66, K); { const g = new THREE.ConeGeometry(3.7, 4.6, 4); g.rotateY(Math.PI / 4); g.translate(-7.6, 19.3, 3); q(g, T); } q(box(0.1, 1.3, 0.1, -7.6, 22.1, 3), K); q(box(0.7, 0.1, 0.1, -7.6, 22.2, 3), K);
  return fuse(L);
}
