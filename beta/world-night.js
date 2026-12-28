// Style « couchant peint », la nuit : même village, même côte et même forêt, sous un ciel bleu et mauve. Lune, étoiles rondes,
// lanternes et fenêtres dorées, guirlandes, lucioles. Un seul réglage k (0 = jour, 1 = nuit) : il sert aux courses de nuit
// et aux ultras, où la nuit tombe peu à peu. Tout est original et dessiné par le code.
import * as THREE from './three.module.min.js';
import { rnd } from './world-provence.js';
import { cards, puff } from './world-forest.js';

const TX = {}, hex = c => new THREE.Color(c), mix = (a, b, t) => a + (b - a) * t, cl = x => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const tex = (key, w, h, draw) => { if (TX[key]) return TX[key]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return (TX[key] = t); };
const radial = (g, r, S) => { const q = g.createRadialGradient(r, r, 0, r, r, r); for (const [a, c] of S) q.addColorStop(a, c); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); };
export const texHalo = () => tex('halo', 128, 128, g => radial(g, 64, [[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,255,255,.62)'], [0.4, 'rgba(255,255,255,.17)'], [1, 'rgba(255,255,255,0)']]));
export const texPool = () => tex('pool', 128, 128, g => radial(g, 64, [[0, 'rgba(255,255,255,.95)'], [0.35, 'rgba(255,255,255,.55)'], [0.7, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']]));
export const texStar = () => tex('star', 32, 32, g => radial(g, 16, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]));
export const texMoon = () => tex('moon', 512, 512, g => { // disque crème, mers bleutées peintes, halo doux
  radial(g, 256, [[0, 'rgba(190,205,255,.75)'], [0.36, 'rgba(180,196,255,.5)'], [0.55, 'rgba(160,178,255,.18)'], [1, 'rgba(150,170,255,0)']]); g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(256, 256, 88, 0, 6.3); g.fill(); g.save(); g.clip(); const r = rnd(14); g.fillStyle = 'rgba(176,180,214,.55)'; for (const [x, y, a, b] of [[228, 226, 34, 26], [282, 214, 22, 18], [246, 276, 28, 20], [296, 270, 26, 30], [214, 288, 14, 12]]) { g.beginPath(); for (let k = 0; k <= 24; k++) { const t = k / 24 * 6.283, q = 0.86 + 0.2 * Math.sin(t * 3 + x) + r() * 0.08; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * a * q, y + Math.sin(t) * b * q); } g.fill(); } g.restore();
});

const NK = { value: 0 }; // teinte de nuit des nuages et des montagnes, dans le shader
const N = { // nuit claire : on doit toujours bien voir le chemin
  road: { top: 0x182058, bot: 0x5d5aa8, fog: 0x434a94, glow: 0xa9b8ff, sun: [0xaebfff, 1.25], hemi: [0x7480d8, 0x3a3468, 1.35] },
  mead: { top: 0x182058, bot: 0x5a5fae, fog: 0x4a56a0, glow: 0xa9b8ff, sun: [0xaebfff, 1.35], hemi: [0x7888dc, 0x34406c, 1.4] },
  sable: { top: 0x141c54, bot: 0x6a5c9c, fog: 0x54508c, glow: 0xbcc4ff, sun: [0xb0c0ff, 1.25], hemi: [0x7480d8, 0x4c3c6c, 1.1] },
  phare: { top: 0x12225c, bot: 0x4a78b4, fog: 0x40669c, glow: 0xbfd6ff, sun: [0xb4c8ff, 1.45], hemi: [0x7090dc, 0x34486c, 1.3] },
  wood: { top: 0x12285c, bot: 0x3f7ab2, fog: 0x2f6aa0, glow: 0xbfe0ff, sun: [0xb4d4ff, 1.7], hemi: [0x5a92d0, 0x26306c, 1.25] }
};
const mixPal = (a, b, t) => { const c = k => hex(a[k]).lerp(hex(b[k]), t); return { top: c('top'), bot: c('bot'), fog: c('fog'), glow: c('glow'), sunC: hex(a.sun[0]).lerp(hex(b.sun[0]), t), sunI: mix(a.sun[1], b.sun[1], t), hS: hex(a.hemi[0]).lerp(hex(b.hemi[0]), t), hG: hex(a.hemi[1]).lerp(hex(b.hemi[1]), t), hI: mix(a.hemi[2], b.hemi[2], t) }; };

// ajoute au monde ce qui n'existe que la nuit ; lights : [[x, y, z, taille, ySol], …], bulbs : [[x, y, z], …], wires : segments
export function setupNight(W, { lights = [], bulbs = [], wires = [] }) {
  const Q = W.nightKit = { t: 0 }, S = W.skyG;
  { const r = rnd(77), n = 620, p = [], c = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, y = 0.05 + Math.pow(r(), 1.2) * 0.93, q = Math.sqrt(1 - y * y), b = 0.35 + Math.pow(r(), 3) * 0.95, t = r(); p.push(Math.cos(a) * q * 430, y * 430, Math.sin(a) * q * 430); c.push(b * (t < 0.2 ? 1 : 0.86), b * 0.9, b * (t < 0.2 ? 0.8 : 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); Q.stars = new THREE.Points(g, new THREE.PointsMaterial({ map: texStar(), size: 5.2 * W.renderer.getPixelRatio(), sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false, opacity: 0, blending: THREE.AdditiveBlending })); Q.stars.renderOrder = -9; Q.stars.frustumCulled = false; }
  Q.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: texMoon(), transparent: true, depthWrite: false, fog: false, opacity: 0 })); Q.moon.scale.setScalar(170); Q.moon.renderOrder = -8;
  S.traverse(o => { const m = o.material; if (!m || m.isShaderMaterial || o === W.sunSpr) return; m.onBeforeCompile = sh => { sh.uniforms.uNK = NK; sh.fragmentShader = 'uniform float uNK;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', `float lu = dot( gl_FragColor.rgb, vec3( 0.3, 0.55, 0.15 ) ); gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( vec3( 0.045, 0.06, 0.2 ), ${m.isSpriteMaterial ? 'vec3( 0.33, 0.37, 0.82 )' : 'vec3( 0.17, 0.2, 0.56 )'}, smoothstep( 0.05, 0.85, lu ) ), uNK );
#include <tonemapping_fragment>`); }; m.customProgramCacheKey = () => 'ciel-nuit' + m.type + (m.isSpriteMaterial ? 1 : 0); m.needsUpdate = true; }); S.add(Q.stars, Q.moon);
  const G = W.world, add = o => { o.userData.noSettle = true; o.visible = false; G.add(o); return o; }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const many = (g, m, L, f) => { const im = new THREE.InstancedMesh(g, m, L.length); L.forEach((l, i) => { f(l); m4.compose(v, q, s); im.setMatrixAt(i, m4); }); im.frustumCulled = false; return add(im); };
  const lum = (map, o = {}) => new THREE.MeshBasicMaterial({ map, color: 0xffb765, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0, ...o });
  if (lights.length) { const card = cards([[0, 0, 0, 1, 1, [0, 1, 0], [1, 1, 1]]]); Q.halo = many(card, puff(lum(texHalo()), texHalo()), lights, l => { v.set(l[0], l[1], l[2]); s.setScalar(1.5 * l[3]); }); const pl = new THREE.PlaneGeometry(2, 2); pl.rotateX(-Math.PI / 2); Q.pool = many(pl, lum(texPool(), { color: 0xff9f4a, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), lights, l => { v.set(l[5] ?? l[0], l[4] + 0.07, l[6] ?? l[2]); s.setScalar(5.4 * Math.sqrt(l[3])); }); }
  if (bulbs.length) { Q.bulb = many(new THREE.SphereGeometry(0.085, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.75, 0.85), fog: false }), bulbs, l => { v.set(l[0], l[1], l[2]); s.setScalar(1); }); Q.bulbH = many(cards([[0, 0, 0, 1, 1, [0, 1, 0], [1, 1, 1]]]), puff(lum(texHalo()), texHalo()), bulbs, l => { v.set(l[0], l[1], l[2]); s.setScalar(0.42); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); Q.wire = add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2b2340 }))); Q.wire.frustumCulled = false; }
  if (W.evening) { const n = 110, r = rnd(5), F = Q.fire = { n, L: [] }; for (let i = 0; i < n; i++) F.L.push([r() * 44, r(), r() * 44, r() * 6.283, 0.5 + r() * 1.1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); F.o = add(new THREE.Points(g, new THREE.PointsMaterial({ map: texHalo(), size: 0.62, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))); F.o.frustumCulled = false; }
  if (!W.lamp) { W.lamp = new THREE.SpotLight(0xffe0ac, 0, 44, 0.6, 0.75, 1.25); W.lamp.target = new THREE.Object3D(); W.scene.add(W.lamp, W.lamp.target); } // frontale, créée d'avance : pas d'à-coup quand la nuit tombe
}
export function applyNight(W, dt, d) {
  const Q = W.nightKit; if (!Q) return; Q.t += dt; const k = W.nk || 0, a = W.nkA || 0, S = W.scene, U = W.skyU, wood = W.evening ? W.mist || 0 : 0;
  if (!W.evening && !W.scn) { // route : on repart des valeurs du couchant ; en forêt, applyMood vient de les remettre
    const B = Q.base || (Q.base = { top: U.top.value.clone(), bot: U.bot.value.clone(), glow: U.glow.value.clone(), gk: U.gk.value, fog: S.fog.color.clone(), sun: W.sun.color.clone(), si: W.sun.intensity, hs: W.hemiL.color.clone(), hg: W.hemiL.groundColor.clone(), hi: W.hemiL.intensity, el: 0.15 });
    U.top.value.copy(B.top); U.bot.value.copy(B.bot); U.glow.value.copy(B.glow); U.gk.value = B.gk; S.fog.color.copy(B.fog); W.sun.color.copy(B.sun); W.sun.intensity = B.si; W.hemiL.color.copy(B.hs); W.hemiL.groundColor.copy(B.hg); W.hemiL.intensity = B.hi; W.sunEl = B.el;
  }
  if (a > 0 && k < 1) { const t = a * (1 - k) * (1 - 0.5 * wood); U.top.value.lerp(hex(0x6a4a90), t * 0.7); U.bot.value.lerp(hex(0xe8785e), t * 0.6); S.fog.color.lerp(hex(0xc87872), t * 0.45); W.sun.color.lerp(hex(0xff9860), t * 0.6); W.hemiL.intensity *= 1 - 0.15 * t; } // crépuscule
  const p = W.evening ? mixPal(N.mead, N.wood, wood) : mixPal(N[W.scn] || N.road, N[W.scn] || N.road, 0);
  U.top.value.lerp(p.top, k); U.bot.value.lerp(p.bot, k); U.glow.value.lerp(p.glow, k); U.gk.value = mix(U.gk.value, 0.55 + 0.25 * wood, k); S.fog.color.copy(S.fog.color.lerp(p.fog, k)); if (S.background && S.background.isColor) S.background.copy(S.fog.color);
  W.sun.color.lerp(p.sunC, k); W.sun.intensity = mix(W.sun.intensity, p.sunI, k) * (1 - 0.75 * Math.exp(-Math.pow((k - 0.45) / 0.16, 2))); W.hemiL.color.lerp(p.hS, k); W.hemiL.groundColor.lerp(p.hG, k); W.hemiL.intensity = mix(W.hemiL.intensity, p.hI, k);
  const el0 = W.sunEl || 0.15; W.sunEl = k < 0.45 ? mix(el0, 0.02, smooth(0, 0.45, Math.max(k, a * 0.18))) : mix(0.02, 0.33, smooth(0.45, 1, k)); // le soleil se couche, puis la lune prend sa place
  if (W.sunSpr) { W.sunSpr.material.opacity = (W.evening ? 1 - 0.55 * wood : 1) * (1 - smooth(0.2, 0.44, k)); Q.moon.material.opacity = smooth(0.5, 0.9, k) * (1 - 0.35 * wood); Q.moon.position.copy(W.sunDir).multiplyScalar(415); }
  Q.stars.material.opacity = smooth(0.45, 1, k) * (1 - 0.8 * wood) * (0.92 + 0.08 * Math.sin(Q.t * 1.7));
  NK.value = k * 0.94;
  if (W.seaMat) W.seaMat.color.copy(W.sea0 || (W.sea0 = W.seaMat.color.clone())).lerp(hex(0x4c5aa8), k); if (W.poolMat) W.poolMat.color.copy(hex(0xf0b78c)).lerp(hex(0x5a72b8), k);
  const g = smooth(0.15, 0.7, k), fl = 0.95 + 0.05 * Math.sin(Q.t * 7) * Math.sin(Q.t * 3.1); for (const [o, i] of [[Q.halo, 0.85 * fl], [Q.pool, 0.5 * fl], [Q.bulbH, 0.6]]) if (o) { o.visible = g > 0.01; o.material.opacity = Math.min(1, i * g * (W.post ? 1 : 1.9)); } if (Q.bulb) { Q.bulb.visible = g > 0.15; Q.wire.visible = Q.bulb.visible; }
  if (W.faceMat) W.faceMat.emissiveIntensity = 1.15 * g; if (W.sprigMat) W.sprigMat.emissiveIntensity = 0.26 * smooth(0.4, 1, k);
  if (Q.fire) { const F = Q.fire, on = smooth(0.4, 0.9, k); F.o.visible = on > 0.02; if (F.o.visible) { const P = F.o.geometry.attributes.position, C = F.o.geometry.attributes.color, c = W.camera.position, y0 = W.at(d + 8).y; F.L.forEach(([x, y, z, h, s], i) => { const X = x + Math.sin(Q.t * 0.35 * s + h) * 1.6, Z = z + Math.cos(Q.t * 0.3 * s + h * 2) * 1.6, w = (u, b) => b - 22 + (((u - b + 22) % 44) + 44) % 44, px = w(X, c.x), pz = w(Z, c.z), near = smooth(2.5, 6, Math.hypot(px - c.x, pz - c.z)), b = Math.pow(Math.max(0, Math.sin(Q.t * s + h * 3)), 2) * on * near; P.setXYZ(i, px, y0 + 0.35 + y * y * 3.4 + Math.sin(Q.t * 0.8 + h) * 0.2, pz); C.setXYZ(i, 1.5 * b, 1.25 * b, 0.42 * b); }); P.needsUpdate = C.needsUpdate = true; } }
  if (W.sceneKit && W.sceneKit.seaM) W.sceneKit.seaM.color.lerp(hex(0x2c5490), k); if (W.lamp) W.lamp.intensity = (W.trackLane ? 0 : 15) * smooth(0.3, 0.8, k); S.environmentIntensity = mix(0.45, 0.13, k); W.renderer.toneMappingExposure = 1 + 0.12 * k;
  if (W.post) { const u = W.post.cine.mat.uniforms; u.uDof.value = (W.post.dof0 ??= u.uDof.value) * (1 - 0.88 * k); u.uTeal.value.copy(hex(0x2fb4c4)).lerp(hex(0x2358a0), k); u.uGold.value.copy(hex(0xffc25a)).lerp(hex(0x9cc4f4), k); W.post.bloom.strength = mix(0.32, 0.5, k); }
}
