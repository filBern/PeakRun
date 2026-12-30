/* PeakRun · Entraîneur intégré : le moteur de plans, sans IA et sans réseau
   1. comprendre  : lit ton texte libre (français ou anglais) et en tire objectif, date, jours, muscu, vélo, douleurs, matériel ;
   2. mesurer     : volume, plus longue sortie, assiduité et forme d'après ton historique et tes courses ;
   3. construire  : phases, volume hebdomadaire, sortie longue, séances clés, muscu et vélo, puis placement dans la semaine ;
   4. ajuster     : bilan chaque semaine, et la suite se recalcule selon ce que tu as fait et ressenti.
   Le plan est enregistré au même format que les plans importés : la carte de saison, la muscu et le vélo s'en servent tels quels.
   Règles : hausse prudente du volume, semaine allégée toutes les 3 ou 4 semaines, 1 ou 2 séances dures par semaine, jamais deux
   jours durs de suite si un autre placement existe, affûtage avant l'objectif. Le pilotage du tapis ne change pas. */
const Moteur = (() => {
  const cl = (v, a, b) => Math.min(b, Math.max(a, v)), r5 = x => Math.round(x / 5) * 5, WEEK = 7 * 864e5, DAY = 864e5;
  const sum = L => L.reduce((a, b) => a + b, 0), segMin = s => sum(s.map(x => x.d)) / 60;

  /* ================= 1. Comprendre le texte ================= */
  const MON = [['jan', 0], ['fev', 1], ['feb', 1], ['mars', 2], ['march', 2], ['mar', 2], ['avr', 3], ['apr', 3], ['mai', 4], ['may', 4], ['juin', 5], ['june', 5], ['juil', 6], ['july', 6], ['aout', 7], ['aug', 7], ['sep', 8], ['oct', 9], ['nov', 10], ['dec', 11]];
  const MRX = '(janv(?:ier)?|january|jan|fevr(?:ier)?|february|fev|feb|mars|march|avril|avr|april|apr|mai|may|juin|june|juillet|juil|july|aout|august|aug|septembre|september|sept|sep|octobre|october|oct|novembre|november|nov|decembre|december|dec)\\b\\.?';
  const DW = [/\b(lundis?|mondays?)\b/, /\b(mardis?|tuesdays?)\b/, /\b(mercredis?|wednesdays?)\b/, /\b(jeudis?|thursdays?)\b/, /\b(vendredis?|fridays?)\b/, /\b(samedis?|saturdays?)\b/, /\b(dimanches?|sundays?)\b/];
  const NW = { un: 1, une: 1, one: 1, once: 1, deux: 2, two: 2, twice: 2, trois: 3, three: 3, quatre: 4, four: 4, cinq: 5, five: 5, six: 6, sept: 7, seven: 7, huit: 8, eight: 8, dix: 10, ten: 10, douze: 12, twelve: 12 };
  const flat = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/œ/g, 'oe');
  const iso = d => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
  const monOf = s => (MON.find(m => s.startsWith(m[0])) || [0, 0])[1];
  function mkDate(d, m, y, now) { let D = new Date(y || now.getFullYear(), m, d, 12); if (D.getMonth() !== m) return null; if (!y && D < now - DAY) D = new Date(now.getFullYear() + 1, m, d, 12); return D; }
  const days = t => DW.map((r, k) => r.test(t) ? k : -1).filter(k => k >= 0);
  const times = t => { let m = t.match(/\b(\d{1,2})\s*(?:x|fois|times|seances?|sessions?|sorties?|jours?|days?)\b/); if (m) return +m[1]; m = t.match(/\b(une|un|one|deux|two|trois|three|quatre|four|cinq|five|six)\s+(?:fois|times|seances?|sessions?|sorties?|jours?|days?|courses?|runs?|muscus?)\b/); if (m) return NW[m[1]]; return /\b(twice)\b/.test(t) ? 2 : /\b(once)\b/.test(t) ? 1 : null; };
  const mins = t => { let m = t.match(/\b(\d{1,2})\s*h(?:eures?|ours?|rs?)?\s*(\d{2})?\b/); if (m) return +m[1] * 60 + (+m[2] || 0); m = t.match(/\b(\d{2,3})\s*(?:min|mn|minutes?)\b/); return m ? +m[1] : null; };
  const SENS = { genou: /\b(genoux?|knees?)\b/, mollet: /\b(mollets?|achille|achilles|calf|calves|plantaire|plantar)\b/, tibia: /\b(tibias?|periostite|shins?)\b/, dos: /\b(dos|lombaires?|back)\b(?!\s*(a|to)\s*(dos|back))/, hanche: /\b(hanches?|hips?|fessiers?|tfl|it band|bandelette)\b/, cheville: /\b(chevilles?|ankles?|entorses?)\b/ };
  const PAIN = /sensible|douleur|mal (?:au|a la|aux)|bless|fragile|tendin|entorse|pain|sore|hurt|injur|sensitive|weak|bad/;

  function read(text, now = new Date()) {
    const raw = flat(text), R = { sens: [], abs: [], other: [] }; if (!raw.trim()) return R;
    let t = ' ' + raw + ' ';
    // absences et voyages : « du 3 au 10 janvier », « from January 3 to 10 »
    const rng = (a, b, m1, m2) => { const D2 = mkDate(b, m2, 0, now); if (!D2) return; const D1 = new Date(D2.getFullYear(), m1, a, 12); if (D1 > D2) D1.setFullYear(D1.getFullYear() - 1); if (D2 - D1 < 120 * DAY) R.abs.push({ a: iso(D1), b: iso(D2) }); };
    t = t.replace(new RegExp('\\b(?:du|from)\\s+(\\d{1,2})(?:er)?\\s*(?:' + MRX + ')?\\s*(?:au|to|jusqu\'au)\\s+(\\d{1,2})\\s+' + MRX, 'g'), (x, a, m1, b, m2) => { rng(+a, +b, monOf(m1 || m2), monOf(m2)); return ' '; });
    t = t.replace(new RegExp('\\bfrom\\s+' + MRX + '\\s+(\\d{1,2})\\s+to\\s+(?:' + MRX + '\\s+)?(\\d{1,2})\\b', 'g'), (x, m1, a, m2, b) => { rng(+a, +b, monOf(m1), monOf(m2 || m1)); return ' '; });
    // date de l'objectif
    let m, D = null;
    if ((m = t.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/))) D = new Date(+m[1], +m[2] - 1, +m[3], 12);
    else if ((m = t.match(new RegExp('\\b(\\d{1,2})(?:er|st|nd|rd|th)?\\s+(?:of\\s+)?' + MRX + '\\s*(20\\d\\d)?')))) D = mkDate(+m[1], monOf(m[2]), +m[3] || 0, now);
    else if ((m = t.match(new RegExp('\\b' + MRX + '\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s*(20\\d\\d))?')))) D = mkDate(+m[2], monOf(m[1]), +m[3] || 0, now);
    else if ((m = t.match(/\b(?:dans|in)\s+(\d{1,2}|\w+)\s+(semaines?|weeks?|mois|months?)\b/)) && (+m[1] || NW[m[1]])) { const n = +m[1] || NW[m[1]]; if (/^s|^w/.test(m[2])) R.weeks = cl(n, 2, 40); else { D = new Date(now); D.setMonth(D.getMonth() + n); } }
    else if ((m = t.match(/\b(?:sur|pendant|for|over)\s+(\d{1,2})\s+(?:semaines|weeks)\b/)) || (m = t.match(/\b(?:plan (?:de|sur))\s+(\d{1,2})\s+semaines\b/))) R.weeks = cl(+m[1], 2, 40);
    else if ((m = t.match(new RegExp('\\b(?:en|in|debut|fin|mi|early|late|mid)[ -]\\s*(?:en\\s+)?' + MRX)))) { const w = m[0].trim(); D = mkDate(/^(debut|early)/.test(w) ? 5 : /^(fin|late)/.test(w) ? 26 : 15, monOf(m[1]), 0, now); R.approx = true; }
    if (D && !isNaN(D) && D > now) { R.date = iso(D); t = t.replace(m[0], ' '); }
    // temps visé, puis distance et dénivelé
    if ((m = t.match(/\b(?:moins (?:de|d')|sous(?: les)?|under|sub|en dessous de|below)\s*-?\s*(?:(une|1|one)\s+(?:heure|hour)|(\d{1,2})\s*h(?:eures?|ours?)?\s*(\d{2})?|(\d{1,2}):(\d{2})(?::(\d{2}))?|(\d{2,3})\s*(?:min|mn|minutes?|\b))/))) {
      R.target = m[1] ? 3600 : m[2] ? +m[2] * 3600 + (+m[3] || 0) * 60 : m[4] ? (m[6] ? +m[4] * 3600 + +m[5] * 60 + +m[6] : +m[4] < 6 ? +m[4] * 3600 + +m[5] * 60 : +m[4] * 60 + +m[5]) : +m[7] * 60; t = t.replace(m[0], ' '); }
    if ((m = t.match(/\b(\d[\d ]{1,5})\s*m(?:etres?|eters?)?\s*(?:de\s+)?(?:d\+|d ?plus|denivele|positif|elevation|of climb|gain|vert)/)) || (m = t.match(/\bd\+\s*(?:de\s*)?(\d[\d ]{1,5})\b/))) { R.dplus = cl(+m[1].replace(/ /g, ''), 0, 12000); t = t.replace(m[0], ' '); }
    if (/\b(demi[- ]marathon|half[- ]marathon|semi)\b/.test(t)) R.km = 21.1; else if (/\bmarathon\b/.test(t)) R.km = 42.2;
    if (!R.km && (m = t.match(/\b(\d{1,3}(?:[.,]\d)?)\s*(km|k|kilometres?|kilometers?|miles?|mi)\b/))) R.km = +(+m[1].replace(',', '.') * (/^mi/.test(m[2]) ? 1.609 : 1)).toFixed(1);
    const trail = /\b(trail|sentiers?|montagne|skyrace|ultra[- ]trail|foret|mountain|denivele|cotes?|hills?)\b/.test(t) || R.dplus > 0, road = /\b(route|asphalte|road|bitume|piste|marathon)\b/.test(t);
    if (trail && !(road && !/\btrail|sentier/.test(t))) R.disc = 'trail'; else if (road) R.disc = 'route';
    // intentions
    if (/\b(muscles?|masse|hypertrophie|muscler|bulk|muscular|grossir)\b/.test(t)) R.aim = 'masse'; else if (/\b(prevention|prevenir|injury prevention|renforc\w+)\b/.test(t)) R.aim = 'prev';
    if (/\b(perdre (?:du|un peu de) (?:poids|gras)|maigrir|mincir|lose (?:some )?weight|fat loss)\b/.test(t)) R.poids = true;
    if (/\b(marche|marcher|walking|walk)\b/.test(t) && !/cour(ir|s|se)|run/.test(t)) R.goal = 'marche';
    else if (/\b(jamais couru|commencer a courir|debuter|me mettre a (?:la course|courir)|never ran|start running|couch|30 min(?:utes)? sans arret\w*)\b/.test(t)) { R.goal = 'debut'; R.level = 0; }
    else if (R.km) R.goal = goalOf(R.km, R.disc || (R.km > 42.3 ? 'trail' : 'route'));
    else if (/\bultra\b/.test(t)) R.goal = R.disc === 'route' ? 'route50' : 'ultra50';
    else if (/\b(forme|sante|fitness|get in shape|bouger|en forme|healthy)\b/.test(t) || R.poids) R.goal = 'forme';
    if (/\b(debutant\w*|beginner|novice)\b/.test(t)) R.level = R.level ?? 0; else if (/\b(je reprends|reprise|reprendre|revenir d|retour de blessure|coming back|getting back|occasionnel\w*|de temps en temps)\b/.test(t)) R.level = R.level ?? 1; else if (/\b(avance|experimente|advanced|experienced)\b/.test(t)) R.level = 3;
    // clause par clause : jours, nombre de fois, durées
    let run = new Set(), no = new Set();
    for (let c of t.split(/[;.\n!?]|,(?!\d)|\s(?:et|and|mais|but|puis|then|avec|with)\s/)) {
      c = ' ' + c + ' '; const d = days(c), n = times(c);
      if (/\b(repos|rest day|off|pas (?:de |d')?\w*|jamais|sauf|except|never|not|no|indisponible|unavailable)\b/.test(c) && d.length) { d.forEach(k => no.add(k)); continue; }
      const L = /\b(sortie longue|longue sortie|longue|long run)\b/.test(c), M = /\b(muscu\w*|haltero\w*|gym|weights?|strength|renfo\w*|salle)\b/.test(c), V = /\b(velo|cyclisme|bike|biking|cycling|spinning)\b/.test(c), O = c.match(/\b(pilates|yoga|natation|nage|swim\w*|soccer|football|hockey|tennis|badminton|escalade|climbing|ski\w*|raquette|danse|dance|boxe|boxing|basket\w*|volley\w*)\b/), C = /\b(cour(?:ir|se|ses|s)|run|runs|running|sorties?|footing|jogging|tapis|treadmill|entrainements?)\b/.test(c);
      if (O) { const nm = { natation: 'Natation', nage: 'Natation', climbing: 'Escalade', dance: 'Danse', boxing: 'Boxe' }[O[1]] || (/^swim/.test(O[1]) ? 'Natation' : O[1][0].toUpperCase() + O[1].slice(1)); (d.length ? d : [null]).slice(0, 3).forEach(k => R.other.push({ nm, k })); }
      else if (L) { if (d.length) R.longDay = d[d.length - 1]; const x = mins(c); if (x >= 45) R.maxWe = x; }
      else if (M) { if (n) R.mus = cl(n, 1, 4); else if (d.length) R.mus = cl(d.length, 1, 4); else R.mus = R.mus ?? 2; if (d.length) R.musDays = d; }
      else if (V) { R.bike = n ? cl(n, 1, 4) : R.bike ?? (d.length || 1); }
      else if (C && (d.length || n)) { d.forEach(k => run.add(k)); if (n && n <= 6) R.nRun = cl(n, 2, 6); }
      else if (n && n >= 2 && n <= 6 && /par semaine|a week|per week|weekly|hebdo/.test(c)) R.nRun = n;
      else if (d.length) d.forEach(k => run.add(k));
      const x = mins(c); if (x >= 20 && x <= 360 && !L && /\b(max\w*|au plus|pas plus|at most|up to|par seance|per session|seances? de|sessions? of|minutes? par)\b/.test(c)) R.maxMin = x;
    }
    if (run.size >= 2) R.days = [...run].filter(k => !no.has(k)).sort(); if (no.size) R.no = [...no].sort();
    for (const [k, rx] of Object.entries(SENS)) { const q = t.search(rx); if (q >= 0 && PAIN.test(t.slice(Math.max(0, q - 45), q + 60))) R.sens.push(k); }
    if (/\bhalteres?\b|dumbbells?/.test(t)) R.db = true; if (/\bbancs?\b|\bbench\b/.test(t)) R.banc = true; if (/elastiques?|resistance bands?|\bbands?\b/.test(t)) R.elas = true;
    if (/\b(fatigue\w*|epuise\w*|creve\w*|tired|exhausted|malade|sick|grippe|rhume)\b/.test(t)) R.tired = true;
    return R;
  }
  function goalOf(km, disc) { if (disc === 'trail') return km < 20.5 ? 'trailc' : km < 42 ? 'traill' : km < 75 ? 'ultra50' : 'ultra100'; return km <= 7 ? '5k' : km <= 15 ? '10k' : km <= 30 ? 'semi' : km <= 45 ? 'marathon' : 'route50'; }
  const KM = { debut: 5, '5k': 5, '10k': 10, semi: 21.1, marathon: 42.2, trailc: 15, traill: 28, ultra50: 50, ultra100: 90, route50: 50, forme: 0, marche: 0 };

  /* ================= 2. Mesurer la forme ================= */
  const eqKm = (km, dp) => km + (dp || 0) / 100; // 100 m de montée ≈ 1 km de plat
  const pred = (v5, km, dp, trail) => { const K = eqKm(km, dp); return 5 / v5 * 3600 * Math.pow(K / 5, 1.06) * (trail ? 1.06 : 1) * (K > 45 ? 1 + (K - 45) * 0.004 : 1); }; // secondes
  function measure(h, now = Date.now()) {
    const runs = h.filter(x => !x.bike && x.sec > 300), wk = []; for (let j = 0; j < 8; j++) { const b = now - j * WEEK, L = runs.filter(x => { const d = Date.parse(x.date); return d < b && d >= b - WEEK; }); wk.push({ min: sum(L.map(x => x.sec)) / 60, n: L.length }); }
    const l4 = runs.filter(x => Date.parse(x.date) > now - 4 * WEEK), nWk = wk.findIndex((x, k) => wk.slice(k).every(y => !y.n)), seen = nWk < 0 ? 8 : nWk;
    const vol = seen ? sum(wk.slice(0, 4).map(x => x.min)) / Math.min(4, Math.max(1, seen)) : 0, feels = l4.filter(x => x.feel != null).slice(0, 8);
    // forme : la meilleure course des 8 dernières semaines, ramenée à 5 km à plat
    let v5 = null; for (const x of runs) if (x.rank && !x.est && x.km >= 2 && Date.parse(x.date) > now - 8 * WEEK) { const K = eqKm(x.km, x.dplus), v = 5 / (x.sec * Math.pow(5 / K, 1.06)) * 3600; if (v > 5 && v < 22 && (!v5 || v > v5)) v5 = v; }
    const last = runs.length ? (now - Math.max(...runs.map(x => Date.parse(x.date)))) / DAY : null;
    return { vol: Math.round(vol), long: Math.round(Math.max(0, ...l4.map(x => x.sec / 60))), n: +(sum(wk.slice(0, 4).map(x => x.n)) / 4).toFixed(1), feel: feels.length >= 3 ? sum(feels.map(x => x.feel)) / feels.length : null, v5, last, weeks: seen, total: runs.length };
  }

  /* ================= 3. Construire ================= */
  // sommet de volume (min/sem) et sortie longue maximale, pour un coureur régulier
  const TOP = { debut: [120, 40], '5k': [210, 65], '10k': [250, 80], semi: [310, 125], marathon: [400, 180], trailc: [310, 130], traill: [400, 180], ultra50: [520, 300], ultra100: [640, 360], route50: [500, 270], forme: [190, 60], marche: [240, 90] };
  const FAM = { force: ['r-hills'], vma: ['r-400', 'r-1000', 'r-pyra'], seuil: ['r-tempo', 'r-cruise'], allure: ['r-mp'], puiss: ['t-acc', 't-3030', 't-sprint', 't-jerk'], cote: ['t-3min', 't-31', 't-4min', 't-pyra', 't-norv'], montee: ['t-uptempo', 't-escal', 't-beast'], marche: ['t-hikejog', 't-grimpe', 't-rh', 't-hike'], vallon: ['t-relance', 't-vallons', 't-rhr'], lignes: ['r-strides'] };
  const ORD = { // familles des séances clés, par phase : base, développement, spécifique
    '5k': [['force', 'vma'], ['vma', 'seuil', 'vma'], ['vma', 'allure', 'seuil']], '10k': [['force', 'seuil'], ['vma', 'seuil'], ['seuil', 'allure', 'vma']], semi: [['force', 'seuil'], ['seuil', 'vma'], ['allure', 'seuil']], marathon: [['force', 'seuil'], ['seuil', 'vma', 'seuil'], ['allure', 'seuil', 'allure']], route50: [['force', 'seuil'], ['seuil', 'allure'], ['allure', 'seuil']],
    trailc: [['puiss', 'marche'], ['cote', 'montee'], ['vallon', 'montee', 'cote']], traill: [['puiss', 'marche'], ['cote', 'montee', 'marche'], ['montee', 'vallon', 'marche']], ultra50: [['marche', 'puiss'], ['cote', 'marche', 'montee'], ['marche', 'vallon']], ultra100: [['marche', 'puiss'], ['marche', 'cote'], ['marche', 'vallon', 'marche']]
  };
  const TXT = {
    force: 'On bâtit la force avant la vitesse : c\'est la base de ton plan.', vma: 'Pour courir plus vite, il faut d\'abord un plus gros moteur.', seuil: 'Repousser le moment où l\'effort devient dur : la clé des courses de plus d\'une demi-heure.', allure: 'Tes jambes apprennent l\'allure de ton objectif.', puiss: 'On bâtit la puissance en côte avant les longues montées.', cote: 'Les longues côtes font monter ton moteur avec peu d\'impact.', montee: 'Tenir un effort régulier en montée : le cœur de ta course.', marche: 'Marcher vite dans le raide économise tes jambes pour la suite.', vallon: 'Monter, relancer, recommencer : l\'effort exact de ta course.'
  };
  const PHN = ['Fondation', 'Développement', 'Spécifique', 'Affûtage', 'Récupération'];
  const SENS_NO = { genou: ['t-jerk', 't-sprint', 'r-pyra', 'r-400', 't-beast'], mollet: ['t-sprint', 't-jerk', 't-acc', 't-3030', 'r-400', 'r-hills', 't-hike', 't-grimpe', 't-hikejog'], tibia: ['r-400', 'r-1000', 'r-pyra', 't-sprint', 't-jerk', 't-3030'], dos: ['t-sprint', 't-jerk'], hanche: ['t-sprint', 't-jerk', 'r-400', 't-beast'], cheville: ['t-sprint', 't-jerk'] };

  // --- séances maison, à n'importe quelle durée (le catalogue commence souvent à 45 min) ---
  function own(sp) {
    const C = (typeof trailCtx === 'function' ? trailCtx() : null), P = C.P, S = C.S, m = sp.m, wu = Math.max(4, Math.min(12, Math.round(m * 0.24))), cd = Math.max(3, Math.min(6, Math.round(m * 0.12))), body = m - wu - cd, WU = [S(wu, P.facile * 0.85, 1, 'Échauffement')], CD = [S(cd, P.hike * 0.9, 0, 'Retour au calme')];
    const reps = (on, off, min) => Math.max(min || 2, Math.round((body + off) / (on + off)));
    if (sp.k === 'easy') { if (!sp.tr) return [S(Math.min(5, m * 0.2), P.facile * 0.88, 1, 'Mise en route'), S(m - Math.min(5, m * 0.2) - 3, P.facile, 1, 'Course facile'), S(3, P.facile * 0.8, 0, 'Retour au calme')];
      const out = [S(5, P.facile * 0.88, 1, 'Mise en route')]; for (let t = 0, k = 0; t < m - 8.5; k++) { const d = Math.min(5, m - 8 - t), g = [1, 3, 2, 4, 1, 2][(k + (sp.v || 0)) % 6]; out.push(S(d, C.up(P.facile, g), g, 'Course facile')); t += d; } return [...out, S(3, P.facile * 0.8, 0, 'Retour au calme')]; }
    if (sp.k === 'long') { const out = [S(6, P.facile * 0.88, 1, 'Mise en route')], f = sp.g || 1; for (let t = 0, k = 0; t < m - 10.5; k++) { const d = Math.min(6, m - 10 - t), g = sp.tr ? [2, 6, 1, 8, 3, 0][(k + (sp.v || 0)) % 6] * f : 1; out.push(g >= 6 ? S(d, C.hk(g) + 0.4, g, 'Montée, marche rapide ou petit jogging') : S(d, C.up(P.facile * (sp.pr && t > m * 0.62 ? 1.05 : 0.98), g), g, 'Endurance')); t += d; } return [...out, ...CD.map(x => ({ ...x, d: 240 }))]; }
    if (sp.k === 'rw') { const out = [S(5, 5.3, 1, 'Échauffement en marche')], b = m - 9; if (!sp.w) out.push(S(b, P.facile, 1, 'Course continue, tout doux')); else { const n = Math.max(2, Math.round(b / (sp.r + sp.w))), r0 = Math.min(sp.r, (b - sp.w) / 2); for (let k = 1; k <= n; k++) { out.push(S(n > 2 ? sp.r : r0, P.facile, 1, 'Course ' + k + '/' + n)); if (k < n) out.push(S(sp.w, 5.3, 1, 'Marche')); } } return [...out, S(4, 5, 0, 'Retour au calme')]; }
    if (sp.k === 'walk') { const w0 = Math.min(6.2, Math.max(4.6, P.hike)), out = [S(5, w0 * 0.88, 1, 'Échauffement')], top = sp.g; if (sp.q) { const n = reps(4, 2, 2); for (let k = 1; k <= n; k++) { out.push(S(4, w0, top, 'Montée ' + k + '/' + n)); if (k < n) out.push(S(2, w0 * 0.95, 2, 'Récup')); } } else for (let t = 0, k = 0; t < m - 9.5; k++) { const d = Math.min(8, m - 9 - t); out.push(S(d, w0, [2, 5, 3, 7][k % 4] * top / 8, 'Marche active')); t += d; } return [...out, S(4, w0 * 0.85, 0, 'Retour au calme')]; }
    if (sp.k === 'court') { const F = { vma: [1, 1, P.inter, 1, 'Vite, relâché'], cote: [1.5, 1.5, C.up(P.inter, 6), 6, 'Côte'], seuil: [5, 1.5, P.tempo, 1, 'Seuil'], allure: [6, 1.5, P.race, 1, 'Allure objectif'], montee: [5, 1.5, C.up(P.tempo, 5), 5, 'Tempo en montée'], marche: [3, 1.5, C.hk(12), 12, 'Marche rapide'], vallon: [2, 1.5, C.up(P.tempo, 6), 6, 'Montée'] }[sp.f], n = reps(F[0], F[1], 2), out = [...WU]; for (let k = 1; k <= n; k++) { out.push(S(F[0], F[2], F[3], F[4] + ' ' + k + '/' + n)); if (k < n) out.push(S(F[1], P.facile * 0.75, 1, 'Récup')); } return [...out, ...CD]; }
    if (sp.k === 'test' && typeof cmTestSess === 'function') return cmTestSess().segs.map(x => ({ ...x }));
    return null;
  }
  const FNM = { vma: 'Vitesse courte', cote: 'Côtes courtes', seuil: 'Blocs au seuil', allure: 'Blocs à l\'allure objectif', montee: 'Tempo en montée', marche: 'Marche rapide en pente', vallon: 'Bosses et relances' };
  // fabrique une séance à partir de sa recette ; la recette est gardée pour la recalculer quand tes allures changent
  function mk(sp) {
    let segs, name, why, type;
    if (sp.k === 'lib') { const b = libBuild(sp.id, sp.n); if (!b) return null; segs = b.segs; name = b.name; why = b.why; type = b.type; } else segs = own(sp);
    if (!segs) return null; const MS = Math.min(tmLim().maxS, 22), MI = Math.max(0, machineMaxI());
    segs = segs.filter(x => x.d >= 5).map(x => ({ d: Math.round(x.d), s: Math.round(cl(x.s, 1, MS) * 10) / 10, i: Math.round(cl(x.i, 0, MI) * 2) / 2, n: x.n }));
    return { segs, name, why, type };
  }

  // --- phases et volume ---
  function frame(q, N, gd, race) { // phase et semaine allégée de chaque semaine
    const km = q.km || KM[q.goal] || 0, big = km >= 40, tap = q.date ? (N <= 3 ? 1 : big ? 3 : km >= 15 ? 2 : 1) : 0, rec = race && km >= 15 ? 1 : 0, core = N - tap, cyc = q.level <= 1 || q.age50 || q.sens.length ? 3 : 4, ph = [], dl = [];
    for (let w = 1; w <= N; w++) { ph.push(w > core ? 3 : (w - 1) / core < 0.4 ? 0 : (w - 1) / core < 0.74 ? 1 : 2); dl.push(w <= core && w % cyc === 0 && !(q.date && w === core && core % cyc === 0 && tap > 1)); }
    if (rec) { ph.push(4); dl.push(false); } return { ph, dl, tap, core, rec };
  }
  function volumes(q, st, F, from, prev) { // minutes de course et sortie longue, semaine par semaine
    const [T0, L0] = TOP[q.goal], lf = [0.6, 0.75, 1, 1.2][q.level], hi = q.goal === 'marche' || q.goal === 'debut' ? Math.max(0.8, lf) : lf, cap = sum(q.days.slice().sort((a, b) => lim(q, b) - lim(q, a)).slice(0, q.nRun).map((k, j) => Math.min(lim(q, k), j ? 90 : 999)));
    const peak = Math.min(cap, T0 * hi * [0, 0, 0.62, 0.82, 1, 1.12, 1.2][q.nRun] * (q.poids ? 1.08 : 1) * (q.sens.length ? 0.9 : 1)) * (q.push || 1), base = [55, 80, 130, 190][q.level] * [0, 0, 0.75, 0.9, 1, 1.1, 1.2][q.nRun], km = q.km || KM[q.goal];
    const need = km ? pred(q.v5, km, q.dplus, q.disc === 'trail') / 60 : 0, bestL = Math.max(...q.days.map(k => lim(q, k))), Lcap = Math.min(bestL, L0, need ? Math.max(40, need * (km > 40 ? 0.68 : km > 18 ? 0.85 : 1.25)) : L0) * (q.level === 0 ? 0.85 : 1);
    const share = [0, 0, 0.62, 0.5, 0.42, 0.36, 0.33][q.nRun] + (km >= 40 ? 0.07 : km >= 18 ? 0.03 : 0), g = q.sens.length ? 1.06 : q.level === 0 ? 1.09 : 1.08;
    let V = st.vol >= 40 ? Math.min(st.vol * 1.05, base * 2.2) : base, L = st.long >= 25 ? Math.min(st.long, V * 0.62) : V * share; if (st.last > 21 && st.total) V = Math.max(base * 0.7, V * 0.7);
    if (prev) { V = prev.V; L = prev.L; } V = Math.min(Math.max(V, q.nRun * 20), Math.max(peak, q.nRun * 20)); const out = []; let top = V, first = true;
    for (let w = from; w <= F.ph.length; w++) { const p = F.ph[w - 1], k = w - F.core; let v, l;
      if (p === 4) { v = top * 0.35; l = 30; } else if (p === 3) { const f = F.tap === 3 ? [0.78, 0.6, 0.4] : F.tap === 2 ? [0.7, 0.45] : [0.55]; v = top * f[k - 1]; l = L * (f[k - 1] - 0.08); }
      else if (F.dl[w - 1] || (q.easyW || []).includes(w)) { v = V * 0.7; l = L * 0.72; } else { const aw = q.absW || [], back = aw[w - 2] >= 4 || (aw[w - 1] >= 4 && !first); if (back) { V *= aw[w - 1] >= 4 ? 1 : 0.88; L *= aw[w - 1] >= 4 ? 1 : 0.88; } else if (!first) { V = Math.min(peak, Math.max(V * g, V + 5)); L = Math.min(Lcap, L + cl(L * 0.12, 5, 15)); } first = false; L = Math.min(L, V * share, Lcap); v = V; l = L; top = Math.max(top, V); }
      out.push({ v: Math.max(q.nRun * 18, v), l: Math.max(25, r5(l)), V, L }); }
    return { list: out, peak: Math.round(peak), Lcap: Math.round(Lcap), need: Math.round(need) };
  }
  const lim = (q, k) => k >= 5 ? q.maxWe : q.maxMin;

  // --- placement dans la semaine : on essaie toutes les combinaisons et on garde la meilleure ---
  function place(q, runs, mus, bikes, isDl) {
    const fix = q.other.filter(o => o.k != null), D = q.days, n = Math.min(runs.length, D.length); let best = null, bs = -1e9; const at = Array(7).fill(null), hard = t => t === 'q' || t === 'long' || t === 'b2b' || t === 'race';
    const near = (k, f) => f(at[(k + 6) % 7]) || f(at[(k + 1) % 7]);
    const go = j => { if (j === n) { let s = 0; for (let k = 0; k < 7; k++) { const t = at[k]; if (!t) continue; if (t === 'long') s += k === q.longDay ? 14 : k >= 5 ? 5 : 0; if (t === 'long' && lim(q, k) < q.longNeed) s -= 6; if (t === 'q') { if (near(k, x => x === 'long' || x === 'q')) s -= 8; if (fix.some(o => o.k === k)) s -= 3; } if (t === 'b2b') s += at[(k + 6) % 7] === 'long' ? 12 : -4; if (at[(k + 1) % 7]) s -= q.level === 0 ? 4 : t !== 'b2b' && at[(k + 1) % 7] !== 'b2b' ? 1 : 0; if (fix.some(o => o.k === k)) s -= 2; } s -= at[0] ? 0 : 0.1; if (s > bs) { bs = s; best = at.slice(); } return; }
      const seen = new Set(); for (const k of D) if (!at[k]) { at[k] = runs[j]; go(j + 1); at[k] = null; } };
    go(0); const R = best || at, use = R.map(() => ({ m: null, b: null }));
    let mb = null, ms = -1e9; const cur = [];
    const mgo = j => { if (j === mus.length) { let s = 0; cur.forEach((k, i) => { const legs = mus[i].legs, nx = R[(k + 1) % 7]; if (q.musDays && q.musDays.length) s += q.musDays.includes(k) ? 6 : -6; if (legs) { if (nx === 'long' || nx === 'q') s -= 8; if (R[k] === 'long') s -= 7; if (R[k] === 'q') s += 0.5; if (R[(k + 6) % 7] === 'long') s -= 1; } else if (R[k] === 'long') s -= 3; s += !R[k] ? 3 : R[k] === 'easy' ? 1 : 0; if (fix.some(o => o.k === k)) s -= 4; if (q.no.includes(k)) s -= 9; cur.forEach((k2, i2) => { if (i2 > i) { const g = Math.min((k2 - k + 7) % 7, (k - k2 + 7) % 7); if (g === 0) s -= 60; if (g === 1 && legs === mus[i2].legs) s -= 4; } }); }); let free = 0; for (let k = 0; k < 7; k++) if (!R[k] && !cur.includes(k) && !fix.some(o => o.k === k)) free++; s += free ? 5 : 0; if (s > ms) { ms = s; mb = cur.slice(); } return; }
      for (let k = 0; k < 7; k++) { cur.push(k); mgo(j + 1); cur.pop(); } };
    if (mus.length) { mgo(0); mb.forEach((k, i) => { use[k].m = mus[i]; }); }
    for (let j = 0; j < bikes; j++) { let k0 = null, v0 = -1e9; for (let k = 0; k < 7; k++) { if (R[k] || use[k].b || q.no.includes(k)) continue; const v = (use[k].m ? -5 : 2) + (fix.some(o => o.k === k) ? -4 : 0) + (R[(k + 6) % 7] === 'long' ? 2 : 0) + (R[(k + 1) % 7] === 'long' ? -1 : 0); if (v > v0) { v0 = v; k0 = k; } } if (k0 != null) use[k0].b = j; }
    return { R, use };
  }

  // --- muscu : gabarits de l'app, filtrés selon le matériel et les zones sensibles ---
  const EQ = { bulgare: 'bd', stepup: 'bd', dc: 'bd', dm: 'bd', curl: 'd', triceps: 'd', sdl1: 'd', squat_exc: '', squat: 'd', stepdown: '', fente_rev: '', mollet_t: '', mollet_f: '', thrust: 'b', rowing: 'd', tibial: '', copen: 'b', sdlr: 'd', fentes: 'd', laterales: 'd', curl_isch: '', mollet_d: '', tirage: 'e', pallof: 'e', farmer: 'd', eversion: 'e', ischio_el: '', pompes: '', saut_marche: '' };
  const SUB = { bulgare: 'fente_rev', stepup: 'stepdown', dc: 'pompes', dm: 'pompes', curl: 'tirage', triceps: 'pompes', sdl1: 'pont1', squat: 'squat_exc', thrust: 'pont1', rowing: 'tirage', copen: 'lateral', sdlr: 'pont1', fentes: 'fente_rev', laterales: 'tirage', tirage: 'rowing', pallof: 'deadbug', farmer: 'lateral', eversion: 'equilibre' };
  const BAN = { genou: { bulgare: 'thrust', squat: 'sdlr', stepup: 'pont1', stepdown: 'pont1', squat_exc: 'pont1', fentes: 'sdlr', sqjump: null, fsaut: null, saut_marche: null }, dos: { sdlr: 'pont1', squat: 'bulgare', rowing: 'tirage', farmer: 'planche' }, mollet: { pogo: null, askip: null, fsaut: null, sqjump: null, skater: null, saut_marche: null }, tibia: { pogo: null, sqjump: null, fsaut: null }, cheville: { skater: null, saut_marche: null, fsaut: null }, hanche: { copen: 'deadbug', bulgare: 'pont1' } };
  function musKinds(q, ph, dl) {
    if (!q.mus) return []; const J = q.disc === 'route' ? 'jroute' : 'jtrail', masse = ['jforce', 'haut', 'haut2', J], run = [J, 'haut', 'jforce', 'haut2'], prev = [J, 'core', 'cheville', 'mobi']; let L = (q.aim === 'masse' ? (q.mus === 1 ? ['haut'] : masse) : q.aim === 'prev' ? prev : run).slice(0, q.mus);
    if (q.disc === 'trail' && (ph === 1 || ph === 2) && q.mus >= 3 && !q.sens.includes('genou') && q.aim !== 'masse') L[L.length - 1] = 'desc'; if (ph === 3) L = L.slice(0, Math.min(2, L.length)).map((x, j) => j ? 'mobi' : q.aim === 'masse' ? 'haut' : 'core'); if (ph === 4) L = ['mobi'];
    return L.map(id => ({ id, legs: /^j|desc/.test(id) }));
  }
  function musBuild(q, id, ph, dl, wIn) {
    const S = MSESS.find(x => x.id === id); if (!S) return null; const eq = { d: q.db, b: q.banc, e: q.elas }, ok = x => MX[x] && [...(EQ[x] || '')].every(c => eq[c]), out = [], P = ph === 3 ? 'taper' : ph === 4 ? 'apres' : q.aim === 'masse' ? (wIn % 12 < 8 ? 'base' : 'force') : ['base', 'force', 'puiss'][ph], nMax = Math.max(3, Math.round((q.musMin - 5) / 7));
    for (const it of S.items) { let x = it[0]; for (const s of q.sens) if (BAN[s] && x in BAN[s]) x = BAN[s][x]; if (x && !ok(x)) x = ok(SUB[x]) ? SUB[x] : ok(SUB[SUB[x]]) ? SUB[SUB[x]] : null; if (!x || !MX[x] || out.some(o => o.id === x)) continue;
      const tm = MX[x].t === 'time', k = tm ? (it[1] === 'plyoT' ? 'plyoT' : 'tps') : ['tps', 'plyoT'].includes(it[1]) ? 'acc' : it[1], p = musPresc([x, k, it[2] || 30], P); let sets = p.sets; if (dl && sets > 2) sets--; else if (!dl && ph < 3 && k === 'force' && wIn % 4 === 3) sets = Math.min(5, sets + 1); if (k === 'acc' && q.level === 0 && sets > 2) sets = 2; out.push({ id: x, sets, reps: String(p.reps), rest: p.rest, note: p.note || '' }); if (out.length > nMax) break; }
    return out.length >= 2 ? { nm: S.nm, items: out, why: S.why } : null;
  }

  // --- vélo ---
  function bikeBuild(j, ph, dl, w, max) { const L = typeof BKW !== 'undefined' ? BKW : [], id = dl || ph === 4 ? 'bk-recup' : ph === 3 ? 'bk-recup' : j % 2 ? 'bk-endu45' : [['bk-endu45', 'bk-velo'], ['bk-force', 'bk-tempo'], ['bk-sweet', 'bk-cote']][ph][w % 2]; const W = L.find(x => x.id === id && sum(x.segs.map(s => s.d)) / 60 <= max + 5) || L.find(x => x.id === 'bk-recup'); return W ? { t: W.name, why: W.why, bk: W.segs.map(s => ({ d: s.d, p: +s.p.toFixed(2), c: s.c, i: s.i || 0, n: s.n })) } : null; }

  const RW = [[1, 2], [1.5, 1.5], [2, 1.5], [3, 1.5], [4, 1], [6, 1], [8, 1], [12, 1], [15, 1], [30, 0]];
  const REPOS = () => ({ type: 'repos', title: 'Repos', detail: '' });
  // demande + forme → plan complet. prev : semaines déjà vécues (elles ne changent pas), from : première semaine recalculée
  function build(q0, st, o = {}) {
    const q = clean(q0, st), start = Date.parse(o.start || Coach.mondayISO(new Date())), from = o.from || 1, today = o.today ?? Math.floor((Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) - start) / DAY);
    if (q.date) { const j = Math.round((Date.parse(q.date) - start) / DAY); if (!(j >= 0)) q.date = null; else if (j >= 280) { q.date = null; q.weeks = 24; q.far = true; } } // objectif à plus de 40 semaines : on bâtit d'abord 24 semaines de base
    const gd = q.date ? Math.round((Date.parse(q.date) - start) / DAY) : null, N = gd != null ? cl(Math.floor(gd / 7) + 1, 1, 40) : q.weeks, race = gd != null && KM[q.goal] > 0, F = frame(q, N, gd, race), _a = (q.absW = F.ph.map((_, i) => Array.from({ length: 7 }, (_, k) => new Date(start + (i * 7 + k) * DAY).toISOString().slice(0, 10)).filter(d => q.abs.some(a => d >= a.a && d <= a.b)).length)), VV = volumes(q, st, F, from, o.prev), weeks = [], gen = [];
    const used = {}, hist = o.used || {}; let vMax = 0; const  _ = Object.assign(used, hist); let qi = 0; const rwN = q.goal === 'debut' ? F.core : q.level === 0 ? Math.min(8, Math.ceil(F.core * 0.5)) : 0, rw0 = st.long >= 30 && st.n >= 2 ? 6 : st.long >= 20 ? 3 : 0, tr = q.disc === 'trail', MI = Math.max(0, machineMaxI());
    const nq = (ph, dl, V) => q.goal === 'debut' || (q.level === 0 && ph === 0) ? 0 : ph === 4 ? 0 : q.nRun <= 3 || q.level <= 1 || dl || ph === 3 || V < 165 || (ph === 0 && q.level < 3) ? 1 : 2; // deux séances dures seulement quand le volume les porte
    const pickQ = (fam, w, max, prog) => { // la séance la moins récente de la famille ; chaque retour ajoute des répétitions
      const no = new Set(q.sens.flatMap(s => SENS_NO[s] || [])), L = FAM[fam].filter(id => !no.has(id) && !(q.level < 2 && /beast|jerk|escal/.test(id)) && !(MI < 8 && /grimpe|hike$/.test(id))); let best = null;
      for (const id of L.sort((a, b) => (used[a]?.w || 0) - (used[b]?.w || 0))) { const T = libDef(id); if (!T) continue; const u = used[id]?.n || 0; let n = Math.min(T.n[2], Math.round(T.n[1] + (T.n[2] - T.n[1]) * cl(prog * (q.level >= 2 ? 0.75 : 0.5) + u * 0.12, 0, 1))), b = libBuild(id, n); while (b && segMin(b.segs) > max && n > T.n[1]) b = libBuild(id, --n); if (b && segMin(b.segs) <= max) { best = { k: 'lib', id, n: b.n }; break; } }
      if (best) { used[best.id] = { w, n: (used[best.id]?.n || 0) + 1 }; return best; } const f = { force: 'cote', puiss: 'cote' }[fam] || fam; if (q.sens.includes('mollet') && /cote|marche/.test(f)) return { k: 'court', f: 'seuil', m: max }; return { k: 'court', f, m: max }; };
    for (let w = from; w <= F.ph.length; w++) {
      const ph = F.ph[w - 1], dl = F.dl[w - 1] || (q.easyW || []).includes(w), V = VV.list[w - from], dA = [], abs = k => { const d = new Date(start + ((w - 1) * 7 + k) * DAY).toISOString().slice(0, 10); return q.abs.some(a => d >= a.a && d <= a.b); };
      const rk = race && w === N ? gd % 7 : -1, nR = ph === 4 ? Math.min(2, q.nRun) : q.nRun, Q = nq(ph, dl, V.v), ultra = /ultra|route50/.test(q.goal) && nR >= 4 && ph < 3 && ph > 0 && !dl;
      const kinds = rk >= 0 ? ['q', ...Array(Math.max(0, Math.min(2, nR - 2))).fill('easy')] : ['long', ...Array(Math.min(Q, nR - 1)).fill('q'), ...(ultra ? ['b2b'] : [])]; while (kinds.length < nR && rk < 0) kinds.push('easy');
      q.longNeed = V.l; const mus = musKinds(q, ph, dl), pl = place(rk >= 0 ? { ...q, days: q.days.filter(k => k < rk - 1) } : q, kinds, rk >= 0 ? [] : mus, rk >= 0 ? 0 : q.bike);
      const prog = cl((w - 1) / Math.max(1, F.core - 1), 0, 1), Ld = pl.R.indexOf('long'), L = Ld >= 0 ? Math.min(V.l, lim(q, Ld)) : 0, fams = ORD[q.goal] ? ORD[q.goal][Math.min(ph, 2)] : tr ? [['marche', 'puiss'], ['cote', 'vallon'], ['montee', 'vallon']][Math.min(ph, 2)] : [['force', 'seuil'], ['vma', 'seuil'], ['seuil', 'vma']][Math.min(ph, 2)];
      if (ph < 3 && !dl && vMax) V.v = Math.min(V.v, vMax * 1.12 + 10);
      if (ph === 3 && vMax) V.v = Math.min(V.v, vMax * (F.tap === 3 ? [0.78, 0.6, 0.4] : F.tap === 2 ? [0.7, 0.45] : [0.55])[w - F.core - 1]);
      const spec = Array(7).fill(null); let left = V.v - L;
      const rw = w <= rwN ? RW[cl(rw0 + Math.floor((w - 1) / Math.max(1, rwN - 1) * (RW.length - 1 - rw0)) - (dl ? 1 : 0), 0, RW.length - 1)] : null;
      pl.R.forEach((t, k) => { if (t !== 'q') return; const mx = Math.min(lim(q, k), dl || ph === 3 ? 45 : 95, Math.max(30, V.v * (nR <= 2 ? 0.55 : Q > 1 ? 0.27 : 0.36)));
        if (rw) spec[k] = { sp: { k: 'rw', r: rw[0], w: rw[1], m: Math.min(mx, r5(24 + 8 * prog)) }, ti: 'Course-marche', ty: 'facile', wy: 'Alterner course et marche fait durer l\'effort sans te brûler.' };
        else if (q.goal === 'marche') spec[k] = { sp: { k: 'walk', q: 1, g: Math.min(MI, 6 + ph * 2), m: Math.min(mx, 50) }, ti: 'Marche en montées', ty: 'dplus', wy: 'La pente fait travailler le cœur et les fessiers sans impact.' };
        else if (ph === 3 || rk >= 0) { const b = w === N || mx < 40 ? null : pickQ(fams[0], w, mx, 0.1); spec[k] = b ? { sp: b, f: fams[0] } : { sp: mx >= 40 && !q.sens.length ? { k: 'lib', id: tr ? 't-strides' : 'r-strides', n: 4 } : { k: 'easy', m: Math.min(mx, 30), tr }, ti: 'Rappel de vitesse', ty: 'facile', wy: 'Un peu de vitesse, peu de volume : tu arrives frais et vif.' }; }
        else if (dl) { const test = q.level >= 1 && !q.sens.length && Math.floor(w / 4) % 2 === 1 && mx >= 32 && q.goal !== 'forme'; spec[k] = test ? { sp: { k: 'test' }, ti: 'Test de 12 minutes', ty: 'interval', wy: 'Semaine allégée : le bon moment pour mesurer ta forme. Tes allures se recalent toutes seules après.' } : { sp: mx >= 40 ? { k: 'lib', id: tr ? 't-strides' : 'r-strides', n: 5 } : { k: 'easy', m: mx, tr }, ti: 'Footing et lignes droites', ty: 'facile', wy: 'Semaine allégée : c\'est au repos que le corps devient plus fort.' }; }
        else { const f = fams[qi++ % fams.length], s = pickQ(f, w, mx, prog); spec[k] = { sp: s, f }; }
        left -= segMin(mk(spec[k].sp).segs); });
      const E = pl.R.map((t, k) => t === 'easy' || t === 'b2b' ? k : -1).filter(k => k >= 0), eM = E.length ? cl(left / E.length, 20, Math.min(rk >= 0 ? 30 : ph === 3 ? 50 : 75, Math.max(30, L ? L * 0.8 : 45))) : 0;
      pl.R.forEach((t, k) => { if (t === 'long') { const m = Math.max(Math.min(25, lim(q, k)), r5(L)); let s = null;
          if (rw) { spec[k] = { sp: { k: 'rw', r: rw[0], w: rw[1], m: Math.min(L, lim(q, k), r5(26 + 14 * prog)) }, ti: 'Sortie la plus longue', ty: 'longue', wy: 'La sortie qui bâtit ton endurance : l\'allure compte peu, la durée compte beaucoup.' }; return; }
          if (q.goal === 'marche') { spec[k] = { sp: { k: 'walk', g: Math.min(MI, 5 + ph * 2), m }, ti: 'Longue marche en pente', ty: 'longue', wy: 'La plus longue de ta semaine : c\'est elle qui bâtit l\'endurance.' }; return; }
          const c = dl || ph === 3 || ph === 4 ? null : tr ? (/ultra/.test(q.goal) && m >= 120 ? (w % 2 ? 't-ultra' : 't-rhlong') : ph === 2 && w % 2 && m >= 50 && m <= 120 ? 't-fastfin' : ph >= 1 && m >= 60 && w % 3 === 0 && MI >= 8 ? 't-rhlong' : null) : q.goal === 'route50' && m >= 90 ? (w % 2 ? 'r-rwlong' : 'r-mplong') : ph === 2 && w % 2 && m >= 60 && /10k|semi|marathon/.test(q.goal) ? 'r-mplong' : ph === 1 && m >= 50 && w % 3 === 0 ? 'r-prog' : null;
          if (c) { s = { k: 'lib', id: c, n: m }; spec[k] = { sp: s, ty: 'longue' }; } else spec[k] = { sp: { k: 'long', m, tr, v: w % 6, g: q.sens.includes('mollet') ? 0.4 : [0.6, 0.85, 1, 0.5, 0.3][ph] * (q.dplus && q.km ? cl(q.dplus / q.km / 35, 0.6, 1.3) : 1), pr: ph === 2 ? 1 : 0 }, ti: 'Sortie longue', ty: 'longue', wy: dl ? 'Plus courte cette semaine : on récupère.' : 'La séance la plus importante de ta semaine. Reste à une allure où tu peux parler.' }; }
        else if (t === 'easy' || t === 'b2b') { const m = Math.max(20, r5(Math.min(t === 'b2b' ? Math.max(40, L * 0.55) : eM, lim(q, k)))); spec[k] = rw ? { sp: { k: 'rw', r: rw[0], w: rw[1], m: Math.min(m, 30) }, ti: 'Course-marche', ty: 'facile', wy: 'Garde une allure où tu peux parler.' } : q.goal === 'marche' ? { sp: { k: 'walk', g: Math.min(MI, 4), m }, ti: 'Marche active', ty: 'facile', wy: 'Une marche soutenue, sans t\'essouffler.' } : t === 'b2b' ? { sp: { k: 'easy', m, tr, v: w % 6 }, ti: 'Dos à dos', ty: 'longue', wy: 'Le lendemain de ta sortie longue : tes jambes apprennent à avancer fatiguées.' } : { sp: { k: 'easy', m, tr: tr && !q.sens.includes('mollet'), v: (w + k) % 6 }, ti: 'Course facile', ty: 'facile', wy: 'Facile pour de vrai : c\'est ce qui te permet d\'être fort les jours durs.' }; } });
      for (let k = 0; k < 7; k++) { const idx = (w - 1) * 7 + k, S = spec[k], U = pl.use[k], ot = q.other.filter(o2 => o2.k === k); let d = REPOS();
        if (rk === k) d = { type: 'autre', title: 'Jour de ta course', detail: q.goalNm, why: 'Pars doucement, garde de l\'énergie pour la fin, et profite.' };
        else if (rk >= 0 && k > rk) d = REPOS(); else if (rk >= 0 && k === rk - 1) d = { type: 'repos', title: 'Repos avant la course', detail: '' };
        else if (gd != null && idx > gd && ph !== 4) d = REPOS();
        else if (abs(k)) d = { type: 'repos', title: 'Absent', detail: '' };
        else if (idx < today && o.skipPast) d = REPOS();
        else { if (S) d = day(S); const M = U.m && musBuild(q, U.m.id, ph, dl, w); if (M) { if (S) { d.mus = M.items; d.mnm = M.nm; } else d = { type: 'muscu', title: M.nm, detail: M.items.length + ' exercices', why: M.why, mus: M.items }; }
          if (!S && !M && U.b != null) { const B = bikeBuild(U.b, ph, dl, w, lim(q, k)); if (B) d = { type: 'velo', title: B.t, detail: '', why: B.why, bk: B.bk }; }
          if (ot.length) { if (d.type === 'repos') d = { type: 'autre', title: ot.map(x => x.nm).join(' + '), detail: '' }; else d.plus = ot.map(x => x.nm).join(' + '); } }
        dA.push(d); }
      const mn = Math.round(sum(dA.map(d => d.segs ? sum(d.segs.map(x => x.d)) / 60 : 0))); if (ph < 3) vMax = Math.max(vMax, mn); gen.push({ v: mn, V: Math.round(V.V), L: Math.round(V.L), l: L });
      weeks.push({ phase: dl && ph < 3 ? PHN[ph] + ' · allégée' : PHN[ph], focus: ph === 4 ? 'On récupère : du repos et un peu de mouvement.' : ph === 3 ? 'Moins de volume, un peu de vitesse : tu arrives frais.' : dl ? 'Semaine allégée pour absorber le travail.' : (TXT[fams[0]] && !rw ? TXT[fams[0]] : 'On installe l\'habitude : la régularité avant tout.'), days: dA });
    }
    return { weeks, gen, q, F, VV, used, N: F.ph.length };
  }
  function day(S) { const b = mk(S.sp); return { type: S.ty || b.type || (/cote|marche|montee|vallon/.test(S.sp.f) ? 'dplus' : 'interval'), title: S.ti || b.name || FNM[S.sp.f] || 'Séance', detail: S.ti && b.name && b.name !== S.ti ? b.name : '', why: S.wy || (S.f && TXT[S.f]) || b.why || '', segs: b.segs, sp: S.sp }; }
  // valeurs par défaut et bornes : la demande est toujours utilisable
  function clean(q0, st) {
    const q = { ...q0 }; q.goal = TOP[q.goal] ? q.goal : 'forme'; q.disc = q.disc || Coach.disc({ goal: q.goal }); q.level = cl(q.level ?? 1, 0, 3); if (st && q.level === 0 && st.vol >= 70 && st.long >= 25 && q.goal !== 'debut') q.level = 1; /* l'historique passe avant le niveau déclaré */ q.no = (q.no || []).slice(); q.sens = (q.sens || []).filter(s => SENS[s]); q.abs = q.abs || []; q.other = (q.other || []).map(o => ({ ...o }));
    q.maxMin = cl(q.maxMin || 60, 20, 360); q.maxWe = cl(q.maxWe || q.maxMin, 20, 360); q.weeks = cl(q.weeks || 12, 2, 40); q.km = q.km || KM[q.goal]; q.dplus = q.dplus || (q.disc === 'trail' && q.km ? q.km * 35 : 0);
    let D = (q.days && q.days.length >= 2 ? q.days : [1, 3, 5]).filter(k => !q.no.includes(k)); for (const k of [5, 1, 3, 6, 4, 2, 0]) if (D.length < 2 && !D.includes(k)) D.push(k); q.days = [...new Set(D)].sort((a, b) => a - b);
    q.nRun = cl(q.nRun || q.days.length, 2, Math.min(6, q.days.length)); q.mus = cl(q.mus || 0, 0, 4); q.musMin = cl(q.musMin || 45, 15, 90); q.bike = cl(q.bike || 0, 0, 4);
    if (q.longDay == null || !q.days.includes(q.longDay)) q.longDay = [5, 6, 4, 3, 2, 1, 0].filter(k => q.days.includes(k)).sort((a, b) => lim(q, b) - lim(q, a))[0];
    let nf = [2, 4, 0, 6, 1, 3, 5]; for (const o of q.other) if (o.k == null) { o.k = nf.find(k => !q.days.includes(k) && !q.other.some(x => x.k === k)) ?? nf.find(k => k !== q.longDay && !q.other.some(x => x.k === k)); }
    q.v5 = q.v5 || settings.p.inter / 1.02; q.goalNm = q.goalNm || Coach.GOALS[q.goal].label; return q;
  }

  /* ---------- Est-ce réaliste ? Prévision et avertissements ---------- */
  function outlook(B, st) {
    const q = B.q, out = [], race = KM[q.goal] > 0 && q.goal !== 'debut'; if (!race) return out;
    const p = pred(q.v5, q.km, q.dplus, q.disc === 'trail'), hm = s => fmtTime(Math.round(s / 60) * 60).replace(/:00$/, '').replace(/^(\d+):(\d\d)$/, '$1 h $2').replace(/^(\d+)$/, '$1 min');
    out.push(['ok', `Avec tes allures actuelles, cette distance te prendrait environ ${hm(p)}.`]);
    if (q.target) { const gain = p / q.target - 1, poss = Math.min(0.12, 0.006 * B.F.core * [1.5, 1.2, 0.8, 0.5][q.level]); out.push(gain <= 0 ? ['ok', 'Ton temps visé est déjà à ta portée.'] : gain <= poss ? ['ok', 'Ton temps visé est réaliste si tu suis le plan.'] : gain <= poss * 2 ? ['warn', 'Ton temps visé est ambitieux : vise-le, mais garde un plan B.'] : ['warn', 'Ton temps visé est très loin de ta forme actuelle : prends-le comme un rêve à plus long terme.']); }
    const top = Math.max(...B.gen.map(x => x.l)), need = p / 60; if (top < need * (q.km > 40 ? 0.35 : q.km > 18 ? 0.55 : 0.6)) out.push(['warn', `Ta plus longue sortie sera de ${top} min : c'est court pour cette distance. Allonge la durée permise la fin de semaine si tu peux.`]);
    if (q.date && B.F.core < (q.km > 40 ? 12 : q.km > 18 ? 8 : 4) && st.vol < need) out.push(['warn', 'Le temps est court pour te préparer : vise à finir, pas à faire un temps.']);
    return out;
  }
  function notes(B, st) { // la logique du plan, en phrases courtes
    const q = B.q, n = [], F = B.F; n.push(st.vol >= 40 ? `Tu cours environ ${st.vol} min par semaine en ce moment : le plan part de là.` : 'Tu cours peu en ce moment : le plan commence doucement.');
    const pk = Math.max(...B.gen.map(x => x.v)); n.push(`Il monte jusqu'à environ ${pk} min de course par semaine, avec une semaine allégée régulièrement.`);
    if (F.tap) n.push(F.tap > 1 ? `Les ${F.tap} dernières semaines sont plus légères, pour arriver frais.` : 'La dernière semaine est plus légère, pour arriver frais.'); if (q.mus) n.push(q.aim === 'masse' ? 'La muscu vise la prise de masse : gros mouvements, environ 10 séries par muscle.' : 'La muscu soutient ta course et reste loin de tes séances dures.');
    if (q.sens.length) n.push('Zone sensible : les séances et exercices qui la sollicitent le plus sont retirés. Si la douleur dure, consulte un professionnel.'); if (q.abs.length) n.push('Tes absences sont prévues : on repart plus doucement au retour.'); return n;
  }

  /* ================= 4. Ajuster ================= */
  function review(P, w, h, doneMap, ml) { // bilan de la semaine w : chiffres, phrases et consigne pour la suite
    const s0 = Date.parse(P.start) + (w - 1) * WEEK, off = new Date().getTimezoneOffset() * 6e4, inW = x => { const t = Date.parse(x.date) - off; return t >= s0 && t < s0 + WEEK; }, H = h.filter(x => inW(x) && !x.bike && x.sec > 240), W = P.weeks[w - 1], plan = W.days.map((d, k) => [d, k]).filter(([d]) => d.segs);
    const pm = sum(plan.map(([d]) => sum(d.segs.map(x => x.d)))) / 60, am = sum(H.map(x => x.sec)) / 60, nd = plan.filter(([d, k]) => doneMap['ai-' + P.id + '-' + w + '-' + k]).length, ad = pm ? am / pm : 1, F = H.filter(x => x.feel != null), feel = F.length >= 2 ? sum(F.map(x => x.feel)) / F.length : null, races = H.filter(x => x.rank).length, away = W.days.filter(d => d.title === 'Absent').length;
    const lg = plan.find(([d]) => d.type === 'longue'), lgOk = !lg || H.some(x => x.sec >= sum(lg[0].segs.map(s => s.d)) * 0.8), pmus = W.days.filter(d => d.mus).length, amus = (ml || []).filter(inW).length, L = [];
    L.push(`Tu as couru ${Math.round(am)} min sur les ${Math.round(pm)} prévues, en ${H.length} sorties.`); let act = 'suite', f = 1;
    if (away >= 4) { act = 'retour'; f = 0.85; L.push('Tu étais absent : on repart en douceur.'); }
    else if (ad < 0.35) { act = 'reprise'; f = 0.75; L.push('Presque pas de course cette semaine. Ça arrive : on reprend plus bas, sans rattraper.'); }
    else if (feel != null && feel >= 2.2) { act = 'fatigue'; f = 0.88; L.push('Tes séances t\'ont paru dures : la prochaine semaine est plus légère.'); }
    else if (ad < 0.7) { act = 'hold'; f = 0.95; L.push('Une partie a sauté : on garde le même volume avant de monter.'); }
    else if (ad > 1.35) { act = 'trop'; f = 1; L.push('Tu as fait nettement plus que prévu : on ne monte pas cette semaine, pour éviter la blessure.'); }
    else if (feel != null && feel <= 0.5 && ad >= 0.9) { act = 'plus'; f = 1.05; L.push('Tout t\'a semblé facile : on monte un peu plus vite.'); }
    else L.push('Belle régularité : le plan continue de monter comme prévu.');
    if (!lgOk && act !== 'reprise' && act !== 'retour') L.push('Ta sortie longue a manqué : garde-la en priorité cette semaine.'); if (races >= 2) L.push('Tes courses comptent comme des séances dures : garde les autres sorties faciles.'); if (pmus && amus >= pmus) L.push('Muscu : tout est fait, bravo.'); else if (pmus && amus < pmus) L.push(`Muscu : ${amus} sur ${pmus}.`);
    return { w, pm: Math.round(pm), am: Math.round(am), ad: +ad.toFixed(2), feel, act, f, lines: L, nd, n: plan.length };
  }
  // recalcule la fin du plan à partir de la semaine cw ; les jours passés ou faits de cette semaine restent tels quels
  function adjust(P, st, doneMap, o) {
    const cw = o.cw, G = P.gen || [], pg = G[Math.max(0, cw - 2)] || { V: st.vol || 60, L: st.long || 30 }, q = { ...P.req, ...(o.req || {}) }; let V = pg.V, L = pg.L;
    if (o.rv) { const f = o.rv.f; V *= f; L *= Math.min(1, f + 0.05); if (o.rv.act === 'reprise') V = Math.max(V * 0.9, o.rv.am * 1.1); if (o.rv.act === 'fatigue') q.easyW = [...(q.easyW || []).filter(x => x >= cw), cw]; if (o.rv.act === 'plus') q.push = Math.min(1.25, (q.push || 1) * 1.04); }
    if (o.rv) { const a = o.rv.act, best = Math.max(0, ...G.slice(0, cw - 1).map(x => x.v)); if (a === 'suite' || a === 'plus') V = Math.max(V, o.rv.pm ? Math.min(o.rv.am, o.rv.pm * 1.1) * (P.weeks[cw - 2].phase.includes('allégée') ? 1 : 0.97) : 0); if (a === 'trop') V = Math.max(V, o.rv.am * 0.75); if (a === 'reprise' || a === 'retour') V = Math.max(V, best * 0.55); L = Math.max(L, V * 0.25); } // on repart de ce qui est fait pour vrai
    if (o.f) { V *= o.f; L *= o.f; } if (!o.rv || o.rv.act === 'suite' || o.rv.act === 'plus') { const best = Math.max(0, ...G.slice(0, cw - 1).map(x => x.v)), up = o.rv && V < best * 0.85 ? 1.12 : 1.08; V *= up; L *= up; } // plus vite pour retrouver un volume déjà tenu
    const used = {}; P.weeks.slice(0, cw - 1).forEach((W, i) => W.days.forEach(d => { if (d.sp && d.sp.k === 'lib') used[d.sp.id] = { w: i + 1, n: (used[d.sp.id]?.n || 0) + 1 }; }));
    const B = build(q, st, { start: P.start, from: cw, prev: { V, L }, used }), keep = P.weeks[cw - 1], t = o.today; if (keep) B.weeks[0].days = B.weeks[0].days.map((d, k) => (k < t || doneMap['ai-' + P.id + '-' + cw + '-' + k]) && keep.days[k] ? keep.days[k] : d);
    return { ...P, req: q, weeks: P.weeks.slice(0, cw - 1).concat(B.weeks), gen: G.slice(0, cw - 1).concat(B.gen), adjusted: new Date().toISOString(), adjW: cw, pSig: pSig() };
  }
  const pSig = () => Object.values(settings.p).map(v => (+v).toFixed(2)).join() + '|' + machineMaxI() + '|' + tmLim().maxS;
  function retime(P, doneMap, cw) { P.weeks.forEach((W, i) => { if (i + 1 >= cw) W.days.forEach((d, k) => { if (d.sp && d.segs && !doneMap['ai-' + P.id + '-' + (i + 1) + '-' + k]) { const b = mk(d.sp); if (b) d.segs = b.segs; } }); }); P.pSig = pSig(); return P; } // allures ou tapis changés : mêmes séances, nouvelles vitesses
  return { read, measure, build, clean, outlook, notes, review, adjust, retime, pSig, mk, goalOf, pred, KM, SENS };
})();
