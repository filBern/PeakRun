/* PeakRun · Mise en page au nombre d'or
   Chaque titre (h2) et ce qui le suit forment un bloc. Sur iPad et ordinateur, les blocs se rangent dans deux colonnes
   en proportion dorée (61,8 % / 38,2 %) : chaque bloc va dans la colonne la moins haute, sans trou ni troisième colonne vide.
   Sur téléphone, les blocs restent dans leur ordre, l'un sous l'autre. */
(function () {
  const IDS = ['t-race', 't-mus', 't-hist', 't-set'];
  const mq = window.matchMedia('(min-width:760px)');
  const isWideEnd = b => b.id === 'setAdv' || b.classList.contains('wideEnd');
  function group(sec) {
    if (!sec) return;
    if (sec.classList.contains('hide')) { sec.dataset.goldDirty = '1'; return; } // mesurer les hauteurs demande une section visible
    obs.disconnect();
    // 1. rassembler les blocs (y compris ceux déjà rangés dans les colonnes), dans leur ordre d'origine
    const kids = [...sec.childNodes].filter(n => !(n.nodeType === 3 && !n.textContent.trim()));
    let blocks = [], cur = null, o = 0;
    const take = n => { if (n.classList && n.classList.contains('blk')) { if (n.dataset.o == null) n.dataset.o = 1000 + o; blocks.push(n); cur = null; } else { if (!cur || n.tagName === 'H2') { cur = document.createElement('div'); cur.className = 'blk'; cur.dataset.o = 1000 + o; blocks.push(cur); } cur.appendChild(n); } o++; };
    for (const n of kids) {
      if (n.classList && (n.classList.contains('gold') || n.classList.contains('goldTop') || n.classList.contains('goldEnd'))) { n.querySelectorAll(':scope .blk').forEach(b => { if (b.parentNode.closest('.blk')) return; blocks.push(b); }); n.remove(); continue; }
      take(n);
    }
    blocks.sort((a, b) => (+a.dataset.o) - (+b.dataset.o));
    blocks.forEach((b, i) => { b.dataset.o = i; b.classList.toggle('wide', !b.querySelector(':scope > h2') && i === 0); });
    // 2. ranger
    if (!mq.matches) { blocks.forEach(b => sec.appendChild(b)); sec.classList.remove('goldOn'); }
    else {
      sec.classList.add('goldOn');
      const top = blocks.filter(b => b.classList.contains('wide')), end = blocks.filter(isWideEnd), mid = blocks.filter(b => !top.includes(b) && !end.includes(b));
      const T = document.createElement('div'); T.className = 'goldTop'; top.forEach(b => T.appendChild(b));
      const G = document.createElement('div'); G.className = 'gold'; const A = document.createElement('div'), B = document.createElement('div'); A.className = 'gA'; B.className = 'gB'; G.append(A, B);
      const E = document.createElement('div'); E.className = 'goldEnd'; end.forEach(b => E.appendChild(b));
      sec.append(T, G, E);
      // le plus gros bloc va dans la grande colonne ; les suivants, du plus haut au plus petit, dans la colonne la moins remplie
      mid.forEach(b => A.appendChild(b)); const h = new Map(mid.map(b => [b, b.offsetHeight]));
      let hA = 0, hB = 0; const inB = new Set();
      [...mid].sort((x, y) => h.get(y) - h.get(x)).forEach(b => { if (hA <= hB * 1.0) hA += h.get(b); else { inB.add(b); hB += h.get(b) * 1.45; } });
      if (!inB.size && mid.length > 1) inB.add([...mid].sort((x, y) => h.get(x) - h.get(y))[0]);
      mid.forEach(b => (inB.has(b) ? B : A).appendChild(b)); // ordre d'origine dans chaque colonne
      if (!top.length) T.remove(); if (!end.length) E.remove();
    }
    delete sec.dataset.goldDirty;
    IDS.forEach(id => { const s = document.getElementById(id); if (s) obs.observe(s, { childList: true }); });
  }
  const obs = new MutationObserver(ms => { const seen = new Set(); for (const m of ms) if (!seen.has(m.target)) { seen.add(m.target); group(m.target); } });
  function apply() { IDS.forEach(id => { const s = document.getElementById(id); if (!s) return; s.classList.remove('lay2'); group(s); }); }
  const cls = new MutationObserver(ms => ms.forEach(m => { const s = m.target; if (!s.classList.contains('hide') && s.dataset.goldDirty) group(s); }));
  IDS.forEach(id => { const s = document.getElementById(id); if (s) cls.observe(s, { attributes: true, attributeFilter: ['class'] }); });
  IDS.forEach(id => { const s = document.getElementById(id); if (s) obs.observe(s, { childList: true }); });
  (mq.addEventListener ? mq.addEventListener('change', apply) : mq.addListener(apply)); apply();
  window.goldRelayout = apply;
})();
