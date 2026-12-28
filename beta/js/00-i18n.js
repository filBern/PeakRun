/* PeakRun · Localisation
   L'app est écrite en français ; en anglais (langue par défaut), chaque texte affiché est traduit au vol
   grâce au dictionnaire i18n/en.js. Un texte absent du dictionnaire reste en français.
   Choix de la langue : Réglages › Langue (gardé dans cet appareil). */
const LANGS = { en: 'English', fr: 'Français' };
const LANG = (() => { try { const l = localStorage.getItem('peakrun.lang'); if (l && LANGS[l]) return l; } catch (e) {} return 'en'; })();
function setLang(l) { try { localStorage.setItem('peakrun.lang', l); } catch (e) {} location.reload(); }
const T = (() => {
  if (LANG === 'fr' || typeof I18N_EN === 'undefined') return s => s;
  const D = new Map(Object.entries(I18N_EN).map(([k, v]) => [k.replace(/\s+/g, ' ').trim(), v]));
  for (const [k, v] of [...D]) { const k2 = k.replace(/[\s.:!?…]+$/, ''); if (k2 !== k && !D.has(k2)) D.set(k2, v.replace(/[.:!?…]+$/, '')); } // sans ponctuation finale
  const NUM = /\d+(?:[.,:\u202f\u00a0 ]\d+)*/g;
  const fixNum = n => /^\d{1,3}(,\d)$/.test(n) || /^\d+,\d{1,2}$/.test(n) ? n.replace(',', '.') : n.replace(/[\u202f\u00a0]| (?=\d{3}\b)/g, ',');
  const cache = new Map();
  function core(s) { // texte sans espaces, symboles et ponctuation de début et de fin
    const m = s.match(/^([\s\p{Extended_Pictographic}\uFE0F\u200d•·▸▾▶⚠✓✗★▲▼▬●○◆⛶✕←→↩↔⇪!?:,.\-–—−+*]*)([\s\S]*?)([\s\p{Extended_Pictographic}\uFE0F\u200d•·:,.!?…▾▸]*)$/u);
    return m ? [m[1], m[2], m[3]] : ['', s, ''];
  }
  function one(c) {
    if (!c) return null;
    if (D.has(c)) return D.get(c);
    const nums = c.match(NUM); if (nums) { const k = c.replace(NUM, '#'); if (D.has(k)) { let i = 0; return D.get(k).replace(/#/g, () => fixNum(nums[i++] || '')); } }
    if (typeof I18N_EN_RX !== 'undefined') for (const [rx, to] of I18N_EN_RX) if (rx.test(c)) return c.replace(rx, to);
    return tpl(c);
  }
  // modèles « Duel gagné face à {} » : du plus précis au plus général ; ce qui est capté est traduit à son tour
  const FRW = /(^|[\s(«'’])(le|la|les|de|des|du|une|et|à|avec|pour|sans|sur|dans|ton|ta|tes|toi|tu|est|pas|encore|que|qui|au|aux|séances?|cette)(?=$|[\s),.;:!?»])|[dljqnst]['’][a-zàéèêî]/i; // texte capté encore en français : ce modèle ne convient pas
  const TPL = [];
  for (const [k0, v] of typeof I18N_EN_TPL !== 'undefined' ? I18N_EN_TPL : []) {
    const k = core(k0.replace(/\s+/g, ' '))[1].trim(), e = core(v)[1].trim() || v; if (!/\{\}|\(s\)/.test(k)) { if (!D.has(k)) D.set(k, e); continue; }
    const lit = k.split(/\{\}|\(s\)/).map(x => x.trim()).sort((a, b) => b.length - a.length)[0];
    TPL.push({ lit, n: k.replace(/\{\}|\(s\)/g, '').length, rx: new RegExp('^' + k.split(/(\{\}|\(s\))/).map(x => x === '{}' ? '(.+?)' : x === '(s)' ? 's?' : x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('') + '$'), to: e });
  }
  TPL.sort((a, b) => b.n - a.n);
  function tpl(c) {
    for (const t of TPL) { if (!c.includes(t.lit)) continue; const m = c.match(t.rx); if (!m || m.slice(1).some(x => x && FRW.test(tr(x)))) continue; let i = 1; const one1 = m.slice(1).find(x => /^[+\-−]?\d+$/.test(x)) === '1';
      return t.to.replace(/\{(\d?)\}/g, (_, q) => { const x = m[q ? +q : i++] || '', y = tr(x); return y === x && /^[+\-−×]?\d/.test(x) ? x.replace(NUM, fixNum) : y; }).replace(/y\(s\)/g, one1 ? 'y' : 'ies').replace(/\(s\)/g, one1 ? '' : 's'); }
    return null;
  }
  function tr(s) {
    if (!s || !/[A-Za-zÀ-ÿ]/.test(s)) return s;
    if (cache.has(s)) return cache.get(s);
    let out = s; const [a, c, b] = core(s.replace(/\s+/g, ' ')); let r = one(c.trim());
    if (r == null) { // « 3. Côte 2/4 » ou « A · B · C »
      const n = c.match(/^(\d+\.\s+)([\s\S]+)$/); if (n) { const x = one(n[2].trim()); if (x != null) r = n[1] + x; }
      if (r == null && / · /.test(c)) { const parts = c.split(' · '); const tp = parts.map(p => { const [pa, pc, pb] = core(p); const x = one(pc.trim()); return x == null ? p : pa + x + pb; }); if (tp.some((p, i) => p !== parts[i])) r = tp.join(' · '); }
    }
    if (r == null) { // plusieurs phrases, ou « Étiquette : valeur »
      const P = c.split(/(?<=[.!?…])\s+/); if (P.length > 1) { const q = P.map(tr); if (q.some((x, i) => x !== P[i])) r = q.join(' '); }
      if (r == null) { const m = c.match(/^([^:]{3,60}?) : (.+)$/); if (m) { const x = one(core(m[1])[1].trim()); const y = tr(m[2]); if (x != null && !FRW.test(y)) r = x + ': ' + y; } }
    }
    if (r != null) { const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0]; out = (lead ? (lead.includes('\u00a0') ? '\u00a0' : ' ') : '') + a.trim() + (a.trim() && /\s$/.test(a) ? ' ' : '') + r + b.trim() + (tail ? ' ' : ''); }
    if (cache.size > 5000) cache.clear(); cache.set(s, out); return out;
  }
  return tr;
})();
(function () {
  document.documentElement.lang = LANG === 'fr' ? 'fr-CA' : 'en';
  if (LANG === 'fr') return;
  // dates et nombres au format anglais
  const swap = l => (typeof l === 'string' && /^fr/i.test(l)) ? 'en-CA' : l;
  const D0 = Date.prototype.toLocaleDateString, D1 = Date.prototype.toLocaleString, D2 = Date.prototype.toLocaleTimeString, N0 = Number.prototype.toLocaleString;
  Date.prototype.toLocaleDateString = function (l, o) { return D0.call(this, swap(l), o); };
  Date.prototype.toLocaleString = function (l, o) { return D1.call(this, swap(l), o); };
  Date.prototype.toLocaleTimeString = function (l, o) { return D2.call(this, swap(l), o); };
  Number.prototype.toLocaleString = function (l, o) { return N0.call(this, swap(l), o); };
  // boîtes de dialogue du navigateur
  for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f]; if (typeof o === 'function') window[f] = function (m, ...r) { return o.call(window, typeof m === 'string' ? T(m) : m, ...r); }; }
  const ATTR = ['placeholder', 'title', 'aria-label', 'label'];
  const skip = el => !el || el.closest('script,style,textarea,[data-noi18n],.cwCode');
  function node(n) {
    if (n.nodeType === 3) { if (skip(n.parentElement)) return; const v = n.nodeValue, t = T(v); if (t !== v) n.nodeValue = t; return; }
    if (n.nodeType !== 1 || skip(n)) return;
    for (const a of ATTR) { const v = n.getAttribute(a); if (v) { const t = T(v); if (t !== v) n.setAttribute(a, t); } }
    if (n.tagName === 'INPUT' && (n.type === 'button' || n.type === 'submit') && n.value) n.value = T(n.value);
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let c;
    while ((c = w.nextNode())) { if (c.nodeType === 3) { if (!skip(c.parentElement)) { const v = c.nodeValue, t = T(v); if (t !== v) c.nodeValue = t; } } else for (const a of ATTR) { const v = c.getAttribute(a); if (v) { const t = T(v); if (t !== v) c.setAttribute(a, t); } } }
  }
  const run = () => node(document.body);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') node(m.target); else if (m.type === 'attributes') node(m.target); else m.addedNodes.forEach(node); } })
    .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  if (document.body) run(); else document.addEventListener('DOMContentLoaded', run);
  document.title = T(document.title);
})();
