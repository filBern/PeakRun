// Mise en scène de la 3D : caméra qui réagit à la course, premier plan flou, feuilles et sable au vent, pas dans la poussière ou
// l'eau, moments forts (envol d'oiseaux, éclaircie, aurores), lueur du phare et arrivée de film. Tout est dessiné par le code.
import * as THREE from './three.module.min.js';

const mix = (a, b, t) => a + (b - a) * t, cl = x => Math.max(0, Math.min(1, x)), ez = x => x * x * (3 - 2 * x), hex = c => new THREE.Color(c);
const rnd = (s, k = 0) => { const v = Math.sin(s * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- Plans : recul, hauteur, distance et hauteur du regard, décalage de la caméra et du regard, ouverture ---------- */
const PLANS = {
  start: [6.5, 2.7, 14, 1.1, 0, 0, 62], follow: [6.2, 2.4, 15, 1.25, 0.8, 1.2, 60], low: [5.4, 1.25, 18, 1.55, 1.1, 1.25, 58], high: [9.5, 4.2, 20, 0.7, -0.9, -0.6, 58],
  climb: [5.2, 1.3, 11, 2.2, -0.9, -0.3, 65], down: [7.4, 3.3, 17, 0.2, 0.8, 0.9, 64], attack: [4.4, 1.6, 16, 1.4, 0.9, 1.2, 70], pass: [4.8, 1.75, 11, 1.25, -1.3, 0.1, 62], reveal: [11, 5, 34, 1.7, 1.1, 1.5, 56]
};
const HOLD = { pass: 4, reveal: 8 };
export function cineCue(W, kind) { const C = W.cine; if (!C) return; if (kind === 'attack' || kind === 'calm') { C.atk = kind === 'attack'; return; } if (kind === 'pass' && C.ev === 'reveal') return; C.ev = kind; C.evT = HOLD[kind] || 5; }

export function setupCine(W) {
  if (!W.peint) return;
  const C = W.cine = { on: true, t: 0, p: PLANS.start.slice(), plan: 'start', planT: 0, ev: null, evT: 0, atk: false, seen: {}, full: W.fxLevel !== 'basse' && W.hq !== false };
  if (!C.full) return;
  const kind = W.scn || (W.trackLane ? 'piste' : 'cote');
  if (W.scn) foreground(W, C, kind);
  const D = { foret: [[0xd9803c, 0xe0b04a, 0xa9b75a], 0.05, 60, 0.5, 0.5], sable: [[0xf4cf98, 0xe8b878], 0.02, 130, 0.12, 3.4], phare: [[0xf4e6f0, 0xd9b2dc, 0xf4e2a0], 0.032, 46, 0.35, 1.5], cote: [[0xe8c26a, 0xc9d27c, 0xf2d6dc], 0.036, 44, 0.45, 0.9] }[kind];
  if (D && !(W.wxl && W.wxl.pr) && !W.snowy) { C.drift = quads(D[2], [26, 9, 26], D[0], D[1], D[3], D[4], kind === 'sable'); W.scene.add(C.drift); }
  C.steps = Array.from({ length: 28 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texPuff(), transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; W.scene.add(s); return { s, t: 9 }; }); C.last = new Map();
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.32, 0, 0, -0.3, 1.1, 0.5, -0.1, 0, 0, 0.32, -1.1, 0.5, -0.1, 0, 0, -0.3], 3)); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: { sable: 0x5c4238, polaire: 0xf2f7ff, foret: 0x2c2b46, phare: 0xffffff }[kind] || 0x4a4058, side: THREE.DoubleSide }), 22); m.frustumCulled = false; m.visible = false; m.userData.keep = true; W.scene.add(m); C.birds = m; }
  if (kind === 'phare') { // lueur du phare au loin : visible dans la brume et la nuit, dans la direction du vrai phare, ramenée dans le champ quand il est loin
    const G = C.beam = new THREE.Group(), m = C.beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uO: { value: 0 } }, // bords fondus : plus la surface est de profil, moins on la voit
      vertexShader: 'varying vec3 vN, vP; varying float vV; void main(){ vV = uv.y; vN = normalMatrix * normal; vec4 q = modelViewMatrix * vec4( position, 1.0 ); vP = q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform float uO; varying vec3 vN, vP; varying float vV; void main(){ float e = abs( dot( normalize( vN ), normalize( vP ) ) ); gl_FragColor = vec4( vec3( 1.0, 0.86, 0.58 ), uO * pow( e, 1.6 ) * pow( 1.0 - vV, 1.5 ) ); }' });
    for (const s of [0, Math.PI]) for (const R2 of [9, 20]) { const c = new THREE.CylinderGeometry(R2, 0.8, 190, 16, 1, true); c.translate(0, 95, 0); c.rotateX(Math.PI / 2 + 0.06); c.rotateY(s); const o = new THREE.Mesh(c, m); o.frustumCulled = false; G.add(o); }
    const h = C.beamH = new THREE.Sprite(new THREE.SpriteMaterial({ map: texPuff(), color: 0xffe2a0, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0 })); h.scale.setScalar(34); W.scene.add(h); G.userData.keep = true; W.scene.add(G); }
  if (W.post) W.post.cine.mat.uniforms.uFg.value = 1;
}

/* ---------- Caméra : appelée avant le placement ; renvoie la position et le point visé ---------- */
export function cineCamera(W, dt, d, tp, tl, slow) {
  const C = W.cine, cam = W.camera; if (!C) return; C.t += dt;
  const live = C.on && !W.camMode, fov = f => { if (Math.abs(cam.fov - f) > 0.04) { cam.fov = f; cam.updateProjectionMatrix(); } };
  if (!live || slow || W.introT0 != null) { if (!slow) fov(62); C.p = PLANS.start.slice(); C.plan = 'start'; C.planT = 0; return; }
  if (C.evT > 0) { C.evT -= dt; if (C.evT <= 0) C.ev = null; }
  const y = x => W.at(x).y, g = (y(d + 14) - y(d - 2)) / 16, gb = (y(d) - y(d - 40)) / 40, ga = (y(d + 45) - y(d + 5)) / 40;
  if (d > 90 && !W.trackLane && gb > 0.035 && ga < 0.012 && Math.abs(d - (C.top ?? -999)) > 350 && !C.ev) { C.top = d; cineCue(W, 'reveal'); } // le sommet dévoile le paysage
  let want = d < 45 ? 'start' : C.ev || (C.atk ? 'attack' : g > 0.035 ? 'climb' : g < -0.035 ? 'down' : ['follow', 'follow', 'low', 'follow', 'high'][Math.floor(C.t / 14) % 5]);
  C.planT += dt; if (want !== C.plan && (C.planT > 5 || C.ev || C.atk || C.plan === 'start')) { C.plan = want; C.planT = 0; }
  const P = PLANS[C.plan] || PLANS.follow, k = 1 - Math.exp(-dt * (C.plan === 'attack' || C.plan === 'pass' ? 1.1 : 0.65)); for (let i = 0; i < 7; i++) C.p[i] += (P[i] - C.p[i]) * k; // glissement lent : pas de mal de cœur sur le tapis
  const [b, h, a, lh, cl0, sl, f] = C.p, asp = Math.min(1, cam.aspect / 1.35), base = W.trackLane ? 0.7 : 0, B = W.at(d - b), A = W.at(d + a), here = W.at(d), l1 = base + cl0 * asp, l2 = base + sl * asp, sway = Math.sin(C.t * 0.7) * 0.03;
  tp.set(B.x + Math.cos(B.h) * (l1 + sway), mix(Math.max(B.y, here.y), B.y, cl(g * 14)) + h + W.lift + Math.sin(C.t * 0.9) * 0.02, B.z - Math.sin(B.h) * (l1 + sway));
  if (W.scn && W.hAt) { const q = W.hAt(tp.x, tp.z); if (Number.isFinite(q)) tp.y = Math.max(tp.y, q + 0.8); }
  tl.set(A.x + Math.cos(A.h) * l2, A.y + lh + W.lift, A.z - Math.sin(A.h) * l2); fov(f);
}
export function cineFinish(W, k, focus) { // arrivée : la caméra part de derrière, au ras du sol, et tourne jusque devant le coureur
  const C = W.cine, p = focus.obj.position, h = focus.obj.rotation.y, e = ez(cl(k)), a = h + 0.95 - e * 2.75, r = mix(5.6, 3.9, e), y = p.y - (focus.obj.userData.lastBob || 0);
  W.camPos.set(p.x + Math.cos(a) * r, y + mix(0.8, 1.65, e), p.z - Math.sin(a) * r); W.camLook.set(p.x, y + mix(1.0, 1.3, e), p.z);
  if (W.scn && W.hAt) { const q = W.hAt(W.camPos.x, W.camPos.z); if (Number.isFinite(q)) W.camPos.y = Math.max(W.camPos.y, q + 0.6); }
  W.camera.fov = mix(60, 48, e); W.camera.updateProjectionMatrix();
  const u = focus.obj.userData, up = ez(cl((k - 0.16) / 0.2)); // les bras se lèvent
  if (!u.bike && u.arms) u.arms.forEach((A, i) => { A.rotation.x = mix(A.rotation.x, -2.85, up); A.rotation.z = (i ? 1 : -1) * mix(0.08, 0.42, up); const el = A.userData.elbow; if (el) el.rotation.x = mix(el.rotation.x, -0.22, up); });
  if (C.full && !C.conf) { C.conf = quads(520, [13, 8, 13], [0xff8a3d, 0x3ddc84, 0x4aa8ff, 0xffd84a, 0xff5d8f, 0xffffff], 0.045, 1.5, 0.3); C.conf.material.uniforms.uO.value = 0; W.scene.add(C.conf); }
  if (C.conf) C.conf.material.uniforms.uO.value = cl(k * 5);
}

/* ---------- À chaque image, après l'ambiance, la nuit et la météo ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export function cineFrame(W, dt, d) {
  const C = W.cine; if (!C || !C.full) return; const X = W.wxl, on = C.on && !W.lowQ, F = W.scene.fog || W.fogSave, K = W.sceneKit;
  const H = W.hemiL, L = cl((H.color.r * 0.3 + H.color.g * 0.55 + H.color.b * 0.15) * H.intensity * 0.42 + W.sun.intensity * 0.16); // clarté du moment
  // moments forts : un ou deux par course, toujours aux mêmes endroits d'un parcours
  if (on && W.course && W.course.D > 700) { const T = W.course.D, s = T % 97, M = C.mom || (C.mom = [[0.27 + rnd(s) * 0.12, 'a'], [0.62 + rnd(s, 1) * 0.12, 'b']]);
    for (const [f, id] of M) if (!C.seen[id] && d > T * f) { C.seen[id] = true; if (d < T * f + 60) { cineCue(W, 'reveal'); if (W.scn === 'polaire') C.glow = 14; flock(W, C, d); } }
    if (X && X.pr && X.fall > 5) X.clear = ez(cl((d / T - 0.7) / 0.14)); } // la pluie cesse vers la fin : éclaircie
  if (C.glow > 0) { C.glow -= dt; if (K && K.aur) K.aur.uK.value *= 1 + 0.9 * Math.sin(cl(C.glow / 14) * Math.PI); }
  if (C.fg) fgFrame(W, C, d, L, on, F);
  for (const q of [C.drift, C.conf]) if (q) { q.visible = on; const u = q.material.uniforms; u.uT.value = C.t; u.uL.value = q === C.conf ? Math.max(0.75, L) : 0.25 + 0.75 * L; }
  if (C.birds.visible) { let alive = 0; const B = C.fl; B.t += dt; for (let k = 0; k < 22; k++) { const t = B.t - rnd(k, 5) * 1.1, z = Math.max(0, t), w = 0.55 + rnd(k, 6) * 0.45; if (t < 11) alive++; const a = B.h + B.s * (0.5 + rnd(k, 7) * 0.9); // envol groupé, vers le large
      _v.set(B.x + (rnd(k, 1) - 0.5) * 7 + Math.sin(a) * z * 7 * w, B.y + 0.3 + z * 2.6 * w + z * z * 0.12, B.z + (rnd(k, 2) - 0.5) * 7 + Math.cos(a) * z * 7 * w); _q.setFromEuler(_e.set(-0.25, a, 0, 'YXZ')); const sc = 0.55 + rnd(k, 3) * 0.3; C.birds.setMatrixAt(k, _m.compose(_v, _q, _s.set(sc, sc * Math.sin(B.t * (17 + rnd(k, 4) * 6) + k) * 1.5, sc))); }
    C.birds.instanceMatrix.needsUpdate = true; if (!alive) C.birds.visible = false; }
  steps(W, C, dt, d, L, on);
  if (C.beam) { const far = X && X.S ? 0.3 * (1 - (X.clear || 0)) : 0, k = Math.max(far, W.nk || 0) * (on ? 1 : 0), Lg = K.open ? K.legOf(Math.max(0, d) / W.lstep) : K.legs[0], o = Lg && Lg.lamp; C.beam.visible = C.beamH.visible = k > 0.02 && !!o;
    if (o && k > 0.02) { const c = W.camera.position; _v.set(o.x - c.x, 0, o.z - c.z); const D = _v.length(), r = Math.min(D, 150), hd = W.at(d + 20).h, a0 = Math.atan2(_v.x, _v.z) - hd, da = Math.atan2(Math.sin(a0), Math.cos(a0)), lim = mix(Math.PI, 0.42, cl((D - 200) / 200)), a1 = hd + Math.max(-lim, Math.min(lim, da)); C.ba = C.ba == null ? a1 : C.ba + Math.atan2(Math.sin(a1 - C.ba), Math.cos(a1 - C.ba)) * Math.min(1, dt * 0.8); _v.set(Math.sin(C.ba) * r, 0, Math.cos(C.ba) * r); C.beam.position.set(c.x + _v.x, c.y + mix(o.y - c.y, 24, cl((D - 150) / 100)), c.z + _v.z); C.beamH.position.copy(C.beam.position); C.beam.rotation.y = K.t * 0.55;
      const face = Math.atan2(-_v.x, -_v.z), e = Math.max(Math.abs(Math.cos(K.t * 0.55 - face)), 0), fl = Math.pow(e, 26), show = cl((D - 60) / 60); C.beamM.uniforms.uO.value = k * show * 0.62; C.beamH.material.opacity = k * (0.28 + 0.5 * fl) * Math.max(0.3, show); // le faisceau balaie la brume et éclaire le sentier au passage
      H.intensity *= 1 + 0.55 * fl * k; if (W.scene.fog) W.scene.fog.color.lerp(_c.set(0xffe0a4), 0.2 * fl * k); } }
}
function flock(W, C, d) { const s = rnd(d) < 0.5 ? -1 : 1, p = W.at(d + 34), l = s * 5, x = p.x + Math.cos(p.h) * l, z = p.z - Math.sin(p.h) * l, y = W.scn && W.hAt ? W.hAt(x, z) : p.y; C.fl = { x, z, y: Number.isFinite(y) ? y : p.y, h: p.h, s: s * 0.8, t: 0 }; C.birds.visible = true; }

/* ---------- Pas : poussière, éclaboussures ou neige, seulement près de la caméra ---------- */
function steps(W, C, dt, d, L, on) {
  const wet = W.wxl && W.wxl.pr && W.wxl.fall > 5 && !(W.wxl.clear > 0.6), sn = W.snowy, col = wet ? 0xdfeaf5 : sn ? 0xffffff : W.scn === 'sable' ? 0xf0c288 : W.scn ? 0xc9a684 : null;
  if (on && col != null) for (const [id, r] of W.runners) { const u = r.obj.userData; if (u.bike || r.def.ghost || r.v < 5 || Math.abs(r.shown - d) > 14) continue; const ph = u.phase || 0, lp = C.last.get(id) ?? ph; C.last.set(id, ph);
    const s = lp < 0.5 && ph >= 0.5 ? 1 : ph < lp ? -1 : 0; if (!s) continue; const P = C.steps.find(x => x.t > 0.8); if (!P) break; const o = r.obj.position, h = r.obj.rotation.y; P.t = 0; P.w = wet ? 1 : 0; P.k = wet ? 0.5 : W.scn === 'sable' ? 0.42 : sn ? 0.4 : 0.22; P.s.material.color.set(col).multiplyScalar(0.3 + 0.7 * L); P.s.visible = true; P.s.position.set(o.x + Math.cos(h) * s * 0.1 - Math.sin(h) * 0.15, o.y - (u.lastBob || 0) + 0.06, o.z - Math.sin(h) * s * 0.1 - Math.cos(h) * 0.15); }
  for (const P of C.steps) { if (P.t > 0.8) { P.s.visible = false; continue; } P.t += dt * (P.w ? 2 : 1); const k = cl(P.t / 0.8); P.s.material.opacity = P.k * (1 - k); const q = P.w ? 0.14 + k * 0.3 : 0.16 + k * 0.62; P.s.scale.set(q, P.w ? q * 0.8 : q * 0.6, 1); P.s.position.y += dt * (P.w ? 0.7 * (1 - 2 * k) : 0.22); }
}

/* ---------- Premier plan : touffes d'herbe qui frôlent la caméra ---------- */
const FG = { foret: { b: ['#1e6a58', '#2f8a68', '#5aa86a', '#164a48'], f: ['#e8a24a', '#d8584a'], n: 26 }, sable: { b: ['#b98a52', '#d9ab68', '#8f6844'], f: [], n: 17 }, polaire: { b: ['#8c9cc4', '#c8d6ee', '#6c7cac'], f: ['#ffffff', '#eef4ff'], n: 15 }, phare: { b: ['#6f9a48', '#93b058', '#4f7c44'], f: ['#b77cc4', '#d9a8da', '#f0d060'], n: 24 } };
const TX = {};
const canv = (k, w, h, f) => { if (TX[k]) return TX[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (TX[k] = t); };
const texPuff = () => canv('puff', 64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const texGrass = (k, snow) => canv('gr' + k + (snow ? 1 : 0), 256, 256, (g, w, h) => { const F = FG[k]; for (let i = 0; i < F.n; i++) { const x = w * (0.32 + 0.36 * rnd(i, 1)), tx = x + (rnd(i, 2) - 0.5) * w * 0.75, ty = h * (0.06 + 0.5 * rnd(i, 3)), b = 4 + rnd(i, 4) * 6; g.fillStyle = snow && i % 3 ? '#e4ecf8' : F.b[i % F.b.length]; g.beginPath(); g.moveTo(x - b, h); g.quadraticCurveTo(x - b * 0.5, h * 0.55, tx, ty); g.quadraticCurveTo(x + b * 1.2, h * 0.6, x + b, h); g.fill(); if (F.f.length && i % 3 === 0) { g.fillStyle = snow ? '#ffffff' : F.f[i % F.f.length]; for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(tx + (rnd(i * 9 + j, 5) - 0.5) * 18, ty + 4 + j * 6, 7, 5, j, 0, 6.3); g.fill(); } } } });
function foreground(W, C, k) {
  const sn = W.wxR && W.wxR.sky === 'snow' && k !== 'sable', G = new THREE.PlaneGeometry(1, 1), mk = t => new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }), m1 = mk(texGrass(k, sn)), g1 = G.clone().translate(0, 0.5, 0);
  C.fg = { m: [m1], it: Array.from({ length: 7 }, () => { const o = new THREE.Mesh(g1, m1); o.frustumCulled = true; W.scene.add(o); return o; }), s: [] };
}
function fgFrame(W, C, d, L, on, F) {
  const f = C.fg, s0 = Math.floor((d - 9) / 8); for (const m of f.m) m.color.setScalar(0.12 + 0.8 * L).lerp(F.color, 0.12);
  f.it.forEach((o, j) => { const s = s0 + ((j - s0) % 7 + 7) % 7; // chaque touffe garde sa place dans le monde
    if (f.s[j] !== s) { f.s[j] = s; const r = rnd(s, 1), side = rnd(s, 2) < 0.5 ? -1 : 1, x0 = s * 8 + rnd(s, 3) * 5, p = W.at(x0), l = side * (2.25 + rnd(s, 4) * 0.8), x = p.x + Math.cos(p.h) * l, z = p.z - Math.sin(p.h) * l; let y = W.hAt ? W.hAt(x, z) : p.y; if (!Number.isFinite(y)) y = p.y; o.userData.ok = s > 6 && r < 0.8 && Math.abs(y - p.y) < 1.4; const q = 0.85 + rnd(s, 5) * 0.55; o.scale.set(q * 1.15, q, 1); o.position.set(x, y - 0.06, z); o.rotation.set(0, p.h + Math.PI, 0); }
    o.visible = on && o.userData.ok && C.plan !== 'start'; o.rotation.z = Math.sin(C.t * 1.3 + s) * 0.05; });
}

/* ---------- Petits éclats au vent (feuilles, sable, confettis) : calculés par la carte graphique autour de la caméra ---------- */
function quads(n, B, cols, size, fall, wind, streak) {
  const p = new Float32Array(n * 12), c = new Float32Array(n * 12), k = new Float32Array(n * 12), ix = new Uint16Array(n * 6);
  for (let i = 0; i < n; i++) { const q = [Math.random() * B[0], Math.random() * B[1], Math.random() * B[2]], e = hex(cols[i % cols.length]), h = Math.random(); for (let j = 0; j < 4; j++) { p.set(q, (i * 4 + j) * 3); c.set([(j & 1) * 2 - 1, (j >> 1) * 2 - 1, h], (i * 4 + j) * 3); k.set([e.r, e.g, e.b], (i * 4 + j) * 3); } ix.set([0, 1, 2, 1, 3, 2].map(q2 => q2 + i * 4), i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('co', new THREE.BufferAttribute(c, 3)); g.setAttribute('cl', new THREE.BufferAttribute(k, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uB: { value: new THREE.Vector3(...B) }, uL: { value: 1 }, uO: { value: 1 } },
    vertexShader: `attribute vec3 co, cl; uniform float uT; uniform vec3 uB; varying vec3 vC; varying float vA; void main(){ float h = co.z; vec3 p = position; p.y -= uT * ${fall.toFixed(2)} * ( 0.7 + h * 0.6 ); p.x += uT * ${wind.toFixed(2)} * ( 0.7 + h * 0.6 ) + sin( uT * 1.1 + h * 40.0 ) * 0.5; p.z += cos( uT * 0.8 + h * 30.0 ) * 0.6;
      p = cameraPosition + mod( p - cameraPosition + uB * 0.5, uB ) - uB * 0.5; float d = distance( p, cameraPosition ); vA = smoothstep( 1.2, 2.6, d ) * ( 1.0 - smoothstep( uB.x * 0.32, uB.x * 0.5, d ) ); vC = cl; vec4 q = viewMatrix * vec4( p, 1.0 );
      ${streak ? 'q.xy += co.xy * vec2( 0.16, 0.007 );' : `float a = uT * ( 1.5 + h * 3.0 ) + h * 20.0; vec2 e = co.xy * vec2( 1.0, 0.25 + 0.75 * abs( sin( a * 1.7 ) ) ) * ${size.toFixed(3)}; q.xy += mat2( cos( a ), sin( a ), -sin( a ), cos( a ) ) * e;`} gl_Position = projectionMatrix * q; }`,
    fragmentShader: `uniform float uL, uO; varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4( vC * uL, vA * uO * ${streak ? '0.4' : '0.92'} );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 19; o.userData.keep = true; return o;
}
