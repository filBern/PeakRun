/* PeakRun · Choix de la langue (Réglages et pied de page) et boîtes de dialogue traduites */
(function () {
  if (typeof T === 'function' && LANG !== 'fr') {
    const c0 = window.confirm.bind(window), a0 = window.alert.bind(window), p0 = window.prompt.bind(window);
    window.confirm = m => c0(T(String(m))); window.alert = m => a0(T(String(m))); window.prompt = (m, d) => p0(T(String(m)), d);
  }
  function card() {
    const sec = $('t-set'); if (!sec || $('langCard')) return;
    const c = document.createElement('div'); c.className = 'card'; c.id = 'langCard';
    c.innerHTML = '<label for="sLang"><b>Langue · Language</b></label><select id="sLang" data-noi18n>' + Object.keys(LANGS).map(l => `<option value="${l}"${l === LANG ? ' selected' : ''}>${LANGS[l]}</option>`).join('') + '</select>'
      + '<p class="stats">' + (LANG === 'fr' ? 'La traduction anglaise est en cours : certains textes restent en français.' : 'English translation in progress: some text may still appear in French.') + '</p>';
    sec.prepend(c);
    $('sLang').onchange = e => setLang(e.target.value);
  }
  function foot() {
    const nav = document.querySelector('#appFoot .fLinks'); if (!nav || $('fLang')) return;
    const a = document.createElement('a'); a.href = '#'; a.id = 'fLang'; a.setAttribute('data-noi18n', ''); a.textContent = LANG === 'fr' ? 'English' : 'Français';
    a.onclick = e => { e.preventDefault(); setLang(LANG === 'fr' ? 'en' : 'fr'); }; nav.prepend(a);
  }
  extend('goTab', 'Réglages : choix de la langue', function (next, t) { const r = next(t); if (t === 'set') safe(card); return r; });
  safe(card); safe(foot);
})();
