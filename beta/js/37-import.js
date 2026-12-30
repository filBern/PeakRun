/* PeakRun · Importer ses sorties (.fit, .gpx, .tcx, aussi dans un .zip ou un .gz)
   Les fichiers exportés d'une montre ou d'une app (Garmin Connect, Strava, Coros, Suunto, Polar…) sont lus
   DANS L'APPAREIL : rien n'est envoyé, aucun compte n'est relié. On en tire un résumé (volume, plus longue sortie,
   meilleur 5 km, jours habituels) qui remplit le questionnaire du profil. Seul ce résumé est gardé, dans l'appareil. */
const Import = (() => {
  const FIT_EPOCH = 631065600; // 1989-12-31 UTC
  const R = 6371000, rad = x => x * Math.PI / 180;
  const hav = (a, b) => { const dl = rad(b.lat - a.lat), dn = rad(b.lon - a.lon), s = Math.sin(dl / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); };
  const RUN = /run|course|jog|trail|treadmill|tapis/i;

  function finish(o) {
    const P = o.pts.filter(p => p.t > 0).sort((a, b) => a.t - b.t);
    if (!o.start && P.length) o.start = P[0].t;
    if (!o.dur && P.length > 1) o.dur = P[P.length - 1].t - P[0].t;
    if (!o.dist && P.length && P[P.length - 1].d != null) o.dist = P[P.length - 1].d;
    if (!o.gain) { let g = 0, last = null; for (const p of P) if (p.e != null) { if (last != null && p.e > last) g += p.e - last; last = p.e; } o.gain = Math.round(g); }
    const hr = P.map(p => p.hr).filter(x => x > 40 && x < 230);
    if (!o.hrAvg && hr.length) o.hrAvg = Math.round(hr.reduce((s, x) => s + x, 0) / hr.length);
    if (!o.hrMax && hr.length) o.hrMax = Math.max(...hr);
    // meilleur 5 km dans la sortie (fenêtre glissante sur la distance)
    let best = null; if ((o.dist || 0) >= 5000) { let j = 0; for (let i = 0; i < P.length; i++) { if (P[i].d == null) continue; while (j < P.length && (P[j].d == null || P[j].d - P[i].d < 5000)) j++; if (j >= P.length) break; const t = P[j].t - P[i].t; if (t > 0 && (best == null || t < best)) best = t; } }
    o.best5 = best;
    delete o.pts; return o;
  }

  function parseGPX(txt) {
    const doc = new DOMParser().parseFromString(txt, 'application/xml'), o = { sport: (doc.querySelector('trk > type') || {}).textContent || '', pts: [] };
    let prev = null, d = 0;
    for (const p of doc.getElementsByTagNameNS('*', 'trkpt')) {
      const q = { lat: +p.getAttribute('lat'), lon: +p.getAttribute('lon') };
      if (prev) d += hav(prev, q); prev = q;
      const tm = p.getElementsByTagNameNS('*', 'time')[0], el = p.getElementsByTagNameNS('*', 'ele')[0], hr = p.getElementsByTagNameNS('*', 'hr')[0];
      o.pts.push({ t: tm ? Date.parse(tm.textContent) / 1000 : 0, d, e: el ? +el.textContent : null, hr: hr ? +hr.textContent : 0 });
    }
    return finish(o);
  }

  function parseTCX(txt) {
    const doc = new DOMParser().parseFromString(txt, 'application/xml'), act = doc.getElementsByTagNameNS('*', 'Activity')[0];
    const o = { sport: act ? act.getAttribute('Sport') || '' : '', pts: [] };
    const num = (el, tag) => { const x = el.getElementsByTagNameNS('*', tag)[0]; return x ? +x.textContent : null; };
    for (const p of doc.getElementsByTagNameNS('*', 'Trackpoint')) {
      const tm = p.getElementsByTagNameNS('*', 'Time')[0], hrv = p.getElementsByTagNameNS('*', 'HeartRateBpm')[0];
      o.pts.push({ t: tm ? Date.parse(tm.textContent) / 1000 : 0, d: num(p, 'DistanceMeters'), e: num(p, 'AltitudeMeters'), hr: hrv ? num(hrv, 'Value') : 0 });
    }
    return finish(o);
  }

  // décodeur FIT minimal : messages « record » (20) et « session » (18)
  function parseFIT(buf) {
    const v = new DataView(buf), hs = v.getUint8(0), size = v.getUint32(4, true), end = Math.min(buf.byteLength, hs + size);
    if (String.fromCharCode(v.getUint8(8), v.getUint8(9), v.getUint8(10), v.getUint8(11)) !== '.FIT') throw new Error('fit');
    const defs = {}, o = { sport: '', pts: [] }; let p = hs, lastTs = 0;
    const rd = (off, sz, bt, le) => {
      const base = bt & 0x1f;
      if (sz === 1) { const x = v.getUint8(off); return (base === 1 ? (x << 24 >> 24) : x) === (base === 1 ? 0x7f : 0xff) ? null : (base === 1 ? x << 24 >> 24 : x); }
      if (sz === 2) { const x = base === 3 ? v.getInt16(off, le) : v.getUint16(off, le); return x === (base === 3 ? 0x7fff : 0xffff) ? null : x; }
      if (sz === 4) { const x = base === 5 ? v.getInt32(off, le) : v.getUint32(off, le); return x === (base === 5 ? 0x7fffffff : 0xffffffff) ? null : x; }
      return null;
    };
    while (p < end) {
      const h = v.getUint8(p++);
      if (h & 0x80) { // en-tête de temps compressé
        const lt = (h >> 5) & 3, off = h & 0x1f, d = defs[lt]; if (!d) break;
        lastTs = (lastTs & ~0x1f) + off + ((off < (lastTs & 0x1f)) ? 0x20 : 0);
        handle(d, p, lastTs); p += d.len; continue;
      }
      const lt = h & 0x0f;
      if (h & 0x40) { // définition
        const le = v.getUint8(p + 1) === 0, gm = v.getUint16(p + 2, le), nf = v.getUint8(p + 4); p += 5;
        const f = []; let len = 0; for (let k = 0; k < nf; k++) { f.push({ n: v.getUint8(p), s: v.getUint8(p + 1), t: v.getUint8(p + 2), o: len }); len += v.getUint8(p + 1); p += 3; }
        if (h & 0x20) { const nd = v.getUint8(p++); for (let k = 0; k < nd; k++) { len += v.getUint8(p + 1); p += 3; } }
        defs[lt] = { gm, le, f, len }; continue;
      }
      const d = defs[lt]; if (!d) break; handle(d, p, null); p += d.len;
    }
    function handle(d, at, cts) {
      if (d.gm !== 20 && d.gm !== 18) { const ts = d.f.find(x => x.n === 253); if (ts) { const x = rd(at + ts.o, ts.s, ts.t, d.le); if (x != null) lastTs = x; } return; }
      const val = {}; for (const f of d.f) val[f.n] = rd(at + f.o, f.s, f.t, d.le);
      if (val[253] != null) lastTs = val[253];
      const ts = val[253] != null ? val[253] : cts;
      if (d.gm === 20) {
        const alt = val[78] != null ? val[78] / 5 - 500 : val[2] != null ? val[2] / 5 - 500 : null;
        o.pts.push({ t: ts != null ? ts + FIT_EPOCH : 0, d: val[5] != null ? val[5] / 100 : null, e: alt, hr: val[3] || 0 });
      } else {
        if (val[2] != null) o.start = val[2] + FIT_EPOCH;
        if (val[8] != null) o.dur = val[8] / 1000; else if (val[7] != null) o.dur = val[7] / 1000;
        if (val[9] != null) o.dist = val[9] / 100;
        if (val[22] != null) o.gain = val[22];
        if (val[16]) o.hrAvg = val[16]; if (val[17]) o.hrMax = val[17];
        if (val[5] != null) o.sport = ({ 1: 'running', 2: 'cycling', 11: 'walking', 17: 'hiking' })[val[5]] || 'other';
      }
    }
    return finish(o);
  }

  // fichiers compressés : .gz (archives Strava) et .zip (export « fichier d'origine » de Garmin Connect)
  const inflate = async (u8, fmt) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream(fmt))).arrayBuffer());
  async function unzip(buf, want = /\.(fit|gpx|tcx)$/i) {
    const v = new DataView(buf), out = []; let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return out;
    let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
    for (let k = 0; k < n; k++) {
      const meth = v.getUint16(p + 10, true), csz = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nl)); p += 46 + nl + xl + cl;
      if (!want.test(name)) continue;
      const ds = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = new Uint8Array(buf, ds, csz);
      out.push({ name, data: meth === 8 ? await inflate(raw, 'deflate-raw') : meth === 0 ? raw.slice() : null });
    }
    return out.filter(x => x.data);
  }
  async function parseOne(name, u8) {
    if (/\.gz$/i.test(name)) return parseOne(name.replace(/\.gz$/i, ''), await inflate(u8, 'gzip'));
    if (/\.fit$/i.test(name)) return parseFIT(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength));
    const txt = new TextDecoder().decode(u8);
    if (/\.gpx$/i.test(name)) return parseGPX(txt);
    if (/\.tcx$/i.test(name)) return parseTCX(txt);
    return null;
  }
  async function readFiles(files) {
    const acts = [], bad = [];
    for (const f of files) {
      try {
        const u8 = new Uint8Array(await f.arrayBuffer());
        const list = /\.zip$/i.test(f.name) ? await unzip(u8.buffer) : [{ name: f.name, data: u8 }];
        for (const x of list) { const a = await parseOne(x.name, x.data); if (a && a.dur > 60 && a.start) acts.push(a); else bad.push(x.name); }
      } catch (e) { bad.push(f.name); }
    }
    return { acts, bad };
  }

  // résumé : 8 dernières semaines de course (ou toutes les sorties si elles sont plus vieilles)
  const isRun = a => !a.sport || RUN.test(a.sport);
  function summarize(acts) {
    const runs = acts.filter(isRun).sort((a, b) => a.start - b.start);
    if (!runs.length) return null;
    const lastT = runs[runs.length - 1].start, recent = runs.filter(a => a.start >= lastT - 56 * 86400);
    const span = Math.max(1, Math.min(8, (lastT - recent[0].start) / (7 * 86400) + 1));
    const km = recent.reduce((s, a) => s + (a.dist || 0), 0) / 1000;
    const longest = runs.reduce((m, a) => Math.max(m, a.dur || 0), 0);
    let t5 = null; for (const a of runs) if (a.best5) t5 = t5 == null ? a.best5 : Math.min(t5, a.best5);
    if (t5 == null) for (const a of runs) if (a.dist >= 3000 && a.dur) { const est = a.dur * Math.pow(5000 / a.dist, 1.06); t5 = t5 == null ? est : Math.min(t5, est); }
    const hrMax = runs.reduce((m, a) => Math.max(m, a.hrMax || 0), 0) || null;
    const dayCount = [0, 0, 0, 0, 0, 0, 0]; for (const a of recent) dayCount[(new Date(a.start * 1000).getDay() + 6) % 7]++;
    const perWeek = recent.length / span;
    return { n: runs.length, nOther: acts.length - runs.length, from: runs[0].start, to: lastT, kmWeek: Math.round(km / span * 10) / 10, perWeek: Math.round(perWeek * 10) / 10,
      longestMin: Math.round(longest / 60), longestKm: Math.round(runs.reduce((m, a) => Math.max(m, a.dist || 0), 0) / 100) / 10,
      t5: t5 && t5 >= 12 * 60 && t5 <= 75 * 60 ? Math.round(t5) : null, hrMax, dayCount };
  }
  function level(s) { if (!s) return 0; if (s.kmWeek < 8 || s.perWeek < 1.5) return 1; if (s.kmWeek < 30) return 2; return 3; }
  function days(s) { const n = Math.max(2, Math.min(5, Math.round(s.perWeek))); return s.dayCount.map((c, k) => [c, k]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, n).map(x => x[1]).sort((a, b) => a - b); }
  return { readFiles, summarize, level, days, isRun, unzip };
})();

/* ---------- Dans le questionnaire du profil ---------- */
(function () {
  const HELP = `<details class="more impHelp"><summary>Comment exporter mes fichiers ?</summary><ul>
    <li><b>Garmin Connect</b> (site web) : ouvre une activité, menu ⚙, puis « Exporter le fichier d'origine » (un .zip, accepté tel quel) ou « Exporter au format GPX ».</li>
    <li><b>Strava</b> (site web) : ouvre une activité, menu ⋯, puis « Exporter le fichier d'origine » ou « Exporter au format GPX ». L'archive complète du compte (Paramètres › Mon compte) marche aussi : choisis les fichiers du dossier activities.</li>
    <li><b>Coros, Suunto, Polar, Wahoo</b> : chaque activité s'exporte en .fit ou .gpx depuis l'app ou le site.</li>
    <li>De 5 à 20 sorties récentes suffisent.</li></ul></details>`;
  const box = () => `<div class="impBox" id="impBox"><b>Importer mes sorties (facultatif)</b>
    <p>Choisis des fichiers exportés de ta montre ou de ton app de course (.fit, .gpx, .tcx, ou un .zip). PeakRun les lit directement dans ton appareil pour remplir ton niveau, ton temps sur 5 km et tes jours d'entraînement. Rien n'est envoyé ni gardé en ligne, et aucun compte n'est relié.</p>
    <label class="btn impBtn" for="impFile">📂 Choisir des fichiers</label><input type="file" id="impFile" multiple accept=".fit,.gpx,.tcx,.zip,.gz" class="impInput">
    ${HELP}<div id="impRes" aria-live="polite"></div></div>`;
  const opts = [30, 45, 60, 75, 90, 120, 150];

  function render(s, bad) {
    const r = $('impRes'); if (!r) return;
    if (!s) { r.innerHTML = `<p class="impWarn">Aucune sortie de course trouvée dans ces fichiers.${bad.length ? ' Fichiers ignorés (illisibles ou sans course) : ' + bad.length + '.' : ''}</p>`; return; }
    const d = t => new Date(t * 1000).toLocaleDateString(typeof LANG !== 'undefined' && LANG === 'en' ? 'en-CA' : 'fr-CA', { day: 'numeric', month: 'short', year: 'numeric' });
    r.innerHTML = `<div class="impSum"><b>${s.n} sorties lues</b> (${d(s.from)} au ${d(s.to)})<ul>
      <li>Environ ${s.kmWeek} km par semaine, ${s.perWeek} sorties par semaine</li>
      <li>Plus longue sortie : ${s.longestKm} km, ${s.longestMin} min</li>
      ${s.t5 ? `<li>Meilleur 5 km : ${fmtTime(s.t5)}</li>` : ''}
      ${s.hrMax ? `<li>Pouls le plus haut : ${s.hrMax} bpm</li>` : ''}</ul>
      <p>Niveau, temps sur 5 km, jours et durée maximale sont remplis ci-dessous : vérifie-les avant d'enregistrer.</p>
      ${bad.length ? `<p class="impWarn">Fichiers ignorés (illisibles ou sans course) : ${bad.length}.</p>` : ''}</div>`;
    if ($('qLevel')) $('qLevel').value = String(Import.level(s));
    if (s.t5 && $('qT5')) $('qT5').value = fmtTime(s.t5);
    if ($('qMax')) $('qMax').value = String(opts.find(m => m >= s.longestMin) || 150);
    const dd = Import.days(s); document.querySelectorAll('[data-day]').forEach(x => { x.checked = dd.includes(+x.dataset.day); });
    window.__impSummary = s;
  }

  extend('openQuest', 'ajoute l\'import de fichiers d\'activités au questionnaire du profil', (next, id) => {
    window.__impSummary = null;
    next(id);
    if (typeof LANG !== 'undefined' && LANG === 'en') document.querySelectorAll('.days7 label').forEach((l, k) => { const t = l.firstChild; if (t && t.nodeType === 3) t.textContent = ['M', 'T', 'W', 'T', 'F', 'S', 'S'][k]; });
    const lvl = $('qLevel'); if (!lvl || $('impBox')) return;
    const h = [...$('questBox').querySelectorAll('h4')].find(x => /départ/.test(x.textContent)) || lvl.previousElementSibling;
    h.insertAdjacentHTML('afterend', box());
    $('impFile').onchange = async e => {
      const files = [...e.target.files]; if (!files.length) return;
      $('impRes').innerHTML = '<p>Lecture en cours…</p>';
      const { acts, bad } = await Import.readFiles(files);
      render(Import.summarize(acts), bad.concat(acts.filter(a => !Import.isRun(a)).map(a => a.sport)));
      try { stat('import-fichiers'); } catch (x) {}
    };
    const save = $('qSave'), prev = save.onclick;
    save.onclick = () => { const s = window.__impSummary; prev(); if (s) { try { const p = profiles.find(x => x.name === $('qName').value.trim()); if (p) makeStore(pfxOf(p.id)).set('imported', s); } catch (x) {} } };
  });
})();
