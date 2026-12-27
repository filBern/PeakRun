/* PeakRun · Arrivée : un vrai moment de gloire
   1) À l'arrivée : ralenti et confettis quelques secondes avant le bilan. « Arrêter le tapis » reste à un toucher.
   2) Le bilan se dévoile pas à pas : la place, le temps qui défile, puis les lignes une à une. Toucher pour tout voir.
   3) Sur la carte de la saison, le chemin se trace jusqu'à la case franchie et les prochaines cases s'allument.
   Le pilotage du tapis ne change pas. */
const FIN = { near: false, skip: false };
const finCalm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const finTone = n => { try { if (typeof rmTone === 'function') rmTone(n); } catch (e) {} };

function finConfetti(host, gold) {
  if (finCalm()) return;
  const cv = document.createElement('canvas'); cv.className = 'finConf'; host.appendChild(cv);
  const W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); if (!g) return; g.scale(dpr, dpr);
  const cols = gold ? ['#ffd84a', '#f5b301', '#fff3b0', '#ff8a3d', '#ffffff'] : ['#ff8a3d', '#3ddc84', '#4aa8ff', '#ffd84a', '#ff5d8f', '#ffffff'];
  const N = W < 700 ? 110 : 180, sx = Math.max(0.6, W / 1100), sy = Math.max(0.6, H / 800), P = [];
  for (let i = 0; i < N; i++) {
    const left = i % 2 === 0;
    P.push({ x: left ? -8 : W + 8, y: H * (0.6 + Math.random() * 0.3), vx: (left ? 1 : -1) * (3 + Math.random() * 8) * sx, vy: -(8 + Math.random() * 9) * sy,
      r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, c: cols[i % cols.length], d: Math.random() * 500 });
  }
  const t0 = performance.now(); let last = t0;
  const step = now => {
    if (!cv.isConnected) return;
    const dt = Math.min(2.5, (now - last) / 16.7), el = now - t0; last = now;
    g.clearRect(0, 0, W, H); let alive = 0; const fade = Math.max(0, Math.min(1, (4400 - el) / 900));
    for (const p of P) {
      if (el < p.d) { alive++; continue; }
      p.vy = Math.min(4.2, p.vy + 0.3 * dt); p.vx *= Math.pow(0.985, dt); p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.y > H + 20) continue; alive++;
      const k = Math.abs(Math.cos(p.r * 1.7)) * p.h + 0.6;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = fade; g.fillStyle = p.c; g.fillRect(-p.w / 2, -k / 2, p.w, k); g.restore();
    }
    if (alive && el < 4600) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}

// 1) le moment d'arrivée, avant le bilan
function finMoment(myTime) {
  const A = $('arena'), R = $('aResults'); if (!A || !R || !R.querySelector('.rbox')) return;
  R.classList.add('hide'); FIN.skip = false;
  const rank = race.o && race.o.kind !== 'pacer' ? race.finalRank : null;
  let el = $('aFin'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'aFin';
  el.innerHTML = '<div class="finBar"><button id="aFinStop">Arrêter le tapis</button><button class="primary" id="aFinGo">Voir les résultats</button></div>';
  A.appendChild(el); finConfetti(el, rank && rank <= 3);
  let done = false;
  const go = () => { if (done) return; done = true; clearTimeout(tm); el.remove(); finReveal(myTime, rank); };
  const tm = setTimeout(go, finCalm() ? 1500 : 4300);
  el.addEventListener('click', e => { if (e.target.closest('#aFinStop')) return; go(); });
  $('aFinStop').onclick = () => { queue.push(() => stopBelt(false)); toast('Arrêt du tapis.'); };
}

// 2) le bilan dévoilé pas à pas
function finCount(el, a, b, ms, fmt, delay) {
  const run = () => { const t0 = performance.now(); const tick = now => { const k = ms && !FIN.skip ? Math.min(1, (now - t0) / ms) : 1; el.textContent = fmt(a + (b - a) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
  if (delay && !FIN.skip) setTimeout(run, delay); else run();
}
function finReveal(myTime, rank) {
  const R = $('aResults'), box = R && R.querySelector('.rbox'); if (!R) return;
  if (!box) { R.classList.remove('hide'); return; }
  const calm = finCalm(), h3 = box.querySelector('h3'), head = document.createElement('div'); head.className = 'finHead';
  head.innerHTML = (rank ? `<div class="finMed m${rank <= 3 ? rank : 0}" aria-hidden="true"><b>${rank}</b></div>` : '') + `<div class="finTime" aria-hidden="true">${fmtTime(calm ? myTime : 0)}</div>`;
  if (h3) h3.before(head); else box.prepend(head);
  box.classList.add('rv'); if (calm) box.classList.add('rvCalm');
  let i = 0;
  for (const k of [...box.children]) { // les boutons d'arrêt restent visibles tout de suite
    if (k === head || k.classList.contains('rAct')) continue;
    k.style.animationDelay = (calm ? 0 : 0.85 + Math.min(i++, 14) * 0.11) + 's'; k.classList.add('rvIn');
  }
  R.classList.remove('hide');
  const skip = () => { if (FIN.skip) return; FIN.skip = true; box.classList.add('rvSkip'); };
  box.addEventListener('pointerdown', skip, { once: true });
  if (calm) return;
  finTone(rank === 1 ? [[784, 0.12], [1047, 0.3]] : rank && rank <= 3 ? [[659, 0.12], [880, 0.26]] : [[587, 0.12], [740, 0.22]]);
  finCount(head.querySelector('.finTime'), 0, myTime, 950, fmtTime, 250);
  // ton niveau : l'ancien chiffre monte vers le nouveau
  for (const b of box.querySelectorAll('p > b')) {
    const prev = b.previousSibling, m = prev && prev.nodeType === 3 && /(\d+(?:[.,]\d+)?)\s*→\s*$/.exec(prev.nodeValue);
    if (!m) continue;
    const from = +m[1].replace(',', '.'), to = +b.textContent.replace(',', '.'); if (!isFinite(from) || !isFinite(to)) continue;
    const p = b.parentElement, d = (parseFloat(p.style.animationDelay) || 1) * 1000 + 250, comma = /,/.test(b.textContent);
    b.classList.add(to > from ? 'finUpd' : to < from ? 'finDn' : 'finEq');
    finCount(b, from, to, 900, v => { const s = fmt1(v); return comma ? s.replace('.', ',') : s; }, d);
    if (to > from) setTimeout(() => { if (!FIN.skip) finTone([[660, 0.1], [880, 0.18]]); }, d + 900);
    break;
  }
}

extend('startRace', 'arrivée : remise à zéro', function (next, ...a) { FIN.near = false; const f = $('aFin'); if (f) f.remove(); return next(...a); });
extend('finishRace', 'arrivée : ralenti, confettis et bilan dévoilé pas à pas', function (next, ...a) {
  const over = race.d - race.course.D, myTime = race.t - (race.v > 0 ? over / (race.v / 3.6) : 0);
  const r = next(...a);
  safe(() => finMoment(myTime));
  return r;
});
// la ligne d'arrivée annoncée dans les 200 derniers mètres
extend('raceTick', "arrivée : ligne d'arrivée en vue", function (next, ...a) {
  const r = next(...a);
  safe(() => {
    if (FIN.near || !race.active || !race.course || race.state !== 'run' || race.course.D < 1000) return;
    if (race.course.D - race.d <= 200) { FIN.near = true; if (typeof rmShow === 'function') rmShow("🏁 Ligne d'arrivée en vue", '200 m', 'km', true); }
  });
  return r;
});

// 3) carte de la saison : le chemin vers la case franchie
extend('crMapClear', 'carte : animation de la case franchie', function (next, C, id, ...a) {
  const from = safe2(() => crMap(C).pos);
  const r = next(C, id, ...a);
  if (!isDemo()) safe(() => store.set('cmFx', { id, from: from || null, at: Date.now() }));
  return r;
});
function cmFxPlay(svg, g, fx) {
  store.set('cmFx', null);
  const c = g.querySelector('circle:not(.ring)'); if (!c) return;
  const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'), r = +c.getAttribute('r'), calm = finCalm();
  const NS = 'http://www.w3.org/2000/svg', mk = (t, at) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const under = mk('g', { class: 'cmFx', 'pointer-events': 'none' }), over = mk('g', { class: 'cmFx', 'pointer-events': 'none' });
  const f = fx.from && svg.querySelector(`g[data-cmn="${fx.from}"] circle:not(.ring)`);
  if (f && fx.from !== fx.id) {
    const x0 = +f.getAttribute('cx'), y0 = +f.getAttribute('cy'), L = Math.hypot(x - x0, y - y0);
    under.appendChild(mk('line', { x1: x0, y1: y0, x2: x, y2: y, stroke: '#ffb000', 'stroke-width': 9, 'stroke-linecap': 'round', class: 'cmFxLn', style: `stroke-dasharray:${L};stroke-dashoffset:${calm ? 0 : L}` }));
  }
  over.appendChild(mk('circle', { cx: x, cy: y, r: r + 4, fill: 'none', stroke: '#ffb000', 'stroke-width': 6, class: 'cmFxRing' }));
  const cols = ['#ffd84a', '#ff8a3d', '#3ddc84', '#4aa8ff'];
  for (let k = 0; k < 10; k++) { const an = k / 10 * Math.PI * 2; over.appendChild(mk('circle', { cx: x, cy: y, r: 4.5, fill: cols[k % 4], class: 'cmFxSp', style: `--dx:${(Math.cos(an) * (r + 28)).toFixed(1)}px;--dy:${(Math.sin(an) * (r + 28)).toFixed(1)}px` })); }
  const first = svg.querySelector('g.cmN'); if (first) svg.insertBefore(under, first); else svg.appendChild(under);
  svg.appendChild(over);
  g.classList.add('cmFxNode'); svg.querySelectorAll('.cmN .ring').forEach(e => e.classList.add('cmFxNext'));
  setTimeout(() => { under.remove(); over.remove(); g.classList.remove('cmFxNode'); svg.querySelectorAll('.cmFxNext').forEach(e => e.classList.remove('cmFxNext')); }, 4200);
}
function cmFxApply() {
  const fx = store.get('cmFx', null); if (!fx) return;
  if (Date.now() - fx.at > 12 * 3600e3) { store.set('cmFx', null); return; }
  document.querySelectorAll('.cmWrap svg').forEach(svg => {
    if (svg.dataset.fx) return; svg.dataset.fx = '1';
    const g = svg.querySelector(`g[data-cmn="${fx.id}"]`); if (!g) return;
    if (!('IntersectionObserver' in window)) return cmFxPlay(svg, g, fx);
    const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting) || !svg.isConnected) return; io.disconnect(); if (store.get('cmFx', null)) cmFxPlay(svg, g, fx); }, { threshold: 0.5 });
    io.observe(svg);
  });
}
extend('crMapScroll', 'carte : animation de la case franchie à l\'affichage', function (next, ...a) { const r = next(...a); safe(cmFxApply); return r; });
