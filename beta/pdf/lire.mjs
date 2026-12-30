/* PeakRun · Lire un PDF pour l'import d'un programme. Chargé seulement quand un PDF est choisi ; rien n'est envoyé.
   pdf.js (Mozilla, licence Apache 2.0, version 4.10.38) donne les textes et les traits ; on en refait des lignes et des cases. */
const DAY = /^(lun|mar|mer|jeu|ven|sam|dim|mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?$/i, HEAD = /^(semaine|sem\.?|week|wk\.?|date|jour|day|s[eé]ance|session|workout|distance.*|dur[eé]e.*|duration.*|notes?)$/i;
const uniq = (L, tol) => { const o = []; for (const v of L.sort((a, b) => a - b)) if (!o.length || v - o[o.length - 1] > tol) o.push(v); return o; };
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

function rules(ol, OPS, base) { // traits et bords de cases dessinés sur la page
  const S = [], st = []; let m = base, path = [];
  const seg = (a, b) => { const [x0, y0] = a, [x1, y1] = b; if (Math.abs(y0 - y1) < 1 && Math.abs(x0 - x1) > 4) S.push({ h: 1, p: (y0 + y1) / 2, a: Math.min(x0, x1), b: Math.max(x0, x1) }); else if (Math.abs(x0 - x1) < 1 && Math.abs(y0 - y1) > 4) S.push({ h: 0, p: (x0 + x1) / 2, a: Math.min(y0, y1), b: Math.max(y0, y1) }); };
  const paint = new Set([OPS.stroke, OPS.closeStroke, OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
  ol.fnArray.forEach((f, i) => {
    const A = ol.argsArray[i];
    if (f === OPS.save) st.push(m); else if (f === OPS.restore) m = st.pop() || base; else if (f === OPS.transform) m = mul(m, A);
    else if (f === OPS.paintFormXObjectBegin) { st.push(m); if (A && A[0]) m = mul(m, A[0]); } else if (f === OPS.paintFormXObjectEnd) m = st.pop() || base;
    else if (f === OPS.constructPath) { const [ops, v] = A; let k = 0, c = null, s = null; for (const o of ops) {
      if (o === OPS.rectangle) { const [x, y, w, h] = [v[k], v[k + 1], v[k + 2], v[k + 3]]; k += 4; const a = at(m, x, y), b = at(m, x + w, y + h), W = Math.abs(a[0] - b[0]), H = Math.abs(a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (H < 3) path.push([[a[0], my], [b[0], my]]); else if (W < 3) path.push([[mx, a[1]], [mx, b[1]]]); else path.push([[a[0], a[1]], [b[0], a[1]]], [[a[0], b[1]], [b[0], b[1]]], [[a[0], a[1]], [a[0], b[1]]], [[b[0], a[1]], [b[0], b[1]]]); }
      else if (o === OPS.moveTo) { c = s = at(m, v[k], v[k + 1]); k += 2; } else if (o === OPS.lineTo) { const n = at(m, v[k], v[k + 1]); k += 2; if (c) path.push([c, n]); c = n; }
      else if (o === OPS.curveTo) { c = at(m, v[k + 4], v[k + 5]); k += 6; } else if (o === OPS.curveTo2 || o === OPS.curveTo3) { c = at(m, v[k + 2], v[k + 3]); k += 4; } else if (o === OPS.closePath) { if (c && s) path.push([c, s]); c = s; } } }
    else if (paint.has(f)) { path.forEach(([a, b]) => seg(a, b)); path = []; } else if (f === OPS.endPath) path = [];
  });
  return S.slice(0, 6000);
}
function grids(S) { // traits qui se touchent → tableaux
  const id = S.map((_, i) => i), find = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; }, T = 4, H = [], V = []; S.forEach((s, i) => (s.h ? H : V).push(i));
  for (const i of H) for (const j of V) { const h = S[i], v = S[j]; if (v.p >= h.a - T && v.p <= h.b + T && h.p >= v.a - T && h.p <= v.b + T) id[find(i)] = find(j); }
  const G = {}; S.forEach((s, i) => { const g = G[find(i)] ??= { y: [], x: [] }; (s.h ? g.y : g.x).push(s.p); });
  return Object.values(G).map(g => ({ y: uniq(g.y, 4), x: uniq(g.x, 4) })).filter(g => g.y.length >= 3 && g.x.length >= 3);
}
const join = L => { // mots voisins → lignes de texte
  const rows = []; for (const t of [...L].sort((a, b) => a.y - b.y || a.x - b.x)) { const r = rows.find(r => Math.abs(r.y - t.y) < Math.max(2, Math.min(r.h, t.h) * 0.45)); if (r) r.t.push(t); else rows.push({ y: t.y, h: t.h, t: [t] }); }
  return rows.map(r => { const C = []; for (const t of r.t.sort((a, b) => a.x - b.x)) { const c = C[C.length - 1], g = c ? t.x - c.x1 : 0; const lab = x => DAY.test(x.trim()) || HEAD.test(x.trim()); if (c && g < Math.max(6, t.h * 0.9) && !(lab(c.s) && lab(t.s))) { c.s += (g > t.h * 0.12 && !/\s$/.test(c.s) && !/^\s/.test(t.s) ? ' ' : '') + t.s; c.x1 = Math.max(c.x1, t.x + t.w); } else C.push({ x: t.x, x1: t.x + t.w, s: t.s }); } return { y: r.y, h: r.h, C, t: r.t }; });
};
// une ligne trop pleine pour recevoir le mot suivant est une phrase coupée par la mise en page : on la recolle ; sinon c'est un vrai retour à la ligne
const cut = (a, b, max) => { const w = r => r.C[r.C.length - 1].x1 - r.C[0].x, sb = b.C[0].s.trim(), sa = a.C[a.C.length - 1].s.trim(); if (/^[-•·▪*]/.test(sb) || /^[A-ZÀ-Ý][^:]{1,12}:/.test(sb)) return false; if (/^[a-zà-ÿ,)]/.test(sb) || /([,(+]|(^|\s)(x|de|à|of|at|et|and|with|avec|w\/))$/i.test(sa)) return true; const f = sb.split(/\s/)[0].length * w(b) / Math.max(1, b.C.reduce((n, c) => n + c.s.length + 1, 0)); return w(a) + f + a.h * 0.2 > max; };
const wide = L => Math.max(0, ...join(L).map(r => r.C[r.C.length - 1].x1 - r.C[0].x));
const text = (L, max) => { const R = join(L), m = max || wide(L); let o = ''; R.forEach((r, k) => { o += (k ? cut(R[k - 1], r, m) ? ' ' : '\n' : '') + r.C.map(c => c.s.trim()).join(' '); }); return o.replace(/[ \u00a0]+/g, ' ').trim(); };

let carry = null; // colonnes du tableau, gardées d'une page à l'autre
function loose(items) { // hors des tableaux tracés : lignes simples, ou tableau sans traits repéré par ses titres de colonnes
  const R = join(items), out = [], isH = r => { const n = r.C.map(c => c.s.trim()); return n.length >= 3 && (n.filter(x => DAY.test(x)).length >= 3 || n.filter(x => HEAD.test(x)).length >= 2); };
  let i = 0; const pw = Math.max(0, ...R.map(r => r.C.length < 3 ? r.C[r.C.length - 1].x1 - r.C[0].x : 0)); let pv = null;
  const plain = r => { const l = out[out.length - 1], one = r.C.map(c => c.s.trim()); if (pv && l && l.l && r.C.length === 1 && Math.abs(pv.h - r.h) < 1 && r.y - pv.y < r.h * 2.2 && !DAY.test(one[0].split(/[\s:]/)[0]) && cut(pv, r, pw) && !/^(semaine|week|jour|day)\b/i.test(one[0])) l.c[l.c.length - 1] += ' ' + one[0]; else out.push({ y: r.y, c: one, l: 1 }); pv = r; };
  while (i < R.length && !isH(R[i])) { if (carry && i === 0) break; plain(R[i++]); }
  while (i < R.length) {
    let cols = carry; if (isH(R[i])) { cols = R[i].C.map(c => ({ x: c.x, x1: c.x1 })); out.push({ y: R[i].y, c: R[i].C.map(c => c.s.trim()) }); i++; } if (!cols) { plain(R[i++]); continue; } carry = cols;
    const B = []; while (i < R.length && !isH(R[i])) B.push(R[i++]); if (!B.length) continue;
    const cells = B.flatMap(r => r.t), L = cells.filter(t => cols.some(c => Math.abs(c.x - t.x) < 3)).length, M = cells.filter(t => cols.some(c => Math.abs(c.x + c.x1 - 2 * t.x - t.w) < 6)).length;
    const col = t => { if (L >= M) { let j = 0; cols.forEach((c, q) => { if (c.x - 4 <= t.x) j = q; }); return j; } const m = t.x + t.w / 2; let j = 0; cols.forEach((c, q) => { if (Math.abs((c.x + c.x1) / 2 - m) < Math.abs((cols[j].x + cols[j].x1) / 2 - m)) j = q; }); return j; };
    const anc = B.filter(r => r.t.some(t => col(t) === 0 && /\d/.test(t.s))).map(r => r.y), rows = []; let end = [];
    if (anc.length >= 2) { const mid = B[0].y < anc[0] - 2; const tail = []; for (const [q, r] of B.entries()) { if (tail.length || (r.y > anc[anc.length - 1] && q && r.y - B[q - 1].y > r.h * 2 && r.C.length === 1)) { tail.push(r); continue; } let k = 0; anc.forEach((a, q) => { if (mid ? Math.abs(a - r.y) < Math.abs(anc[k] - r.y) : a <= r.y + 2) k = q; }); (rows[k] ??= []).push(...r.t); } end = tail; }
    else { const g = B.slice(1).map((r, k) => r.y - B[k].y), lo = Math.min(...g), hi = Math.max(...g), th = hi > lo * 1.35 ? (lo + hi) / 2 : 0; B.forEach((r, k) => { if (!k || g[k - 1] > th) rows.push([]); rows[rows.length - 1].push(...r.t); }); }
    const mw = cols.map((_, q) => Math.max(0, ...rows.filter(Boolean).map(t => wide(t.filter(u => col(u) === q))))); for (const t of rows.filter(Boolean)) out.push({ y: Math.min(...t.map(q => q.y)), c: cols.map((_, q) => text(t.filter(u => col(u) === q), mw[q])) }); end.forEach(plain);
  }
  return out;
}

export async function lire(buf) { // → { rows, text } ; text vide = PDF numérisé (une image)
  const P = await import('./pdf.min.mjs'); P.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.mjs', import.meta.url).href;
  const task = P.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true, useSystemFonts: true, stopAtErrors: false, verbosity: 0 }), rows = [], lines = []; carry = null;
  try {
    const doc = await task.promise;
    for (let n = 1; n <= Math.min(doc.numPages, 60); n++) {
      const pg = await doc.getPage(n), vp = pg.getViewport({ scale: 1 }), tc = await pg.getTextContent(), I = [];
      for (const t of tc.items) { if (!t.str || !t.str.trim()) continue; const m = mul(vp.transform, t.transform); if (Math.abs(m[1]) > Math.abs(m[0])) continue; const h = Math.hypot(m[2], m[3]) || 10; I.push({ s: t.str, x: m[4], y: m[5] - h * 0.35, w: t.width, h }); }
      let G = []; try { G = grids(rules(await pg.getOperatorList(), P.OPS, vp.transform)); } catch (e) { /* traits illisibles : on se fie aux positions */ }
      const blocks = [], free = I.filter(t => { const g = G.find(g => t.y > g.y[0] - 1 && t.y < g.y[g.y.length - 1] + 1 && t.x + 2 > g.x[0] && t.x < g.x[g.x.length - 1]); if (!g) return true; const r = Math.max(0, g.y.findLastIndex ? g.y.findLastIndex(y => y <= t.y) : g.y.filter(y => y <= t.y).length - 1), c = Math.max(0, g.x.filter(x => x <= t.x + Math.min(3, t.w / 2)).length - 1); ((g.R ??= [])[r] ??= [])[c] ??= []; g.R[r][c].push(t); return false; });
      for (const g of G) { const mw = g.x.map((_, j) => Math.max(0, ...(g.R || []).filter(Boolean).map(r => r[j] ? wide(r[j]) : 0))); (g.R || []).forEach((r, k) => { if (r) blocks.push({ y: g.y[k], c: Array.from({ length: g.x.length - 1 }, (_, j) => r[j] ? text(r[j], mw[j]) : '') }); }); }
      if (G.some(g => g.R)) carry = null; blocks.push(...loose(free)); blocks.sort((a, b) => a.y - b.y);
      for (const b of blocks) { rows.push(b.c); const c = b.c.filter(Boolean); lines.push(b.l ? c.join(' ') : c.join(' : ').replace(/\n/g, ', ')); } lines.push('');
      pg.cleanup();
    }
  } finally { task.destroy(); }
  return { rows, text: lines.join('\n').trim() };
}
