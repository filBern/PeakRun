/* PeakRun · Effets de la 3D
   Image de cinéma (halo des lumières, ombres douces dans les recoins, flou du lointain, vignette), vent dans la végétation,
   buée du souffle et traces de pas dans la neige, relief du terrain autour des circuits.
   Trois niveaux : haute (tout), moyenne (halo, flou lointain, vignette), basse (rien : rendu direct). */
import * as THREE from './three.module.min.js';
import { EffectComposer } from './fx/postprocessing/EffectComposer.js';
import { RenderPass } from './fx/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './fx/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './fx/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from './fx/postprocessing/Pass.js';

/* ---------- Passe « cinéma » : ombres douces des recoins + flou du lointain, avec la profondeur (même logarithmique) ---------- */
class CinePass extends Pass {
  constructor(camera, opts) {
    super();
    this.camera = camera;
    this.mat = new THREE.ShaderMaterial({
      defines: { LOGDEPTH: opts.logDepth ? 1 : 0, AO: opts.ao ? 1 : 0 },
      uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uNear: { value: camera.near }, uFar: { value: camera.far }, uRes: { value: new THREE.Vector2(1, 1) }, uDof: { value: opts.dof || 0 }, uDofNear: { value: opts.dofNear || 70 }, uDofFar: { value: opts.dofFar || 260 }, uMist: { value: 0 }, uSun: { value: new THREE.Vector2(0.5, 0.6) }, uAsp: { value: 1.7 }, uTeal: { value: new THREE.Color(0x2fb4c4) }, uGold: { value: new THREE.Color(0xffc25a) }, uAo: { value: opts.aoStrength || 0.55 }, uFg: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform float uNear, uFar, uDof, uDofNear, uDofFar, uAo, uFg; uniform vec2 uRes; uniform float uMist, uAsp; uniform vec2 uSun; uniform vec3 uTeal, uGold; varying vec2 vUv;
        float dist(vec2 uv) { float d = texture2D(tDepth, uv).x;
        #if LOGDEPTH
          return exp2(d * log2(uFar + 1.0)) - 1.0;
        #else
          float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
        #endif
        }
        void main() {
          vec4 c = texture2D(tDiffuse, vUv); float w = dist(vUv); vec2 px = 1.0 / uRes;
          // flou du lointain : un disque de 8 échantillons dont la taille grandit avec la distance
          float b = max(uDof * smoothstep(uDofNear, uDofFar, w), uFg * 2.6 * (1.0 - smoothstep(1.4, 3.6, w)));
          if (b > 0.05) { vec3 acc = c.rgb; float n = 1.0;
            for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398 + 0.39; vec2 o = vec2(cos(a), sin(a)) * px * b * 3.0; acc += texture2D(tDiffuse, vUv + o).rgb; n += 1.0; }
            c.rgb = acc / n; }
        #if AO
          // ombres douces des recoins : un point plus loin que ses voisins est dans un creux
          if (w < 120.0) { float occ = 0.0; float R = clamp(22.0 / w, 2.0, 18.0);
            for (int i = 0; i < 10; i++) { float a = float(i) * 0.628 + 0.2; float rr = R * (0.45 + 0.55 * fract(float(i) * 0.618));
              float wn = dist(vUv + vec2(cos(a), sin(a)) * px * rr); float dz = w - wn; occ += clamp(dz / (0.35 + w * 0.02), 0.0, 1.0) * (1.0 - smoothstep(0.6, 3.0 + w * 0.04, dz)); }
            c.rgb *= 1.0 - uAo * (occ / 10.0) * (1.0 - smoothstep(60.0, 120.0, w)); }
        #endif
          // brume de forêt : dorée autour du soleil, turquoise ailleurs, avec des rais de lumière entre les troncs
          if (uMist > 0.01) { vec2 p = (vUv - uSun) * vec2(uAsp, 1.0); float g = exp(-dot(p, p) * 2.6), f = smoothstep(10.0, 95.0, w) * uMist;
            c.rgb = mix(c.rgb, mix(uTeal, uGold * 1.25, g), f * (0.26 + 0.6 * g));
        #if AO
            float jt = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), ray = 0.0; for (int i = 0; i < 10; i++) { vec2 q = mix(vUv, uSun, (float(i) + jt) * 0.075); ray += smoothstep(45.0, 110.0, dist(clamp(q, 0.002, 0.998))); }
            c.rgb += uGold * (ray / 10.0) * exp(-dot(p, p) * 1.5) * 0.34 * uMist * smoothstep(14.0, 60.0, w);
        #endif
          }
          gl_FragColor = c;
        }`
    });
    this.quad = new FullScreenQuad(this.mat);
  }
  setSize(w, h) { this.mat.uniforms.uRes.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    this.mat.uniforms.tDiffuse.value = readBuffer.texture; this.mat.uniforms.tDepth.value = readBuffer.depthTexture;
    this.mat.uniforms.uNear.value = this.camera.near; this.mat.uniforms.uFar.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
}
const VIGNETTE = { uniforms: { tDiffuse: { value: null }, uV: { value: 0.32 }, uSh: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3() }, uSat: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float uV; uniform vec3 uSh; uniform vec3 uHi; uniform float uSat; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(0.299, 0.587, 0.114)); c.rgb = mix(vec3(l), c.rgb, uSat); c.rgb += uSh * (1.0 - smoothstep(0.0, 0.55, l)) + uHi * smoothstep(0.45, 1.0, l); vec2 d = vUv - 0.5; c.rgb *= 1.0 - uV * smoothstep(0.25, 0.85, dot(d, d) * 2.2); gl_FragColor = c; }' };
class VignettePass extends Pass {
  constructor(v) { super(); this.mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(VIGNETTE.uniforms), vertexShader: VIGNETTE.vertexShader, fragmentShader: VIGNETTE.fragmentShader }); this.mat.uniforms.uV.value = v; this.quad = new FullScreenQuad(this.mat); }
  render(renderer, writeBuffer, readBuffer) { this.mat.uniforms.tDiffuse.value = readBuffer.texture; renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer); }
}

export function setupPost(world, level) {
  if (!level || level === 'basse') return null;
  try {
    const r = world.renderer, size = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType });
    rt.depthTexture = new THREE.DepthTexture(size.x * pr, size.y * pr); rt.depthTexture.type = THREE.UnsignedIntType;
    const comp = new EffectComposer(r, rt);
    comp.renderTarget2.depthTexture = new THREE.DepthTexture(size.x * pr, size.y * pr); comp.renderTarget2.depthTexture.type = THREE.UnsignedIntType;
    comp.addPass(new RenderPass(world.scene, world.camera));
    const night = world.night, bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), night ? 0.42 : 0.32, 0.5, night ? 0.8 : 0.88); comp.addPass(bloom); // halo des lumières (plus présent la nuit)
    const cine = new CinePass(world.camera, { logDepth: !!world.renderer.capabilities.logarithmicDepthBuffer, ao: level === 'haute', dof: level === 'haute' ? 1.6 : 1.1, dofNear: world.P && (world.P.loop || world.scn) ? 90 : 60, dofFar: world.P && world.P.loop ? 320 : 220 });
    comp.addPass(cine);
    comp.addPass(new OutputPass());
    const vig = new VignettePass(0.34), G = world.grade; if (G) { vig.mat.uniforms.uSh.value.set(...G.sh); vig.mat.uniforms.uHi.value.set(...G.hi); vig.mat.uniforms.uSat.value = G.sat; } comp.addPass(vig); const V = new THREE.Vector3(); // étalonnage façon affiche : ombres froides, lumières chaudes
    const post = { comp, cine, bloom, level, vig,
      setMist: (t, dir, cam) => { const u = cine.mat.uniforms; u.uMist.value = t; u.uAsp.value = cam.aspect; V.copy(cam.position).addScaledVector(dir, 300).project(cam); u.uSun.value.set(V.z < 1 ? V.x / 2 + 0.5 : -3, V.y / 2 + 0.5); vig.mat.uniforms.uV.value = 0.34 + 0.3 * t; vig.mat.uniforms.uSat.value = (G ? G.sat : 1) + 0.08 * t; },
      setSize: (w, h) => { comp.setPixelRatio(r.getPixelRatio()); comp.setSize(w, h); cine.setSize(w * r.getPixelRatio(), h * r.getPixelRatio()); },
      render: () => comp.render() };
    post.setSize(size.x, size.y);
    return post;
  } catch (e) { console.warn('effets 3D indisponibles', e); return null; }
}

/* ---------- Vent : les arbres, buissons et herbes ondulent (le haut bouge, le pied reste) ---------- */
export function windify(world) {
  const T = world.fxTime || (world.fxTime = { value: 0 }), done = new Set();
  world.world && world.world.traverse(o => {
    if (!o.isMesh || !o.userData.sway || !o.material || done.has(o.material)) return;
    const m = o.material, amp = o.userData.sway; done.add(m);
    m.onBeforeCompile = sh => {
      sh.uniforms.uWT = T; sh.uniforms.uWA = { value: amp };
      sh.vertexShader = 'uniform float uWT; uniform float uWA;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ip = vec3(0.0);
        #ifdef USE_INSTANCING
          ip = instanceMatrix[3].xyz;
        #endif
          float hh = max(0.0, position.y); float w = sin(uWT * 1.6 + ip.x * 0.23 + ip.z * 0.19) * 0.65 + sin(uWT * 3.1 + ip.x * 0.7 + ip.z * 0.4) * 0.25;
          transformed.x += w * uWA * hh * hh * 0.012; transformed.z += w * uWA * hh * hh * 0.008; }`);
    };
    m.customProgramCacheKey = () => 'wind' + amp; m.needsUpdate = true;
  });
}

/* ---------- Buée du souffle (par temps froid) et traces de pas dans la neige ---------- */
let puffTex = null;
function puffTexture() {
  if (puffTex) return puffTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  puffTex = new THREE.CanvasTexture(c); return puffTex;
}
export function setupLife(world) {
  const L = { puffs: [], prints: null, pi: 0, last: new Map() };
  if ((world.winter || world.snowy) && !world.rain) { // buée : 40 petits nuages réutilisés
    const mat = new THREE.SpriteMaterial({ map: puffTexture(), transparent: true, depthWrite: false, opacity: 0 });
    for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(mat.clone()); s.visible = false; world.scene.add(s); L.puffs.push({ s, t: 9 }); }
  }
  if (world.winter || world.snowy) { // traces de pas : 600 empreintes en anneau
    const g = new THREE.CircleGeometry(0.09, 10); g.rotateX(-Math.PI / 2); g.scale(1, 1, 1.9);
    const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x8796a6, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 600);
    const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 600; i++) im.setMatrixAt(i, z); im.frustumCulled = false; world.scene.add(im); L.prints = im;
  }
  world.life = L;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export function lifeFrame(world, dt) {
  const L = world.life; if (!L) return;
  const cam = world.camera.position;
  for (const [id, r] of world.runners) {
    const u = r.obj.userData; if (u.bike || r.v < 0.5) continue;
    const p = r.obj.position; if (p.distanceToSquared(cam) > 3600) continue;
    const ph = u.phase || 0, lp = L.last.get(id) ?? ph; L.last.set(id, ph);
    const crossed = k => (lp < k && ph >= k) || (k === 0 && ph < lp); // pied qui touche le sol
    for (const [k, side] of [[0, -1], [0.5, 1]]) if (crossed(k) && L.prints) {
      const h = r.obj.rotation.y; _e.set(0, h, 0); _q.setFromEuler(_e);
      _v.set(p.x + Math.cos(h) * side * 0.1, p.y - (u.lastBob || 0) + 0.015, p.z - Math.sin(h) * side * 0.1);
      L.prints.setMatrixAt(L.pi, _m.compose(_v, _q, _s)); L.pi = (L.pi + 1) % 600; L.prints.instanceMatrix.needsUpdate = true;
    }
    if (L.puffs.length && crossed(0.5)) { // une expiration par foulée
      const P = L.puffs.find(x => x.t > 1.3); if (P) { const h = r.obj.rotation.y; P.t = 0; P.s.visible = true; P.s.position.set(p.x + Math.sin(h) * 0.25, p.y + 1.62, p.z + Math.cos(h) * 0.25); P.vx = Math.sin(h) * 0.35; P.vz = Math.cos(h) * 0.35; }
    }
  }
  for (const P of L.puffs) { if (P.t > 1.3) { P.s.visible = false; continue; } P.t += dt; const k = P.t / 1.3; P.s.material.opacity = 0.32 * (1 - k); P.s.scale.setScalar(0.18 + k * 0.6); P.s.position.y += dt * 0.15; P.s.position.x += (P.vx || 0) * dt; P.s.position.z += (P.vz || 0) * dt; }
}

/* ---------- Relief du terrain autour d'un circuit (thèmes Forêt et Sommets) ---------- */
export function loopTerrain(world, W, opts) {
  const P = world.P, n = P.n, B = world.box;
  const cell = 16, hash = new Map(), key = (i, j) => i * 73856093 ^ j * 19349663;
  for (let i = 0; i < n; i += 2) { const k = key(Math.floor(P.x[i] / cell), Math.floor(P.z[i] / cell)); let a = hash.get(k); if (!a) hash.set(k, a = []); a.push(i); }
  const near = (x, z, R) => { // distance au sentier et hauteur la plus basse du sentier à proximité
    let best = 1e9, cap = 1e9; const ci = Math.floor(x / cell), cj = Math.floor(z / cell), s = Math.ceil(R / cell);
    for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) { const L = hash.get(key(ci + a, cj + b)); if (!L) continue;
      for (const i of L) { const d = Math.hypot(P.x[i] - x, P.z[i] - z); if (d < best) best = d; if (d < R) cap = Math.min(cap, P.y[i] - 0.15 + Math.max(0, d - 35) * 0.6); } }
    return [best, cap];
  };
  const A = opts.amp, ext = B.R * 1.55 + 160, N = 150, size = ext * 2;
  const geo = new THREE.PlaneGeometry(size, size, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, seed = opts.seed || 1;
  const noise = (x, z) => { let v = 0, a = 1, f = 1 / 140; for (let o = 0; o < 4; o++) { v += a * (Math.sin(x * f + seed * 1.7 + o) * Math.cos(z * f * 1.13 - seed + o * 2.1) + 0.5 * Math.sin((x + z) * f * 0.71 + o * 3.3)); a *= 0.5; f *= 2.03; } return v; };
  const H = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + B.cx, z = pos.getZ(i) + B.cz, [d, cap] = near(x, z, 70), edge = Math.max(Math.abs(pos.getX(i)), Math.abs(pos.getZ(i))) / ext;
    const env = Math.min(1, Math.max(0, (d - 10) / 55)) * (1 - Math.max(0, (edge - 0.75) / 0.25)); // plat près du sentier et au bord du terrain
    let h = (noise(x, z) * 0.55 + 0.45) * A * env; { const k = 0.01 + Math.min(3, Math.max(0, (d - 8) * 0.3)), g = cap - h; h = g > k ? h : g < -k ? cap : cap - (g + k) * (g + k) / (4 * k); } // minimum adouci : pas de plateau tranché if (d > 70) h = Math.max(h, -2);
    H[i] = Math.max(-3, h); pos.setY(i, H[i]);
  }
  geo.computeVertexNormals();
  const col = new Float32Array(pos.count * 3), c0 = new THREE.Color(opts.color), c1 = new THREE.Color(opts.high), nr = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) { const k = Math.min(1, Math.max(0, H[i] / (A * 0.8))), steep = 1 - nr.getY(i); const c = c0.clone().lerp(c1, k * 0.7 + Math.min(0.5, steep * 2)); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: opts.map || null, roughness: 0.95 }); if (opts.map) { opts.map.repeat.set(size / 7, size / 7); }
  const m = new THREE.Mesh(geo, mat); m.position.set(B.cx, -0.03, B.cz); m.receiveShadow = true; m.userData.ground = true; W.add(m);
  const step = size / N, half = ext;
  world.hAt = (x, z) => { const gx = (x - B.cx + half) / step, gz = (z - B.cz + half) / step; if (gx < 0 || gz < 0 || gx >= N || gz >= N) return 0;
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, I = (a, b) => H[b * (N + 1) + a];
    return (I(i, j) * (1 - fx) + I(i + 1, j) * fx) * (1 - fz) + (I(i, j + 1) * (1 - fx) + I(i + 1, j + 1) * fx) * fz; };
  world.trackNear = near;
  return m;
}
// pose les objets du décor (arbres, roches, maisons…) sur le relief, sauf ceux près du sentier
export function settleOnTerrain(world, W) {
  if (!world.hAt) return;
  const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  W.traverse(o => {
    if (o.userData.ground || o.userData.noSettle) return;
    if (o.isInstancedMesh) { let ch = false;
      for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, M); M.decompose(p, q, s); if (Math.abs(p.y) > 0.25) continue; const [d] = world.trackNear(p.x, p.z, 8); if (d < 6) continue; p.y += world.hAt(p.x, p.z); M.compose(p, q, s); o.setMatrixAt(k, M); ch = true; }
      if (ch) { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere && o.computeBoundingSphere(); }
    } else if ((o.isMesh || o.isGroup) && o.parent === W && Math.abs(o.position.y) <= 0.25) {
      // un grand maillage déjà en coordonnées du monde (piste, talus, rubans) reste où il est : sinon toute la piste
      // montait de la hauteur du relief au point 0,0 et flottait au-dessus des coureurs
      if (o.isMesh && o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 25) return; } const [d] = world.trackNear(o.position.x, o.position.z, 8); if (d >= 6) o.position.y += world.hAt(o.position.x, o.position.z); }
  });
}

/* ---------- Le monde qui réagit : spectateurs qui applaudissent, bénévoles qui montrent le chemin ---------- */
function mergeGeo(list) { // assemble des géométries indexées en une seule (mêmes attributs)
  const pos = [], nor = [], uv = [], idx = []; let off = 0;
  for (const g of list) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (const k of g.index.array) idx.push(k + off); off += g.attributes.position.count; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.setIndex(idx); return m;
}
export function addCrowd(world, W) {
  const P = world.P, loop = !!P.loop, D = world.course.D, HW = loop || world.scn ? (world.course.cat === 'route' ? 2.2 : 1.7) : world.roadHW ? world.roadHW + 0.4 : 1.6;
  const spots = [], r = (s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296)(Math.floor(D) || 7);
  const groundY = (x, z, p) => loop || world.scn ? (world.hAt ? world.hAt(x, z) : 0) : p.y;
  const ring = (d, n, kind) => { // foule de part et d'autre, en rangées
    for (const sd of [-1, 1]) { let g0 = d - 10; for (let k = 0; k < n; k++) { if (r() < 0.3) g0 += 1.5 + r() * 2.5; const row = Math.floor(r() * 3), dd = Math.min(d + 14, g0 + (k / n) * 16 + (r() - 0.5) * 1.6), p = world.at(dd), lat = sd * (HW + 1.5 + row * 0.8 + r() * 0.5); // petits groupes, pas des rangées droites
      const x = p.x + Math.cos(p.h) * lat, z = p.z - Math.sin(p.h) * lat; spots.push({ x, y: groundY(x, z, p), z, face: p.h + (sd > 0 ? -Math.PI / 2 : Math.PI / 2) + (r() - 0.5) * 0.7, kind, d: dd, ph: r() * 6.28, sp: 4 + r() * 4, c: r(), sc: 0.84 + r() * 0.28, hat: kind === 'fan' ? Math.floor(r() * 3) : 1, hc: r(), lc: r() }); } }
  };
  ring(0, 26, 'fan'); if (!loop) ring(D, 26, 'fan');
  if (!loop && D > 600) for (const x of [32, 62, 92]) { ring(x, 14, 'fan'); ring(D - x, 14, 'fan'); ring(x + 8, 3, 'aid'); ring(D - x - 8, 3, 'aid'); } // la foule et les bénévoles tout le long de la clairière de départ et d'arrivée
  for (const d of (world.course.ravitos || [])) ring(d + 3, 4, 'aid');
  // bénévoles dans les virages serrés (au moins 150 m entre deux)
  let last = -1e9; const step = 10;
  for (let d = 60; d < (loop ? world.Lp : D) - 60; d += step) {
    const a = world.at(d - 15).h, b = world.at(d + 15).h, turn = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    if (Math.abs(turn) > 0.7 && d - last > 150) { last = d; const p = world.at(d), sd = turn > 0 ? 1 : -1, lat = sd * (HW + 1.8), x = p.x + Math.cos(p.h) * lat, z = p.z - Math.sin(p.h) * lat;
      spots.push({ x, y: groundY(x, z, p) + (loop && !world.hAt ? 0 : 0), z, face: p.h + (sd > 0 ? -Math.PI / 2 : Math.PI / 2), kind: 'vol', d, ph: r() * 6.28, sp: 2.2, c: 0, lc: r(), turn: sd }); }
  }
  if (!spots.length) return null;
  const N = spots.length, body = new THREE.CapsuleGeometry(0.19, 0.5, 3, 8), legs = mergeGeo([0.085, -0.085].map(x => { const g = new THREE.CapsuleGeometry(0.075, 0.55, 3, 8); g.translate(x, -0.02, 0); return g; })), head = new THREE.SphereGeometry(0.13, 10, 8), arm = new THREE.CapsuleGeometry(0.045, 0.42, 2, 6);
  arm.translate(0, 0.25, 0); // pivot à l'épaule
  const std = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const mk = (g, m) => { const im = new THREE.InstancedMesh(g, m, N); im.userData.noSettle = true; im.frustumCulled = false; W.add(im); return im; };
  const hatG = new THREE.SphereGeometry(0.142, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), brimG = new THREE.BoxGeometry(0.2, 0.02, 0.16); brimG.translate(0, 0.0, 0.13);
  const B = mk(body, std(0xffffff)), Lg = mk(legs, std(0xffffff)), Hd = mk(head, std(0xffffff)), A1 = mk(arm, std(0xffffff)), A2 = mk(arm, std(0xffffff)), Ht = mk(hatG, std(0xffffff)), Br = mk(brimG, std(0xffffff));
  const pt = !!world.peint, SH = (pt ? ['#b5674b', '#7f98a6', '#d1ab66', '#8c9a60', '#94788a', '#c78c5e', '#86a297', '#e8dabb', '#5f5a70', '#c8938a'] : ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c', '#ecf0f1', '#34495e', '#ff6b9a']).map(c => new THREE.Color(c)), VEST = new THREE.Color(pt ? '#d98a4a' : '#ff7a1a'), AID = new THREE.Color(pt ? '#67879a' : '#1f6fb2');
  const PANTS = (pt ? ['#4a4456', '#5f6a7c', '#8a7458', '#5a4640', '#6d7050'] : ['#2b3440', '#3b5578', '#7a6a4f', '#1c1c1c', '#5a6b4a']).map(c => new THREE.Color(c)), SKIN = ['#e8c09c', '#d9ad8c', '#b8865e', '#8d5e3c', '#f0d0b0'].map(c => new THREE.Color(c)), HAIR = ['#2a1d14', '#14110f', '#6b4a2b', '#b48a4f', '#9a9a9a'].map(c => new THREE.Color(c));
  spots.forEach((s, i) => { const c = s.kind === 'vol' ? VEST : s.kind === 'aid' ? AID : SH[Math.floor(s.c * SH.length)]; B.setColorAt(i, c); A1.setColorAt(i, c); A2.setColorAt(i, c);
    Lg.setColorAt(i, PANTS[Math.floor(s.lc * PANTS.length) % PANTS.length]); Hd.setColorAt(i, SKIN[Math.floor(s.ph * 7) % SKIN.length]);
    const hc = s.hat === 0 ? HAIR[Math.floor(s.hc * HAIR.length) % HAIR.length] : s.kind !== 'fan' ? c : SH[Math.floor(s.hc * SH.length) % SH.length]; Ht.setColorAt(i, hc); Br.setColorAt(i, hc); });
  const crowd = { spots, B, Lg, Hd, A1, A2, Ht, Br, t: 0, near: spots.map((_, i) => i) };
  for (const im of [B, Lg, Hd, A1, A2, Ht, Br]) if (im.instanceColor) im.userData.col = im.instanceColor.array.slice();
  crowdPose(crowd, 0);
  world.crowd = crowd; return crowd;
}
const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _P = new THREE.Vector3(), _S = new THREE.Vector3(1, 1, 1), _O = new THREE.Vector3();
const CROWD_R = 170 * 170;
function crowdNear(C, cam) { // seuls les gens à moins de 170 m sont dessinés : une foule à des kilomètres ne coûte rien
  const L = []; C.spots.forEach((s, i) => { if ((s.x - cam.x) ** 2 + (s.z - cam.z) ** 2 < CROWD_R) L.push(i); });
  if (L.length === C.near.length && L.every((v, k) => v === C.near[k])) return; C.near = L;
  for (const im of [C.B, C.Lg, C.Hd, C.A1, C.A2, C.Ht, C.Br]) { im.count = L.length; im.visible = L.length > 0; const c = im.userData.col; if (!c) continue; const a = im.instanceColor.array; L.forEach((i, k) => { a[k * 3] = c[i * 3]; a[k * 3 + 1] = c[i * 3 + 1]; a[k * 3 + 2] = c[i * 3 + 2]; }); im.instanceColor.needsUpdate = true; }
}
function crowdPose(C, t) {
  const { spots, B, Lg, Hd, A1, A2, Ht, Br } = C;
  C.near.forEach((si, i) => {
    const s = spots[si];
    const cheer = s.kind !== 'vol', bob = cheer ? Math.max(0, Math.sin(t * s.sp + s.ph)) * 0.08 : 0;
    _E.set(0, s.face, 0); _Q.setFromEuler(_E);
    const k = s.sc || 1; _S.setScalar(k);
    const put = (im, y, ex) => { _P.set(s.x, s.y + y * k + bob, s.z); im.setMatrixAt(i, _M.compose(_P, _Q, _S)); };
    put(Lg, 0.38, 0); put(B, 0.98, 0); put(Hd, 1.52, 0); put(Ht, s.hat === 2 ? 1.55 : 1.56, 0); // cheveux, casquette ou tuque
    if (s.hat === 1) put(Br, 1.57, 0); else { _S.setScalar(0); put(Br, 1.57, 0); _S.setScalar(k); }
    for (const [im, side] of [[A1, -1], [A2, 1]]) { // bras : applaudir au-dessus de la tête, ou faire signe dans le virage
      let rz, rx;
      // angle autour de l'axe avant : 0 = bras levé, π = bras le long du corps ; vers l'extérieur = -side
      if (s.kind === 'vol') { rz = side === s.turn ? -side * (0.9 + Math.sin(t * s.sp + s.ph) * 0.55) : Math.PI + side * 0.12; rx = 0; }
      else { const clap = Math.sin(t * s.sp * 1.6 + s.ph); rz = s.c > 0.5 ? -side * (0.15 + 0.3 * (0.5 + 0.5 * clap)) : Math.PI - side * (0.9 + 0.5 * (0.5 + 0.5 * clap)); rx = s.c > 0.5 ? -0.15 : -0.6; } // les uns lèvent les bras, les autres applaudissent devant eux
      _E.set(rx, s.face, rz, 'YXZ'); const q = new THREE.Quaternion().setFromEuler(_E);
      _O.set(side * 0.23 * k, 0, 0).applyQuaternion(_Q); _P.set(s.x + _O.x, s.y + 1.25 * k + bob, s.z + _O.z); im.setMatrixAt(i, _M.compose(_P, q, _S));
    }
  });
  _S.setScalar(1); for (const im of [B, Lg, Hd, A1, A2, Ht, Br]) im.instanceMatrix.needsUpdate = true;
}
export function crowdFrame(world, dt) { const C = world.crowd; if (!C) return; C.t += dt; C.n = (C.n || 0) + 1; if (C.n % 20 === 1) crowdNear(C, world.camera.position); if (C.n % 2 || !C.near.length) return; crowdPose(C, C.t); }
