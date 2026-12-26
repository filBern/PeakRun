/* PeakRun · Illustrations des exercices de muscu
   Un petit personnage dessiné en SVG (aucune image externe) : position de départ, puis position d'arrivée.
   Vue de côté, le personnage regarde vers la droite. Angles en degrés :
   - t : buste, à partir de la verticale vers le haut (+ = penché vers l'avant)
   - L : [cuisse, tibia, cuisse arrière-plan, tibia arrière-plan], à partir de la verticale vers le bas (+ = vers l'avant)
   - A : [bras, avant-bras, bras arrière-plan, avant-bras arrière-plan], même repère
   - ft : angle des pieds (défaut : perpendiculaire au tibia), cv : courbure du dos, hd : tête
   - pin : [articulation, x, y] place une articulation ; sinon le point le plus bas touche le sol */
const ILL = (() => {
  const G = 112, K = 0.86, LEN = { T: 34 * K, N: 5 * K, H: 6.5 * K, TH: 23 * K, SH: 22 * K, UA: 15 * K, FA: 14 * K, FT: 8 * K };
  const rad = d => d * Math.PI / 180;
  const dn = (p, a, l) => [p[0] + Math.sin(rad(a)) * l, p[1] + Math.cos(rad(a)) * l];
  const S = { t: 0, L: [0, 0, 0, 0], A: [3, 3, -3, -3] };
  const P = o => Object.assign({}, S, o);

  function side(p) {
    const hip = [0, 0], ta = p.t || 0;
    const sh = [Math.sin(rad(ta)) * LEN.T, -Math.cos(rad(ta)) * LEN.T];
    const hd = ta + (p.hd || 0), neck = [sh[0] + Math.sin(rad(hd)) * LEN.N, sh[1] - Math.cos(rad(hd)) * LEN.N];
    const head = [neck[0] + Math.sin(rad(hd)) * LEN.H, neck[1] - Math.cos(rad(hd)) * LEN.H];
    const J = { hip, sh, head };
    [['N', 0], ['F', 2]].forEach(([s, i]) => {
      const k = dn(hip, p.L[i], LEN.TH), a = dn(k, p.L[i + 1], LEN.SH), fa = p.ft && p.ft[i / 2] != null ? p.ft[i / 2] : p.L[i + 1] + 90;
      J['k' + s] = k; J['a' + s] = a; J['toe' + s] = dn(a, fa, LEN.FT); J['heel' + s] = dn(a, fa + 180, 2);
      const e = dn(sh, p.A[i], LEN.UA); J['e' + s] = e; J['h' + s] = dn(e, p.A[i + 1], LEN.FA);
    });
    let dx, dy;
    if (p.pin) { const q = J[p.pin[0]]; dx = p.pin[1] - q[0]; dy = p.pin[2] - q[1]; }
    else if (p.pinAt) { const q = J[p.pinAt[0]], r = p.pinAt[1]; dx = r[0] - q[0]; dy = r[1] - q[1]; }
    else { const pts = Object.entries(J).map(([k, v]) => k === 'head' ? [v[0], v[1] + LEN.H] : v); dy = G - Math.max(...pts.map(v => v[1])); dx = (p.x != null ? p.x : 80) - 0; }
    dy -= p.lift || 0;
    for (const k in J) J[k] = [J[k][0] + dx, J[k][1] + dy];
    return J;
  }

  const f1 = n => Math.round(n * 10) / 10;
  const ln = (a, b, w, c) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const pl = (pts, w, c) => `<polyline points="${pts.map(q => f1(q[0]) + ',' + f1(q[1])).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const DB = (h, c) => `<g transform="translate(${f1(h[0])} ${f1(h[1])})"><rect x="-5.5" y="-1.6" width="11" height="3.2" rx="1" fill="${c}"/><rect x="-6.5" y="-3.4" width="3" height="6.8" rx="1" fill="${c}"/><rect x="3.5" y="-3.4" width="3" height="6.8" rx="1" fill="${c}"/></g>`;
  const C = { body: '#23323a', far: '#9fb0b8', eq: '#c9d5da', eqLine: '#7d8d95', acc: '#126c76', band: '#e0803a', ground: '#c4d4dc' };

  function figure(p) {
    const J = side(p), o = [];
    // arrière-plan : jambe et bras éloignés
    o.push(pl([J.hip, J.kF, J.aF, J.toeF], 4.2, C.far), ln(J.aF, J.heelF, 4.2, C.far));
    o.push(pl([J.sh, J.eF, J.hF], 3.8, C.far));
    if (p.db && p.db.includes('f')) o.push(DB(J.hF, '#6fa5ab'));
    // buste (courbé au besoin)
    const mid = [(J.hip[0] + J.sh[0]) / 2, (J.hip[1] + J.sh[1]) / 2], ta = rad((p.t || 0) - 90), cv = p.cv || 0;
    const ctl = [mid[0] + Math.sin(ta) * cv * 0 + Math.cos(ta + Math.PI / 2) * -cv, mid[1] + Math.sin(ta + Math.PI / 2) * -cv];
    o.push(`<path d="M${f1(J.hip[0])} ${f1(J.hip[1])} Q${f1(ctl[0])} ${f1(ctl[1])} ${f1(J.sh[0])} ${f1(J.sh[1])}" fill="none" stroke="${C.body}" stroke-width="6.5" stroke-linecap="round"/>`);
    o.push(ln(J.sh, J.head, 3, C.body), `<circle cx="${f1(J.head[0])}" cy="${f1(J.head[1])}" r="${LEN.H}" fill="${C.body}"/>`);
    // premier plan
    o.push(pl([J.hip, J.kN, J.aN, J.toeN], 4.8, C.body), ln(J.aN, J.heelN, 4.8, C.body));
    o.push(pl([J.sh, J.eN, J.hN], 4.2, C.body));
    if (p.db && p.db.includes('n')) o.push(DB(J.hN, C.acc));
    return { J, svg: o.join('') };
  }

  // ---------- vue de face (élévations latérales, bonds du patineur) ----------
  function front(p) {
    const x = p.x != null ? p.x : 80, o = [], lift = p.lift || 0;
    const legs = p.legs || [6, 0, 6, 0], arms = p.arms || [8, 0, 8, 0];
    const hipY = G - LEN.TH - LEN.SH - 2 - lift, shY = hipY - LEN.T;
    const hips = [[x - 6, hipY], [x + 6, hipY]], shs = [[x - 11, shY], [x + 11, shY]];
    [0, 1].forEach(i => { const sg = i ? 1 : -1, k = dn(hips[i], sg * legs[i * 2], LEN.TH), a = dn(k, sg * (legs[i * 2] + legs[i * 2 + 1]), LEN.SH);
      o.push(pl([hips[i], k, a, [a[0] + sg * 4, a[1]]], 4.8, C.body));
      const e = dn(shs[i], sg * arms[i * 2], LEN.UA), h = dn(e, sg * (arms[i * 2] + arms[i * 2 + 1]), LEN.FA);
      o.push(pl([shs[i], e, h], 4.2, C.body)); if (p.db) o.push(`<g transform="rotate(90 ${f1(h[0])} ${f1(h[1])})">${DB(h, C.acc)}</g>`); });
    o.push(`<path d="M${x - 7} ${hipY} L${x - 11} ${shY} L${x + 11} ${shY} L${x + 7} ${hipY} Z" fill="${C.body}" stroke="${C.body}" stroke-width="3" stroke-linejoin="round"/>`);
    o.push(ln([x, shY], [x, shY - 6], 3, C.body), `<circle cx="${x}" cy="${shY - 6 - LEN.H}" r="${LEN.H}" fill="${C.body}"/>`);
    return { J: {}, svg: o.join('') };
  }

  // ---------- accessoires ----------
  function resolve(list, J) { // accessoires placés sous une articulation -> coordonnées fixes
    return (list || []).map(q => { const [k, ...a] = q;
      if (k === 'benchAt' && J[a[0]]) return ['bench', J[a[0]][0] - a[1] / 2, a[1], G - J[a[0]][1] - 2];
      if (k === 'benchSpan' && J[a[0]] && J[a[1]]) return ['bench', J[a[0]][0] - 8, J[a[1]][0] - J[a[0]][0] + 16, G - Math.max(J[a[0]][1], J[a[1]][1]) - 3];
      return q; });
  }
  function props(list, J) {
    const o = [];
    for (const q of list || []) {
      const [k, ...a] = q;
      if (k === 'bench') { const [x, w, h] = a; o.push(`<rect x="${x}" y="${G - h}" width="${w}" height="5" rx="2" fill="${C.eq}" stroke="${C.eqLine}" stroke-width="1"/>`, ln([x + 5, G - h + 5], [x + 5, G], 3, C.eqLine), ln([x + w - 5, G - h + 5], [x + w - 5, G], 3, C.eqLine)); }
      else if (k === 'step') { const [x, w, h] = a; o.push(`<rect x="${x}" y="${G - h}" width="${w}" height="${h}" rx="2" fill="${C.eq}" stroke="${C.eqLine}" stroke-width="1"/>`); }
      else if (k === 'incline') { const [x1, y1, x2, y2] = a; o.push(ln([x1, y1], [x2, y2], 5, C.eqLine), ln([x2, y2], [x2 + 4, G], 3, C.eqLine)); }
      else if (k === 'wall') o.push(`<rect x="${a[0]}" y="18" width="7" height="${G - 18}" fill="${C.eq}" stroke="${C.eqLine}" stroke-width="1"/>`);
      else if (k === 'pole') o.push(ln([a[0], 40], [a[0], G], 4, C.eqLine), `<circle cx="${a[0]}" cy="${a[1]}" r="2.5" fill="${C.band}"/>`);
      else if (k === 'band') { const p1 = J[a[0]], p2 = typeof a[1] === 'string' ? J[a[1]] : [a[1], a[2]]; if (p1 && p2) o.push(ln(p1, p2, 2, C.band)); }
      else if (k === 'towel') { const p1 = J[a[0]]; if (p1) o.push(`<rect x="${f1(p1[0] - 7)}" y="${G - 2.5}" width="16" height="2.5" rx="1" fill="${C.band}"/>`); }
      else if (k === 'block') { const p1 = J[a[0]]; if (p1) o.push(`<rect x="${f1(p1[0] - 4)}" y="${G - 4}" width="12" height="4" rx="1" fill="${C.eq}" stroke="${C.eqLine}" stroke-width="1"/>`); }
      else if (k === 'arrow') { const [x1, y1, x2, y2] = a, an = Math.atan2(y2 - y1, x2 - x1), hx = x2 - Math.cos(an) * 6, hy = y2 - Math.sin(an) * 6;
        o.push(`<g stroke="${C.acc}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"><line x1="${x1}" y1="${y1}" x2="${f1(hx)}" y2="${f1(hy)}" stroke-dasharray="3 3"/><path d="M${f1(hx + Math.cos(an + 2.3) * -0)} ${f1(hy)} L${f1(x2 + Math.cos(an + 2.6) * 7)} ${f1(y2 + Math.sin(an + 2.6) * 7)} M${f1(x2)} ${f1(y2)} L${f1(x2 + Math.cos(an - 2.6) * 7)} ${f1(y2 + Math.sin(an - 2.6) * 7)}"/></g>`); }
    }
    return o.join('');
  }

  // ---------- les exercices : [départ, arrivée] (une seule position pour les maintiens) ----------
  const stand = P({}), run1 = { t: 8, L: [85, -10, -15, -40], A: [-40, 45, 45, 130] };
  const allFours = { t: 90, L: [0, -90, 0, -90], A: [0, 0, 0, 0], ft: [0, 0] };
  const D = {
    echauf: [P({ ...run1, L: [-15, -40, 85, -10], A: [45, 130, -40, 45] }), P(run1)],
    genoux: [P({ ...run1, L: [-10, -30, 90, -5], A: [50, 140, -45, 40] }), P({ ...run1, L: [90, -5, -10, -30] })],
    askip: [P({ t: 5, L: [0, 0, 88, 5], A: [-45, 40, 50, 140], ft: [60, 150] }), P({ t: 5, L: [88, 5, 0, 0], A: [50, 140, -45, 40], ft: [150, 60] })],
    bulgare: [P({ t: 8, L: [16, 0, -42, -100], ft: [null, -20], db: 'n', props: [['benchAt', 'aF', 36]] }), P({ t: 14, L: [76, 12, -15, -155], A: [6, 6, 2, 2], ft: [null, -70], db: 'n', keepPin: 'aF', keepProps: 1 })],
    sdl1: [P({ L: [0, 0, -8, -8], ft: [null, 45], db: 'n' }), P({ t: 82, L: [12, 0, -84, -84], A: [-8, -8, 0, 0], db: 'n' })],
    stepup: [P({ t: 12, L: [80, -6, -4, 0], A: [0, 0, 0, 0], db: 'nf', x: 64, props: [['benchAt', 'aN', 40]] }), P({ L: [0, 0, -6, -60], A: [0, 0, 0, 0], db: 'nf', keepPin: 'aN', keepProps: 1 })],
    stepdown: [P({ L: [0, 0, 18, 10], A: [30, 40, 20, 30], pin: ['aN', 54, G - 24], props: [['step', 28, 34, 24]] }), P({ t: 24, L: [64, -30, 34, 8], A: [55, 65, 45, 55], pin: ['aN', 54, G - 24], props: [['step', 28, 34, 24]] })],
    mollet_t: [P({ L: [0, 0, 6, -70], A: [70, 90, 0, 0], ft: [118, null], pin: ['toeN', 80, G - 24], props: [['step', 60, 26, 24], ['wall', 104]] }), P({ L: [0, 0, 6, -70], A: [65, 90, 0, 0], ft: [38, null], pin: ['toeN', 80, G - 24], props: [['step', 60, 26, 24], ['wall', 104]] })],
    mollet_d: [P({ A: [0, 0, 0, 0], ft: [118, 118], db: 'nf', pin: ['toeN', 80, G - 24], props: [['step', 60, 26, 24]] }), P({ A: [0, 0, 0, 0], ft: [38, 38], db: 'nf', pin: ['toeN', 80, G - 24], props: [['step', 60, 26, 24]] })],
    mollet_f: [P({ L: [90, 0, 90, 0], A: [40, 100, 40, 100], db: 'n', ft: [92, 92], pin: ['hip', 58, G - 23], props: [['bench', 30, 40, 20], ['block', 'toeN']] }), P({ L: [86, -6, 86, -6], A: [36, 96, 36, 96], db: 'n', ft: [45, 45], pin: ['hip', 58, G - 23], props: [['bench', 30, 40, 20], ['block', 'toeN']] })],
    tibial: [P({ t: -14, L: [16, 16, 16, 16], A: [-12, -12, -12, -12], ft: [104, 104], props: [['wall', 62]] }), P({ t: -14, L: [16, 16, 16, 16], A: [-12, -12, -12, -12], ft: [138, 138], props: [['wall', 62]] })],
    squat: [P({ A: [12, 160, 8, 156], db: 'n' }), P({ t: 34, L: [84, -30, 84, -30], A: [40, 175, 36, 170], db: 'n' })],
    sdlr: [P({ A: [0, 0, -2, -2], db: 'nf' }), P({ t: 76, L: [16, -4, 16, -4], A: [-4, -4, 0, 0], db: 'nf' })],
    thrust: [P({ t: -66, L: [124, -6, 124, -6], A: [80, 150, 80, 150], db: 'n', pin: ['sh', 40, G - 18], props: [['bench', 12, 36, 15]] }), P({ t: -92, L: [90, 0, 90, 0], A: [84, 162, 84, 162], db: 'n', pin: ['sh', 40, G - 18], props: [['bench', 12, 36, 15]] })],
    fentes: [P({ A: [0, 0, 0, 0], db: 'nf' }), P({ t: 4, L: [84, 2, -24, -100], A: [0, 0, 0, 0], ft: [null, 28], db: 'nf' })],
    fsaut: [P({ t: 4, L: [84, 2, -24, -100], A: [-30, 40, 30, 90], ft: [null, 28] }), P({ t: 4, L: [-20, -70, 70, -6], A: [40, 100, -30, 30], ft: [50, 100], lift: 14 })],
    curl_isch: [P({ t: -104, L: [76, 76, 76, 76], A: [-90, -90, -90, -90], ft: [170, 170], pin: ['sh', 30, G - 3], props: [['towel', 'heelN']] }), P({ t: -114, L: [140, 18, 140, 18], A: [-80, -80, -80, -80], pin: ['sh', 30, G - 3], props: [['towel', 'heelN']] })],
    dc: [P({ t: -90, L: [78, -4, 78, -4], A: [180, 180, 180, 180], db: 'n', pin: ['hip', 82, G - 23], props: [['bench', 24, 76, 20]] }), P({ t: -90, L: [78, -4, 78, -4], A: [42, 172, 42, 172], db: 'n', pin: ['hip', 82, G - 23], props: [['bench', 24, 76, 20]] })],
    triceps: [P({ t: -90, L: [78, -4, 78, -4], A: [180, 180, 180, 180], db: 'n', pin: ['hip', 82, G - 23], props: [['bench', 24, 76, 20]] }), P({ t: -90, L: [78, -4, 78, -4], A: [196, 300, 196, 300], db: 'n', pin: ['hip', 82, G - 23], props: [['bench', 24, 76, 20]] })],
    rowing: [P({ t: 78, L: [6, 0, 0, -90], A: [0, 0, 0, 0], ft: [null, -90], db: 'n', x: 60, props: [['benchSpan', 'kF', 'hF']] }), P({ t: 78, L: [6, 0, 0, -90], A: [-112, -8, 0, 0], ft: [null, -90], db: 'n', x: 60, keepProps: 1 })],
    dm: [P({ L: [90, 0, 90, 0], A: [88, 180, 84, 178], db: 'n', pin: ['hip', 70, G - 19], props: [['bench', 44, 50, 16]] }), P({ L: [90, 0, 90, 0], A: [172, 180, 168, 178], db: 'n', pin: ['hip', 70, G - 19], props: [['bench', 44, 50, 16]] })],
    curl: [P({ t: -30, L: [90, 0, 90, 0], A: [-4, -4, -8, -8], db: 'n', pin: ['hip', 70, G - 19], props: [['incline', 52, G - 18, 36, G - 62], ['bench', 44, 50, 16]] }), P({ t: -30, L: [90, 0, 90, 0], A: [-4, 150, -8, 146], db: 'n', pin: ['hip', 70, G - 19], props: [['incline', 52, G - 18, 36, G - 62], ['bench', 44, 50, 16]] })],
    tirage: [P({ t: 4, L: [12, -6, 12, -6], A: [88, 88, 84, 84], props: [['pole', 146, G - 52], ['band', 'hN', 146, G - 52]] }), P({ t: 0, L: [12, -6, 12, -6], A: [-46, 90, -50, 86], props: [['pole', 146, G - 52], ['band', 'hN', 146, G - 52]] })],
    pallof: [P({ t: 0, L: [10, -6, 10, -6], A: [20, 165, 16, 160], props: [['pole', 18, G - 50], ['band', 'hN', 18, G - 50]] }), P({ t: 0, L: [10, -6, 10, -6], A: [88, 90, 86, 88], props: [['pole', 18, G - 50], ['band', 'hN', 18, G - 50]] })],
    pompes: [P({ t: 76, L: [-104, -104, -104, -104], A: [0, 0, 0, 0], ft: [-30, -30] }), P({ t: 88, L: [-92, -92, -92, -92], A: [-118, 4, -118, 4], ft: [-20, -20] })],
    planche: [P({ t: 88, L: [-92, -92, -92, -92], A: [0, 90, 0, 90], ft: [-20, -20] })],
    lateral: [P({ t: -80, L: [80, 80, 80, 80], A: [0, -90, 160, 160], pin: ['eN', 34, G] })],
    copen: [P({ t: -78, L: [114, 114, 114, 114], A: [0, -90, 160, 160], ft: [190, 190], pin: ['eN', 30, G], props: [['benchAt', 'aN', 36]] }), P({ t: -96, L: [96, 96, 96, 96], A: [0, -90, 160, 160], ft: [176, 176], pin: ['eN', 30, G], keepProps: 1 })],
    birddog: [P(allFours), P({ ...allFours, L: [0, -90, -90, -90], A: [90, 90, 0, 0], ft: [0, -180] })],
    chatvache: [P({ ...allFours, cv: 7, hd: 60 }), P({ ...allFours, cv: -6, hd: -30 })],
    deadbug: [P({ t: -90, L: [180, 90, 180, 90], A: [180, 180, 180, 180], pin: ['sh', 46, G - 4] }), P({ t: -90, L: [180, 90, 96, 96], A: [-96, -96, 180, 180], pin: ['sh', 46, G - 4] })],
    pont1: [P({ t: -90, L: [132, 22, 132, 132], A: [-90, -90, -90, -90], pin: ['sh', 34, G - 4] }), P({ t: -112, L: [100, 2, 100, 100], A: [-90, -90, -90, -90], pin: ['sh', 34, G - 4] })],
    ischio_el: [P({ t: -90, L: [132, 132, 90, 90], A: [140, 150, 140, 150], pin: ['sh', 40, G - 4], props: [['band', 'hN', 'toeN']] }), P({ t: -90, L: [176, 176, 90, 90], A: [160, 170, 160, 170], pin: ['sh', 40, G - 4], props: [['band', 'hN', 'toeN']] })],
    respi: [P({ t: -90, L: [140, 90, 140, 90], A: [60, 150, 60, 150], pin: ['sh', 30, G - 4], props: [['bench', 76, 54, 17]] })],
    farmer: [P({ t: 0, L: [20, 0, -18, -20], A: [0, 0, 18, 30], db: 'n' }), P({ t: 0, L: [-18, -20, 20, 0], A: [0, 0, -14, 10], db: 'n' })],
    equilibre: [P({ L: [6, -4, -12, -80], A: [30, 30, 28, 28] })],
    talons: [P({ L: [8, 0, -8, 0], A: [-15, 30, 15, 50], ft: [138, 138] }), P({ L: [8, 0, -8, 0], A: [15, 50, -15, 30], ft: [40, 40] })],
    pogo: [P({ L: [0, 0, 0, 0], A: [-10, 40, -10, 40], ft: [40, 40], lift: 7 }), P({ L: [4, -4, 4, -4], A: [-10, 40, -10, 40] })],
    sqjump: [P({ t: 30, L: [58, -28, 58, -28], A: [-40, -30, -44, -34] }), P({ L: [0, 0, 0, 0], A: [165, 170, 160, 165], ft: [22, 22], lift: 8 })],
    saut_marche: [P({ t: 30, L: [58, -28, 58, -28], A: [-40, -30, -44, -34], x: 56, props: [['step', 90, 44, 18]] }), P({ t: 32, L: [72, -30, 72, -30], A: [60, 70, 56, 66], ft: [90, 90], pin: ['aN', 108, G - 20], props: [['step', 90, 44, 18]] })],
    psoas: [P({ L: [90, 0, -10, -90], A: [0, 0, 0, 0], ft: [null, -90] }), P({ t: -6, L: [74, 14, -30, -92], A: [0, 0, 178, 178], ft: [null, -92] })],
    cheville_mur: [P({ t: 10, L: [40, 10, -22, -10], A: [80, 85, 80, 85], props: [['wall', 112]] }), P({ t: 14, L: [56, 34, -18, -8], A: [74, 86, 74, 86], props: [['wall', 112]] })],
    pigeon: [P({ t: 2, L: [88, -88, -92, -92], A: [-6, -6, 10, 10], ft: [null, -180] }), P({ t: 80, L: [88, -88, -92, -92], A: [90, 90, 92, 92], ft: [null, -180] })],
    hanche9090: [P({ t: 6, L: [90, -90, -90, 90], A: [20, 20, -30, -30], ft: [0, 180] })],
    eversion: [P({ t: 30, L: [90, 90, 92, 92], A: [72, 80, 68, 78], ft: [175, 175], props: [['band', 'hN', 'toeN']] })],
  };
  const FRONT = {
    laterales: [{ arms: [10, 0, 10, 0], db: 1 }, { arms: [86, 8, 86, 8], db: 1 }],
    skater: [{ x: 64, legs: [-8, 0, 30, 30], arms: [40, 20, -10, 0] }, { x: 98, legs: [30, 30, -8, 0], arms: [-10, 0, 40, 20] }],
  };

  function foot(arch) {
    const y = G - 8;
    return `<path d="M30 ${y} Q30 ${y - 22} 48 ${y - 24} L60 ${y - 26} Q${86} ${y - (arch ? 18 : 12)} 118 ${y - 6} Q130 ${y - 3} 128 ${y} L118 ${y} Q${82} ${y - (arch ? 12 : 0)} 46 ${y} Z" fill="#e7c9a9" stroke="${C.body}" stroke-width="2"/>` +
      `<line x1="20" y1="${y + 1}" x2="140" y2="${y + 1}" stroke="${C.ground}" stroke-width="2"/>` + (arch ? `<path d="M64 ${y - 14} Q82 ${y - 22} 100 ${y - 14}" fill="none" stroke="${C.acc}" stroke-width="2.5" stroke-dasharray="3 3"/>` : '');
  }

  function panel(spec, isFront, prev) {
    if (prev && spec.keepPin) spec = Object.assign({}, spec, { pinAt: [spec.keepPin, prev.J[spec.keepPin]] });
    const f = isFront ? front(spec) : figure(spec), pr = prev && spec.keepProps ? prev.props : resolve(spec.props, f.J);
    return { J: f.J, props: pr, svg: `<line x1="4" y1="${G}" x2="156" y2="${G}" stroke="${C.ground}" stroke-width="2"/>` + props(pr, f.J) + f.svg };
  }

  function svg(id) {
    let a, b, fr = false, parts;
    if (id === 'piedcourt') parts = [foot(false), foot(true)];
    else {
      if (FRONT[id]) { [a, b] = FRONT[id]; fr = true; } else if (D[id]) [a, b] = D[id]; else return '';
      const pa = panel(a, fr); parts = [pa.svg, b ? panel(b, fr, pa).svg : null];
    }
    const lab = (x, t) => `<text x="${x}" y="125" font-size="10" fill="#5d6d75" text-anchor="middle">${t}</text>`;
    const body = parts[1] ? `<g>${parts[0]}</g><path d="M163 70 h12 m-4 -4 l4 4 l-4 4" fill="none" stroke="#8a9aa2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(180 0)">${parts[1]}</g>` + lab(80, T('Départ')) + lab(260, T('Arrivée'))
      : `<g transform="translate(90 0)">${parts[0]}</g>` + lab(170, T('Position à tenir'));
    return `<svg class="exIll" viewBox="0 0 340 130" role="img" aria-label="${T('Illustration de l\'exercice')}">${body}</svg>`;
  }
  function check() { // pour les tests : hauteur des pieds et des mains par rapport au sol
    const out = {};
    for (const [id, ps] of Object.entries(D)) { let prev = null; out[id] = ps.filter(Boolean).map(sp => { const pn = panel(sp, false, prev); prev = pn; const J = pn.J;
      return ['toeN', 'toeF', 'heelN', 'heelF', 'hN', 'hF', 'kN', 'kF', 'hip', 'sh'].map(k => k + ':' + Math.round(G - J[k][1])).join(' ') + ' | headTop:' + Math.round(G - J.head[1] + LEN.H); }); }
    return out;
  }
  return { svg, check, ids: () => [...Object.keys(D), ...Object.keys(FRONT), 'piedcourt'] };
})();
