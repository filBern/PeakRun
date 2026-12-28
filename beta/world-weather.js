// Météo et heure de la journée, communes à toutes les cartes peintes. Chaque carte garde sa lumière d'origine ; cette couche
// passe après elle, à chaque image : palette de l'aube, du jour ou du couchant, puis nuages, pluie, brouillard ou neige.
// La nuit vient de world-night.js (sauf la nuit polaire, qui est déjà la lumière de sa carte). Tout est dessiné par le code.
import * as THREE from './three.module.min.js';

const hex = c => new THREE.Color(c), mix = (a, b, t) => a + (b - a) * t, cl = x => Math.max(0, Math.min(1, x));
export const OWN_TOD = { sable: 'day', phare: 'day', polaire: 'night', foret: 'sunset' }; // lumière d'origine ; route et stade : couchant

/* ---------- Heures : ciel [haut, horizon, lueur, force], brume, soleil [couleur, force, hauteur], ambiance [ciel, sol, force], ---------- */
/* ---------- nuages et montagnes [ombre, lumière], eau ; bois : ciel et brume du sous-bois ---------- */
const DAY = { sky: [0x2673cc, 0xbfe3f4, 0xfff3cf, 0.5], fog: 0xb2d3e4, sun: [0xfff0d0, 2.75, 0.82], hemi: [0xdaeaff, 0x73896c, 1.45], cloud: [0x9db4d8, 0xffffff], mount: [0x5c86b4, 0xb4cfe6], w: 0x4c9cc6, wood: { sky: [0x3f97b4, 0xb4e6d0], fog: 0x93cfc0 } };
const DAWN = { sky: [0x6b8ed8, 0xffcdb4, 0xffe0a8, 0.85], fog: 0xe4c3cf, sun: [0xffcfa6, 2.15, 0.24], hemi: [0xd6d8ff, 0x8a7f98, 1.5], cloud: [0xa89ad0, 0xffe4d2], mount: [0x8088c0, 0xe0b4c4], w: 0xc6a8c4, wood: { sky: [0x7ca4cc, 0xf6d2bc], fog: 0xdcc4c8 } };
const DUSK = { sky: [0x51489c, 0xff9c66, 0xffc470, 1], fog: 0xdf9684, sun: [0xffab68, 2.4, 0.17], hemi: [0xffd6ca, 0x7c5f80, 1.3], cloud: [0x8a5c96, 0xffc09a], mount: [0x5c4a86, 0xc47c80], w: 0xd08c7c };
const TOD = {
  dawn: { all: DAWN, sable: { ...DAWN, fog: 0xecc0ac, mount: [0xa07ca0, 0xf0b89c], hemi: [0xd8d2f8, 0xa8747c, 1.25] }, polaire: { ...DAWN, sky: [0x5478c8, 0xffc4c0, 0xffd8b0, 0.8], fog: 0xc4b8dc, w: 0x9cb4dc } },
  day: { all: DAY, polaire: { ...DAY, sky: [0x2a74c4, 0xcfe8f6, 0xffffff, 0.4], fog: 0xc0dbec, sun: [0xfff4e0, 2.1, 0.5], hemi: [0xcfe2ff, 0x8ea6cc, 1.05], mount: [0x6c94c8, 0xe6f0fa] } },
  sunset: { all: DUSK, polaire: { ...DUSK, sky: [0x3c4a9c, 0xffa68c, 0xffc890, 0.9], fog: 0xb08cb4, hemi: [0xd8c8f0, 0x5c62a0, 1.05], mount: [0x4a4c94, 0xdc94a4] } }
};
/* ---------- Ciels : décoloration, luminosité, soleil, ambiance, brume [début, fin max, facteur], voile de nuages, montagnes noyées ---------- */
const SKY = {
  cloudy: { de: 0.55, lu: 0.9, sun: 0.42, hemi: 1.12, near: 0.8, far: 0.85, max: 420, veil: 1, mt: 0.35 },
  rain: { de: 0.72, lu: 0.62, sun: 0.2, hemi: 1.0, near: 0.35, far: 0.6, max: 190, veil: 1, mt: 0.62 },
  snow: { de: 0.6, lu: 1.1, sun: 0.52, hemi: 1.22, near: 0.3, far: 0.55, max: 150, veil: 0.85, mt: 0.6 },
  fog: { de: 0.55, lu: 0.95, sun: 0.3, hemi: 1.15, near: 0.08, far: 0.3, max: 58, veil: 0, mt: 1 }
};

/* ---------- Sol mouillé et neige : ajoutés à tous les matériaux éclairés, selon l'orientation de la surface ---------- */
const LIT = ['lights_toon_fragment', 'lights_lambert_fragment', 'lights_physical_fragment'], CH0 = {};
const HEAD = `
#ifndef WXNO
{ vec3 wN = inverseTransformDirection( normal, viewMatrix ); float wy = wN.y;
#ifdef DOUBLE_SIDED
  wy = abs( wy );
#endif
  vec3 wP = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz; float wv = pow( 1.0 - abs( dot( normalize( vViewPosition ), normal ) ), 3.0 );
  float wn = sin( wP.x * 1.3 + sin( wP.z * 0.9 ) * 1.4 ) * sin( wP.z * 1.1 + sin( wP.x * 0.7 ) * 1.7 ) * 0.6 + sin( wP.x * 3.7 + wP.z * 2.9 ) * 0.2 + sin( wP.z * 0.31 + wP.x * 0.23 ) * 0.3;
`;
const SNOW = `float ws = smoothstep( 0.22, 0.62, wy + wn * 0.16 );
#ifdef WXPATH
  ws *= 0.5 + 0.34 * wn;
#endif
  float wl = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.8, 0.86, 0.96 ) * ( 0.9 + 0.2 * min( wl, 0.5 ) ), clamp( ws, 0.0, 1.0 ) * 0.93 ); }
#endif
`;
const RIM = `
#ifdef WXNO
{ float rv = pow( 1.0 - abs( dot( normalize( vViewPosition ), normal ) ), 2.6 ); // liseré de lumière sur les coureurs, pour les détacher du décor
#if NUM_DIR_LIGHTS > 0
  totalEmissiveRadiance += directionalLights[ 0 ].color * rv * ( 0.05 + 0.3 * smoothstep( -0.35, 0.6, dot( normal, directionalLights[ 0 ].direction ) ) );
#endif
#ifdef USE_FOG
  totalEmissiveRadiance += fogColor * rv * 0.3;
#endif
}
#endif
`;
const WET = `float wu = smoothstep( 0.2, 0.85, wy ); diffuseColor.rgb *= mix( 0.86, 0.68, wu );
#ifdef WXPATH
  float wq = smoothstep( 0.24, 0.42, wn ) * wu; diffuseColor.rgb *= 1.0 - 0.62 * wq;
#ifdef USE_FOG
  totalEmissiveRadiance += fogColor * ( wv * 0.25 + wq * ( 0.09 + 0.5 * wv ) );
#endif
#endif
  }
#endif
`;
export function wxShaders(sky) { // avant de construire la carte : les morceaux de shader sont communs à la page
  for (const k of LIT) { CH0[k] ??= THREE.ShaderChunk[k]; THREE.ShaderChunk[k] = (k === LIT[0] ? RIM : '') + (sky === 'snow' ? HEAD + SNOW : sky === 'rain' ? HEAD + WET : '') + CH0[k]; }
}
export const wxNeeds = W => !!W.wxR && (W.wxR.sky !== 'clear' || (W.wxR.tod !== 'night' && W.wxR.tod !== (W.scn ? OWN_TOD[W.scn] : 'sunset'))); // la couche change-t-elle quelque chose ?
export const wxMark = (m, k) => { if (m) m.defines = { ...m.defines, [k]: '' }; return m; }; // WXPATH : chemin ; WXNO : jamais mouillé ni enneigé

/* ---------- Voile de nuages peint ---------- */
let veilT = null;
const texVeil = () => {
  if (veilT) return veilT; const w = 1024, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); let s = 91; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 230; k++) { const y = Math.pow(r(), 0.8) * h, e = 0.45 + 0.75 * (1 - y / h), x = r() * w, R = (34 + r() * 70) * e, u = r(), L = u < 0.4 ? [150, 0.32] : u < 0.75 ? [236, 0.4] : [255, 0.34]; for (const o of [0, w, -w]) for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(${L[0]},${L[0]},${L[0]},${L[1] * 0.5})`; g.beginPath(); g.ellipse(x + o + (j - 1.5) * R * 0.75, y + Math.sin(k + j * 2) * R * 0.16, R * (1.05 - j * 0.12), R * 0.34, 0, 0, 6.3); g.fill(); } }
  g.globalCompositeOperation = 'destination-out'; const q = g.createLinearGradient(0, h * 0.62, 0, h); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = q; g.fillRect(0, h * 0.6, w, h * 0.4);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return (veilT = t);
};

/* ---------- Pluie et flocons : tout est calculé par la carte graphique, dans une boîte qui suit la caméra ---------- */
function precip(snow, n) {
  const B = snow ? [30, 16, 30] : [34, 20, 34], a = new Float32Array(n * 12), c = new Float32Array(n * 12), ix = new Uint32Array(n * 6);
  for (let i = 0; i < n; i++) { const p = [Math.random() * B[0], Math.random() * B[1], Math.random() * B[2]], v = Math.floor(Math.random() * 5) / 10 + 0.8, z = Math.random(); for (let k = 0; k < 4; k++) { a.set(p, (i * 4 + k) * 3); c.set([(k & 1) * 2 - 1, (k >> 1) * 2 - 1, v + z * 0.05], (i * 4 + k) * 3); } ix.set([0, 1, 2, 1, 3, 2].map(q => q + i * 4), i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('co', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uF: { value: 0 }, uT: { value: 0 }, uB: { value: new THREE.Vector3(...B) }, uC: { value: hex(0xffffff) }, uO: { value: 1 } },
    vertexShader: `attribute vec3 co; uniform float uF, uT; uniform vec3 uB; varying vec2 vQ; varying float vA; void main(){ float v = floor( co.z * 10.0 + 0.01 ) / 10.0, z = fract( co.z * 10.0 + 0.01 ) * 2.0; vec3 p = position; p.y -= uF * v; ${snow ? 'p.x += sin( uT * 0.9 + position.z * 2.0 ) * 0.5 + uF * 0.35; p.z += cos( uT * 0.7 + position.x * 2.0 ) * 0.5;' : 'p.x += uF * v * 0.1;'}
      p = cameraPosition + mod( p - cameraPosition + uB * 0.5, uB ) - uB * 0.5; float d = distance( p, cameraPosition ); vA = smoothstep( 0.8, 2.6, d ) * ( 1.0 - smoothstep( uB.x * 0.3, uB.x * 0.5, d ) ); vQ = co.xy;
      ${snow ? 'vec4 q = viewMatrix * vec4( p, 1.0 ); q.xy += co.xy * ( 0.026 + 0.034 * z ) * ( 1.0 + d * 0.03 ); gl_Position = projectionMatrix * q;' : 'vec3 ax = normalize( vec3( -0.1, 1.0, 0.0 ) ), sd = normalize( cross( ax, cameraPosition - p ) ); p += ax * co.y * ( 0.24 + 0.22 * z ) + sd * co.x * ( 0.0045 + 0.0009 * d ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );'} }`,
    fragmentShader: `uniform vec3 uC; uniform float uO; varying vec2 vQ; varying float vA; void main(){ float a = ${snow ? 'smoothstep( 1.0, 0.45, length( vQ ) )' : '( 1.0 - abs( vQ.x ) ) * smoothstep( 1.0, 0.2, abs( vQ.y ) )'}; gl_FragColor = vec4( uC, a * vA * uO );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 20; o.userData.keep = true; o.userData.n = n; return o;
}

/* ---------- Mise en place, après la construction de la carte ---------- */
export function setupWeather(W) {
  const R = W.wxR; W.wxl = null; if (!R || !W.peint) return;
  const own = W.scn ? OWN_TOD[W.scn] : 'sunset', P = R.tod !== own && R.tod !== 'night' && TOD[R.tod] ? TOD[R.tod][W.scn] || TOD[R.tod].all : null, S = SKY[R.sky] || null; if (!P && !S) return;
  const X = W.wxl = { P, S, t: 0, u: { uC0: { value: hex(0) }, uC1: { value: hex(0) }, uM0: { value: hex(0) }, uM1: { value: hex(0) }, uTk: { value: 0 }, uHz: { value: hex(0) }, uHk: { value: 0 }, uDe: { value: S ? S.de : 0 }, uLu: { value: S ? S.lu : 1 } } };
  // nuages et montagnes : reteintés dans le shader, après la teinte de nuit s'il y en a une
  W.skyG.traverse(o => { const m = o.material; if (!m || m.isShaderMaterial || o === W.sunSpr || o.isPoints || m.userData.astre || (W.nightKit && o === W.nightKit.moon)) return; const b0 = m.onBeforeCompile, k0 = m.customProgramCacheKey, s = m.isSpriteMaterial;
    m.onBeforeCompile = (sh, r) => { b0.call(m, sh, r); Object.assign(sh.uniforms, X.u); sh.fragmentShader = `uniform vec3 uC0, uC1, uM0, uM1, uHz; uniform float uTk, uHk, uDe, uLu;\n` + sh.fragmentShader.replace('#include <tonemapping_fragment>', `{ float wl = dot( gl_FragColor.rgb, vec3( 0.3, 0.55, 0.15 ) ); gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( ${s ? 'uC0, uC1' : 'uM0, uM1'}, smoothstep( ${s ? '0.2, 0.8' : '0.1, 0.6'}, wl ) ), uTk ); wl = dot( gl_FragColor.rgb, vec3( 0.3, 0.55, 0.15 ) ); gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 0.95, 1.0, 1.08 ) * wl, uDe ) * uLu; gl_FragColor.rgb = mix( gl_FragColor.rgb, uHz, uHk ); }
#include <tonemapping_fragment>`); }; m.customProgramCacheKey = () => k0.call(m) + 'wx' + (s ? 1 : 0); m.needsUpdate = true; });
  if (W.post && S) W.post.cine.mat.uniforms.uAo.value *= R.sky === 'fog' ? 0.15 : 0.6;
  if (S) { for (const c of W.clouds || []) c.visible = false;
    if (S.veil) { const g = new THREE.SphereGeometry(452, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.51), o = X.veil = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: texVeil(), transparent: true, depthWrite: false, depthTest: false, fog: false, side: THREE.BackSide, opacity: S.veil })); o.renderOrder = -7.5; o.frustumCulled = false; W.skyG.add(o); } }
  if (R.sky === 'rain' || R.sky === 'snow') { X.pr = precip(R.sky === 'snow', R.sky === 'snow' ? 1500 : 1700); X.fall = R.sky === 'snow' ? 1.5 : 15; W.scene.add(X.pr); }
  if (R.sky === 'rain' && W.tartM && W.floods && W.nightP) { const m = W.tartM, b0 = m.onBeforeCompile; // stade mouillé : traînées des projecteurs dans l'eau
    m.onBeforeCompile = (sh, r) => { b0.call(m, sh, r); sh.uniforms.uFl = { value: W.floods }; sh.fragmentShader = 'uniform vec3 uFl[ 4 ];\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 wP = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, wV = normalize( wP - cameraPosition );
      float wn = sin( wP.x * 1.3 + sin( wP.z * 0.9 ) * 1.4 ) * sin( wP.z * 1.1 + sin( wP.x * 0.7 ) * 1.7 ) * 0.6 + sin( wP.x * 3.7 + wP.z * 2.9 ) * 0.2 + sin( wP.z * 0.31 + wP.x * 0.23 ) * 0.3, wq = smoothstep( 0.1, 0.42, wn ), gl = 0.0;
      vec3 wR = reflect( wV, normalize( vec3( 0.035 * sin( wP.z * 9.0 + wP.x * 4.0 ), 1.0, 0.035 * sin( wP.x * 8.0 - wP.z * 5.0 ) ) ) ); for ( int i = 0; i < 4; i ++ ) { vec3 wD = normalize( uFl[ i ] - wP ); float hh = dot( normalize( wR.xz ), normalize( wD.xz ) ), dv = wR.y - wD.y; gl += smoothstep( 0.988, 1.0, hh ) * exp( - dv * dv * 9.0 ); }
      outgoingLight += vec3( 1.0, 0.92, 0.72 ) * gl * ( 0.05 + 0.42 * wq ); }
#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'tartanMouille'; m.needsUpdate = true; }
  if (P && !dynamic(W)) { const D = W.sunDir, h = Math.atan2(D.x, D.z); aim(W, h, P.sun[2]); }
}
const dynamic = W => !W.P.loop && (!W.scn || W.scn === 'foret'); // cartes où le soleil suit le sentier
function aim(W, az, el) { W.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); if (W.skyU) W.skyU.sd.value.copy(W.sunDir); if (W.sunSpr) W.sunSpr.position.copy(W.sunDir).multiplyScalar(420); }

/* ---------- À chaque image, après l'ambiance de la carte et la nuit ---------- */
const g0 = new THREE.Color();
const thin = (S, c) => ({ de: S.de * (1 - 0.8 * c), lu: mix(S.lu, 1.02, c), sun: mix(S.sun, 0.85, c), hemi: S.hemi, near: mix(S.near, 0.9, c), far: mix(S.far, 0.95, c), max: mix(S.max, 600, c), veil: S.veil, mt: S.mt * (1 - 0.8 * c) }); // éclaircie
export function weatherFrame(W, dt) {
  const X = W.wxl; if (!X) return; X.t += dt; if (!W.scene.fog && !W.fogSave) return; const { P } = X, c0 = X.S ? X.clear || 0 : 0, S = c0 ? thin(X.S, c0) : X.S, U = W.skyU, F = W.scene.fog || (W.fogSave ? W.fogSave.clone() : null), K = W.sceneKit, nk = W.nk || 0, pol = W.scn === 'polaire', Q = W.nightKit;
  if (!W.evening && !W.scn && !W.nightOn) { // route et stade : la carte ne remet pas ses valeurs à chaque image, on repart donc de l'origine
    const B = X.b || (X.b = { top: U.top.value.clone(), bot: U.bot.value.clone(), glow: U.glow.value.clone(), gk: U.gk.value, fog: F.color.clone(), near: F.near, far: F.far, sun: W.sun.color.clone(), si: W.sun.intensity, hs: W.hemiL.color.clone(), hg: W.hemiL.groundColor.clone(), hi: W.hemiL.intensity });
    U.top.value.copy(B.top); U.bot.value.copy(B.bot); U.glow.value.copy(B.glow); U.gk.value = B.gk; F.color.copy(B.fog); W.sun.color.copy(B.sun); W.sun.intensity = B.si; W.hemiL.color.copy(B.hs); W.hemiL.groundColor.copy(B.hg); W.hemiL.intensity = B.hi; if (W.seaMat) W.seaMat.color.copy(X.sea || (X.sea = W.seaMat.color.clone())); if (W.poolMat) W.poolMat.color.copy(X.pool || (X.pool = W.poolMat.color.clone()));
  }
  if (!W.evening && !W.scn) { const n = X.n || (X.n = [F.near, F.far]); F.near = n[0]; F.far = n[1]; }
  const alt = K && K.VK !== 'foret' ? K.k || 0 : 0, wood = W.evening ? W.mist || 0 : 0, a = P ? (1 - nk) * (pol ? 1 : 1 - (W.nkA || 0)) : 0, af = a * (1 - (pol ? 0.2 : 0.6) * alt);
  const night = pol ? 1 - a : nk;
  if (a > 0) { const w = P.wood, c = (x, y) => w ? hex(x).lerp(hex(y), wood) : hex(x);
    U.top.value.lerp(c(P.sky[0], w && w.sky[0]), af); U.bot.value.lerp(c(P.sky[1], w && w.sky[1]), af); U.glow.value.lerp(hex(P.sky[2]), af); U.gk.value = mix(U.gk.value, P.sky[3], af); F.color.lerp(c(P.fog, w && w.fog), af);
    W.sun.color.lerp(hex(P.sun[0]), a); W.sun.intensity = mix(W.sun.intensity, P.sun[1] * (1 - 0.6 * alt), a); W.hemiL.color.lerp(hex(P.hemi[0]), a); W.hemiL.groundColor.lerp(hex(P.hemi[1]), a); W.hemiL.intensity = mix(W.hemiL.intensity, P.hemi[2] * (1 - 0.12 * wood), a);
    if (dynamic(W)) W.sunEl = mix(W.sunEl || 0.15, P.sun[2], a); if (W.sunSpr) { W.sunSpr.material.color.set(P.sky[2]); if (pol) W.sunSpr.material.opacity = a; if (P.sun[2] > 0.5) W.sunSpr.scale.setScalar(95); }
    const u = X.u; u.uC0.value.set(P.cloud[0]); u.uC1.value.set(P.cloud[1]); u.uM0.value.set(P.mount[0]); u.uM1.value.set(P.mount[1]); u.uTk.value = a * 0.86; if (pol) W.renderer.toneMappingExposure = 1; }
  if (pol) { if (W.lamp) W.lamp.intensity = 13 * night; W.scene.environmentIntensity = mix(0.4, 0.14, night); for (const m of K.astres || []) m.opacity = night * (S ? c0 : 1); if (K.aur) K.aur.uK.value *= night * (S ? c0 : 1); }
  const water = [W.seaMat, W.poolMat, K && K.seaM, K && K.VK === 'foret' && K.mats.mare].filter(Boolean); for (const m of water) if (a > 0) m.color.lerp(hex(P.w), a * 0.85);
  if (S) { const de = S.de, grey = c => { const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; return c.lerp(g0.setRGB(l * 0.95, l, l * 1.08), de).multiplyScalar(S.lu); };
    grey(U.top.value); grey(U.bot.value); grey(U.glow.value); grey(F.color); for (const m of water) grey(m.color); U.top.value.lerp(U.bot.value, S.veil ? 0.35 : 0.9); U.gk.value *= 0.25; const sn = W.wxR.sky === 'snow' || W.wxR.sky === 'fog'; if (sn) { F.color.lerp(hex(0xdfe7f0).multiplyScalar(mix(0.9, 0.16, night)), 0.45); U.bot.value.lerp(F.color, 0.8); } if (W.wxR.sky === 'fog') U.top.value.lerp(F.color, 0.75); else U.bot.value.lerp(F.color, 0.5);
    F.near *= S.near; F.far = Math.min(S.max, F.far * S.far + (W.wxR.sky === 'fog' ? 14 : 20)); if (W.trackLane) F.far = Math.max(F.far, W.wxR.sky === 'fog' ? 90 : 260);
    const l = W.sun.color; g0.setRGB(0.95, 1, 1.06); l.lerp(g0, de * 0.7 * (1 - night)); W.sun.intensity *= S.sun; W.hemiL.intensity *= S.hemi; W.hemiL.color.lerp(g0.setRGB(0.9, 0.97, 1.08), de * 0.6 * (1 - night)); if (W.wxR.sky === 'snow') W.hemiL.groundColor.lerp(hex(0xb8c4da).multiplyScalar(mix(1, 0.4, night)), 0.6);
    if (W.sunSpr) W.sunSpr.material.opacity = c0 * 0.85 * (1 - night); if (Q) { Q.moon.material.opacity *= c0; Q.stars.material.opacity *= c0; if (Q.fire) Q.fire.o.visible = false; }
    X.u.uHz.value.copy(F.color); X.u.uHk.value = S.mt; X.u.uDe.value = S.de; X.u.uLu.value = S.lu; if (X.veil) { X.veil.material.opacity = S.veil * (1 - 0.7 * c0); X.veil.material.color.copy(U.bot.value).lerp(U.top.value, 0.4).multiplyScalar(1.22); X.veil.material.map.offset.x = X.t * 0.0012; }
    W.mistK = 0.35; }
  if (W.scene.background && W.scene.background.isColor) W.scene.background.copy(F.color);
  if (W.post && (W.evening || a > 0)) { const u = W.post.cine.mat.uniforms; if (a > 0 || S) { u.uTeal.value.copy(U.bot.value); u.uGold.value.copy(U.glow.value); } }
  if (X.pr) { const u = X.pr.material.uniforms; u.uT.value = X.t; u.uF.value = (u.uF.value + dt * X.fall) % (X.pr.material.uniforms.uB.value.y * X.pr.material.uniforms.uB.value.x * 10); u.uC.value.copy(F.color).lerp(hex(0xffffff), 0.55).multiplyScalar(mix(1.1, 0.6, night)); u.uO.value = (X.fall > 5 ? 0.62 : 0.92) * (1 - c0); X.pr.geometry.setDrawRange(0, X.pr.userData.n * (W.lowQ ? 3 : 6)); }
}
