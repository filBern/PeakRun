/* PeakRun · Parcours, constructeurs de séances et programme de base */
/* Programme TrailQuest */
// Programme TrailQuest (plan trail de 37 semaines) traduit en séances de tapis.
const Program = (() => {
  /* ---------- Données du plan ---------- */
  const B = [
    ["4","25","55 min, facile","20 min @ 8%","8 x 30 s en côte ou plat, récup complète",""],
    ["5","28","60 min, facile","25 min @ 8-9%","6 x 400 m (RPE 7)",""],
    ["6","30","65 min, facile","25 min @ 9%","8 x 400 m (RPE 7)",""],
    ["7","20","45 min, très facile","15 min facile","Fartlek libre, léger","allegee"],
    ["8","30","70 min, facile","30 min @ 9%","8 x 400 m (RPE 7-8)",""],
    ["9","33","75 min, facile","30 min @ 9-10%","5 x 600 m (RPE 7-8)",""],
    ["10","36","80 min, facile","35 min @ 10%","6 x 600 m (RPE 7-8)",""],
    ["11","24","55 min, très facile","20 min facile","Fartlek libre, léger","allegee"],
    ["12","35","85 min, facile","35 min @ 10%","5 x 800 m (RPE 8)",""],
    ["13","38","90 min, facile","40 min @ 10-11%","6 x 800 m (RPE 8)",""],
    ["14","42","95 min, facile","40 min @ 11%","4 x 1000 m (RPE 8)",""],
    ["15","28","60 min, très facile","25 min facile","Fartlek libre, léger","allegee"],
    ["16","40","100 min, facile","40 min @ 10-12%","8 x 20 s sprint côte",""],
    ["17","44","105 min, facile","45 min @ 11-12%","10 x 25 s sprint côte",""],
    ["18","47","110 min + 15 min soutenu","45 min @ 12%","4 x 6 min seuil (RPE 7)",""],
    ["19","30","70 min, facile","25 min facile","Fartlek libre, léger","allegee"],
    ["20","45","115 min, +20 min soutenu","50 min @ 12%","3 x 10 min seuil (RPE 7)",""],
    ["21","48","120 min, terrain vallonné","50 min, répétitions 6x3 min @ 12%","6 x 3 min côte (RPE 8)",""],
    ["22","52","130 min, terrain vallonné","55 min, répétitions 8x3 min","8 x 3 min côte (RPE 8)",""],
    ["23","32","75 min, facile","30 min facile","Fartlek libre, léger","allegee"],
    ["24","50","135 min + 25 min allure course","55 min, spécifique","Tempo tapis 25 min (RPE 7)",""],
    ["25","54","145 min (2h25), terrain vallonné","60 min, spécifique","Tempo 30 min (RPE 7)",""],
    ["26","57","150 min (2h30), simulation terrain","60 min, simulation de montée","Intervalles simulation course",""],
    ["27","35","80 min, facile","30 min facile","Fartlek libre, léger","allegee"],
    ["28","55","155 min (2h35) — pic, D+ maximal","55 min, spécifique (~500-600 m)","5 x 3 min haute intensité",""],
    ["29","50","120 min, modérée","45 min, spécifique","Efforts à l'allure course",""],
    ["30","45","100 min, modérée","40 min","6 x 2 min vif, récup complète",""],
    ["31","32","70 min, facile","25 min facile","Fartlek libre, léger","allegee"],
    ["32","42","90 min, terrain si possible","35 min, terrain spécifique","Efforts à l'allure course",""],
    ["33","38","80 min, modérée","30 min","Courtes accélérations vives",""],
    ["34","30","60 min + lignes droites","20 min, léger","Quelques accélérations de 20 s",""],
    ["35","20","40 min très facile + lignes droites","Optionnel, léger","Aucun — juste des lignes droites",""]
  ];
  const WEEK = {};
  B.forEach(r => WEEK[+r[0]] = { vol: +r[1], longue: r[2], dplus: r[3], interval: r[4], deload: r[5] === 'allegee' });
  const PHASE_A = {
    lundi: { type: 'repos', title: 'Repos complet', detail: '' },
    mardi: { type: 'facile', title: 'Course facile', detail: '25-30 min, terrain plat' },
    mercredi: { type: 'muscu', title: 'Muscu légère', detail: 'Mobilité / activation, 25 min' },
    jeudi: { type: 'facile', title: 'Course facile ou vélo', detail: '30 min' },
    vendredi: { type: 'velo', title: 'Vélo / activité libre', detail: '30-45 min' },
    samedi: { type: 'longue', title: 'Sortie plaisir', detail: '45-60 min' },
    dimanche: { type: 'repos', title: 'Repos ou activité libre', detail: '' }
  };
  const TAPER = {
    36: { lundi: { type: 'repos', title: 'Repos complet', detail: '' }, mardi: { type: 'dplus', title: 'D+ léger', detail: '20 min @ 8%' },
      mercredi: { type: 'muscu', title: 'Muscu très légère', detail: '20 min' }, jeudi: { type: 'interval', title: 'Intervalles courts', detail: '6 x 1 min vif, récup complète' },
      vendredi: { type: 'velo', title: 'Vélo facile', detail: '20-30 min, ou repos' }, samedi: { type: 'longue', title: 'Sortie modérée', detail: '45-50 min facile + 3-4 accélérations' },
      dimanche: { type: 'repos', title: 'Repos ou mobilité', detail: 'Légère' } },
    37: { lundi: { type: 'repos', title: 'Repos complet', detail: '' }, mardi: { type: 'facile', title: 'Décrassage', detail: '20 min très facile + 3 accélérations' },
      mercredi: { type: 'repos', title: 'Repos', detail: 'ou 15 min très facile' }, jeudi: { type: 'facile', title: 'Décrassage', detail: '15-20 min très facile + 3-4 accélérations' },
      vendredi: { type: 'repos', title: 'Repos complet', detail: 'Prépare ton équipement et ton ravitaillement' },
      samedi: { type: 'facile', title: 'Décrassage', detail: '15-20 min très facile + accélérations' },
      dimanche: { type: 'course', title: 'JOUR DE COURSE', detail: 'Course objectif' } }
  };
  const PHASES = [{ from: 1, to: 3, name: 'Transition active' }, { from: 4, to: 15, name: 'Base hivernale' }, { from: 16, to: 27, name: 'Préparation spécifique' },
    { from: 28, to: 35, name: 'Affûtage et pic' }, { from: 36, to: 37, name: 'Semaine de course' }];
  const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const START = Date.UTC(2026, 8, 7), WEEKS = 37;
  const phaseOf = w => PHASES.find(p => w >= p.from && w <= p.to) || PHASES[PHASES.length - 1];
  function dayPlan(w, k) {
    const key = DAYS[k];
    if (w <= 3) return { ...PHASE_A[key] };
    if (w >= 36) return { ...TAPER[w][key] };
    const d = WEEK[w], dl = d.deload;
    return ({
      lundi: { type: 'repos', title: 'Repos complet', detail: dl ? 'Semaine allégée' : '' },
      mardi: { type: 'dplus', title: 'D+' + (dl ? ' (légère)' : ''), detail: d.dplus },
      mercredi: { type: 'muscu', title: 'Muscu A' + (dl ? ' (légère)' : ''), detail: 'Bas du corps + gainage' },
      jeudi: { type: 'interval', title: 'Intervalles' + (dl ? ' (légère)' : ''), detail: d.interval },
      vendredi: { type: 'velo', title: 'Vélo', detail: dl ? '30 min facile' : '45-60 min, endurance' },
      samedi: { type: 'longue', title: 'Sortie longue', detail: d.longue },
      dimanche: { type: 'muscu', title: 'Muscu B', detail: 'Haut du corps + gainage' }
    })[key];
  }
  const dateOf = (w, k) => new Date(START + ((w - 1) * 7 + k) * 86400000);
  function weekOfDate(d) { const n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - START) / 86400000); return { w: Math.floor(n / 7) + 1, k: ((n % 7) + 7) % 7 }; }

  /* ---------- Sentiers réels (distance et D+ officiels, forme du profil approximative) ---------- */
  const mirror = up => [...up, ...up.slice().reverse().map(([l, g]) => [l, -g])];
  const ROUTES = {
    grinnell: { name: 'Grinnell Glacier Trail', place: 'Glacier National Park, Montana', km: 17.7, dplus: 490, src: 'National Park Service (distance et D+), profil approximatif', cat: 'parc',
      shape: mirror([[1.5, 2, 'Départ, Many Glacier'], [2, 4, 'Bord des lacs'], [2.5, 7, 'Sentier en balcon'], [1.5, 9, 'Vers le glacier'], [1.35, 5, 'Lac au pied du glacier']])
        .map((s, i, a) => i >= a.length / 2 ? [s[0], s[1], i === a.length / 2 ? 'Retour vers la vallée' : undefined] : s) },
    angels: { name: 'Angels Landing', place: 'Zion National Park, Utah', km: 8.7, dplus: 450, src: 'National Park Service (distance et D+), profil approximatif', cat: 'parc',
      shape: mirror([[1, 2, 'Départ, The Grotto'], [1.2, 9, 'West Rim Trail'], [0.8, 12, 'Lacets serrés'], [0.5, 10, 'Arête finale']])
        .map((s, i, a) => i >= a.length / 2 ? [s[0], s[1], i === a.length / 2 ? 'Descente' : undefined] : s) },
    table: { name: 'Platteklip Gorge', place: 'Table Mountain National Park, Le Cap', km: 6, dplus: 700, src: 'SANParks (distance et D+), profil approximatif', cat: 'parc',
      shape: mirror([[0.5, 8, 'Départ'], [1.5, 20, 'Gorge de Platteklip'], [1, 14, 'Plateau sommital']])
        .map((s, i, a) => i >= a.length / 2 ? [s[0], s[1], i === a.length / 2 ? 'Descente de la gorge' : undefined] : s) },
    takao: { name: 'Mont Takao, sentier 1', place: 'Tokyo, Japon', km: 7.6, dplus: 400, src: 'Profil approximatif', cat: 'parc',
      shape: mirror([[0.8, 6, 'Départ, au pied du mont'], [1.5, 12, 'Montée en forêt'], [1, 9, 'Temple'], [0.5, 5, 'Sommet, 599 m']])
        .map((s, i, a) => i >= a.length / 2 ? [s[0], s[1], i === a.length / 2 ? 'Descente' : undefined] : s) },
    tongariro: { name: 'Tongariro Alpine Crossing', place: 'Parc national de Tongariro, Nouvelle-Zélande', km: 19.4, dplus: 765, dminus: 1125, src: 'Department of Conservation (distance et D+), profil approximatif', cat: 'parc',
      shape: [[3, 3, 'Départ, vallée de Mangatepopo'], [1.5, 6], [1.5, 14, 'Escalier du diable'], [1.5, 2, 'Cratère Sud'], [1, 12, 'Cratère Rouge'], [1.2, -15, 'Lacs Émeraude'], [2, 1, 'Lac Bleu'], [3, -6, 'Longue descente'], [4.7, -5, 'Arrivée']] }
  };
  // Courses officielles du monde : distance et D+ des organisateurs (ou valeurs publiées), forme du profil approximative (sauf Boston, profil réel mille par mille)
  const OFFICIAL = {
    dipsea: { name: 'Dipsea Race', place: 'Mill Valley → Stinson Beach, Californie', km: 11.8, dplus: 670, dminus: 690, src: 'Organisateurs, profil approximatif', cat: 'trail',
      shape: [[1, 10, 'Escaliers de Mill Valley'], [1.2, -6], [2, 8, 'Forêt de séquoias'], [2.2, 9, 'Longue montée'], [2, -5], [2, -10, 'Ravin abrupt'], [1.4, -4, 'Arrivée, Stinson Beach']] },
    bennevis: { name: 'Ben Nevis Race', place: 'Fort William, Écosse', km: 14, dplus: 1340, src: 'Organisateurs, profil approximatif', cat: 'trail',
      shape: mirror([[1, 2, 'Départ, Claggan Park'], [2, 14, 'Sentier du sommet'], [2, 18, 'Lacets'], [2, 15, 'Plateau sommital']])
        .map((s, i, a) => i >= a.length / 2 ? [s[0], s[1], i === a.length / 2 ? 'Descente vers la ville' : undefined] : s) },
    brokenarrow: { name: 'Broken Arrow Skyrace 23K', place: 'Olympic Valley, Californie', km: 23, dplus: 1500, src: 'Organisateurs, profil approximatif', cat: 'trail',
      shape: [[2, 4, 'Départ, Olympic Valley'], [3, 12, 'Première montée'], [2, -8], [2.5, 14, 'Arête'], [3, -10], [3, 9, 'Deuxième sommet'], [3, -11], [2.5, 6], [2, -9, 'Arrivée']] },
    pikes: { name: 'Pikes Peak Ascent', place: 'Manitou Springs, Colorado', km: 21.1, dplus: 2380, dminus: 30, src: 'Organisateurs, profil approximatif', cat: 'trail',
      shape: [[1, 8, 'Départ, Manitou Springs'], [4, 13, 'Lacets du bas'], [6, 9, 'Refuge à mi-parcours'], [1, -1], [5, 11, 'Limite des arbres'], [4, 13, 'Sommet, 4 302 m']] },
    sierre: { name: 'Sierre-Zinal', place: 'Sierre → Zinal, Suisse', km: 31, dplus: 2200, dminus: 800, src: 'Organisateurs, profil approximatif', cat: 'trail',
      shape: [[3, 4, 'Départ, Sierre'], [4, 18, 'Grande montée'], [3, 10, 'Village de montagne'], [6, 2, 'Sentier en balcon'], [3, 5, 'Vue sur les 4 000'], [4, -2], [3, 6], [5, -12, 'Descente vers Zinal']] },
    zegama: { name: 'Zegama-Aizkorri Marathon', place: 'Zegama, Pays basque', km: 42.2, dplus: 2736, src: 'Organisateurs, profil approximatif', cat: 'trail',
      shape: [[4, 6, 'Départ, Zegama'], [4, 12, 'Col d\'Otzaurte'], [3, -8], [4, 10, 'Vers l\'Aratz'], [3, 14, 'Sanctuaire'], [2, 18, 'Sommet de l\'Aizkorri'], [4, -10, 'Arête'], [5, 3, 'Plateau d\'Urbia'], [4, -6], [4, 8], [5, -12, 'Descente vers Zegama']] },
    mtblanc: { name: 'Marathon du Mont-Blanc', place: 'Chamonix, France', km: 42, dplus: 2540, dminus: 1500, src: 'Organisateurs, profil approximatif', cat: 'trail',
      shape: [[6, 2, 'Départ, Chamonix'], [5, 6, 'Fond de vallée'], [4, 10, 'Col'], [5, -8], [4, 14, 'Grande montée'], [4, -12], [5, 4], [5, 10, 'Balcon face au Mont-Blanc'], [4, 6, 'Arrivée en altitude']] },
    jungfrau: { name: 'Jungfrau Marathon', place: 'Interlaken → Kleine Scheidegg, Suisse', km: 42.195, dplus: 1829, dminus: 305, src: 'Organisateurs, profil approximatif', cat: 'trail',
      shape: [[10, 0.5, 'Départ, Interlaken'], [6, 1, 'Bord du lac'], [3, -1], [6, 4, 'Vallée glaciaire'], [2, -2], [4, 12, 'Village de montagne'], [6, 10, 'Moraine'], [5.2, 8, 'Arrivée face aux glaciers']] },
    squamish50: { name: 'Squamish 50 (50 km)', place: 'Squamish, Colombie-Britannique', km: 50, dplus: 2600, src: 'Organisateurs, profil approximatif', cat: 'trail',
      shape: [[5, 3, 'Départ'], [5, 8, 'Sentiers en forêt'], [4, -7], [6, 10, 'Longue montée'], [5, -9], [6, 6], [5, -6], [6, 9, 'Dernière grosse montée'], [5, -10], [3, -3, 'Arrivée']] },
    berlin21: { name: 'Semi-marathon de Berlin', place: 'Berlin, Allemagne', km: 21.1, dplus: 30, src: 'Profil approximatif', cat: 'route',
      shape: [[4, 0.2, 'Départ, Alexanderplatz'], [4, -0.2], [4, 0.3], [4, -0.2], [5.1, 0.1, 'Arrivée']] },
    berlin42: { name: 'Marathon de Berlin', place: 'Berlin, Allemagne', km: 42.195, dplus: 75, src: 'Profil approximatif', cat: 'route',
      shape: [[6, 0.2, 'Départ, Tiergarten'], [6, -0.2], [6, 0.3], [6, -0.2], [6, 0.2], [6, -0.3], [6.2, 0.1, 'Arrivée, porte de Brandebourg']] },
    london42: { name: 'Marathon de Londres', place: 'Greenwich → The Mall, Londres', km: 42.195, dplus: 150, dminus: 180, src: 'Profil approximatif', cat: 'route',
      shape: [[5, -0.5, 'Départ, Greenwich'], [5, 0.4], [6, -0.3, 'Tower Bridge'], [6, 0.5], [6, -0.4], [7, 0.3], [7.2, -0.2, 'Arrivée, The Mall']] },
    nyc42: { name: 'Marathon de New York', place: 'Staten Island → Central Park', km: 42.195, dplus: 250, src: 'Profil approximatif', cat: 'route',
      shape: [[1.2, 3, 'Pont Verrazzano'], [1.2, -3], [10, 0.2, 'Brooklyn'], [3, 0.5], [3, 1.5, 'Pont de Queensboro'], [3, -1.5, 'Première Avenue'], [8, 0.4], [4, -0.5, 'Bronx'], [5, 0.8, 'Cinquième Avenue'], [3.8, -0.4, 'Arrivée, Central Park']] },
    tokyo42: { name: 'Marathon de Tokyo', place: 'Tokyo, Japon', km: 42.195, dplus: 40, dminus: 75, src: 'Profil approximatif', cat: 'route',
      shape: [[5, -0.6, 'Départ, Shinjuku'], [6, 0.2], [6, -0.2], [6, 0.2, 'Asakusa'], [6, -0.2], [6, 0.1], [7.2, -0.1, 'Arrivée, gare de Tokyo']] },
    toronto42: { name: 'Marathon Waterfront de Toronto', place: 'Toronto', km: 42.195, dplus: 95, src: 'Profil approximatif', cat: 'route',
      shape: [[5, -0.4, 'Départ, centre-ville'], [8, 0.2, 'Bord du lac'], [8, -0.2], [8, 0.3], [8, -0.2], [5.2, 0.2, 'Arrivée']] },
    montreal42: { name: 'Marathon Beneva de Montréal', place: 'Montréal', km: 42.195, dplus: 185, src: 'Marathon Index', cat: 'route',
      shape: [[4, 0.3, 'Départ, parc Jean-Drapeau'], [3, 1, 'Pont de la Concorde'], [5, -0.5, 'Vieux-Montréal'], [6, 0.8, 'Plateau Mont-Royal'], [6, -0.4], [6, 0.6], [6, -0.6], [6.2, 0.2, 'Arrivée, parc Maisonneuve']] },
    boston: { name: 'Marathon de Boston', place: 'Hopkinton → Boylston Street', km: 42.195, dplus: 247, dminus: 376, src: 'Boston.com (profil mille par mille) et RunReady (D+)', cat: 'route',
      shape: (() => { const ft = [490, 360, 320, 265, 180, 205, 180, 155, 180, 150, 170, 180, 165, 145, 130, 160, 60, 115, 145, 130, 150, 230, 150, 95, 60, 15, 10, 10];
        const names = { 0: 'Départ, Hopkinton', 4: 'Framingham', 15: 'Newton Lower Falls', 16: 'Collines de Newton', 20: 'Heartbreak Hill', 25: 'Boylston Street' };
        return ft.slice(1).map((e, k) => { const len = k === 26 ? 0.2 : 1; return [len * 1.609344, (e - ft[k]) * 0.3048 / (len * 1609.344) * 100, names[k]]; }); })() }
  };
  for (const k in OFFICIAL) ROUTES[k] = OFFICIAL[k];
  /* ---------- Courses fictives : relief varié entre 0 et 10 %, générées avec une graine fixe ---------- */
  (() => {
    const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const LBL = { 0: 'Plat', 1: 'Faux plat', 2: 'Faux plat', 3: 'Bosse', 4: 'Bosse', 5: 'Côte', 6: 'Côte', 7: 'Montée', 8: 'Montée raide', 9: 'Mur', 10: 'Mur' };
    const lbl = g => LBL[Math.round(g)];
    // styles : chaque fonction renvoie une liste de [km, pente]
    const STY = {
      roulant: (R, n) => { const o = []; let g = 1; for (let k = 0; k < n; k++) { let ng; do ng = Math.round(R() * 6); while (Math.abs(ng - g) < 2); g = ng; o.push([0.15 + R() * 0.3, g]); } return o; },
      russes: (R, n) => { const o = []; for (let k = 0; k < n; k++) o.push(k % 2 ? [0.12 + R() * 0.2, Math.round(R() * 2)] : [0.15 + R() * 0.25, 6 + Math.round(R() * 4)]); return o; },
      escalier: (R, n) => { const o = []; while (o.length < n) { for (const g of [2, 4, 6, 8, 10]) o.push([0.12 + R() * 0.12, g]); o.push([0.3 + R() * 0.2, 0]); } return o.slice(0, n); },
      pyramide: (R, n) => { const o = []; while (o.length < n) { for (const g of [3, 6, 9, 6, 3]) o.push([0.15 + R() * 0.15, g]); o.push([0.25 + R() * 0.2, 1]); } return o.slice(0, n); },
      longue: (R, n) => { const o = []; for (let k = 0; k < n; k++) o.push(k % 2 ? [0.15 + R() * 0.15, Math.round(R() * 2)] : [0.5 + R() * 0.4, 5 + Math.round(R() * 3)]); return o; },
      fartlek: (R, n) => { const o = []; for (let k = 0; k < n; k++) o.push(k % 2 ? [0.06 + R() * 0.05, 9 + Math.round(R())] : [0.2 + R() * 0.25, Math.round(R() * 2)]); return o; },
      mixte: (R, n) => { const o = []; let g = 2; for (let k = 0; k < n; k++) { let ng; do ng = Math.round(R() * 10); while (Math.abs(ng - g) < 3); g = ng; o.push([(g >= 8 ? 0.1 : 0.15) + R() * (g >= 8 ? 0.2 : 0.35), g]); } return o; }
    };
    const FICT = [
      ['f_sprint', 'Sprint des Collines', 3, 11, ['roulant']],
      ['f_bosses', 'Les Bosses du Lac Gris', 5, 12, ['roulant', 'mixte']],
      ['f_russes', 'Montagnes russes de la Vallée des Brumes', 6, 23, ['russes']],
      ['f_escalier', 'L\'Escalier du Géant', 7, 34, ['escalier', 'roulant']],
      ['f_pyramides', 'Les Pyramides de Pierre', 7.5, 45, ['pyramide', 'roulant']],
      ['f_cretes', 'Crêtes du Vent', 8, 56, ['mixte', 'russes', 'roulant']],
      ['f_dragon', 'Le Dos du Dragon', 10, 67, ['mixte', 'escalier', 'russes']],
      ['f_cent', 'Grand Tour des Cent Côtes', 12, 78, ['roulant', 'russes', 'escalier', 'mixte', 'pyramide']],
      ['f_ultra', 'Ultra-bosses de la Vallée Perdue', 15, 89, ['mixte', 'roulant', 'russes', 'pyramide']],
      ['f_demi', 'Demi des Mille Côtes', 21.1, 91, ['roulant', 'mixte', 'russes', 'escalier', 'roulant', 'pyramide']],
      // ajoutés en décembre 2026 (préfixe g_ : hors du défi de la semaine pour ne pas le changer en cours de route)
      ['g_lucioles', 'La Boucle des Lucioles', 4, 104, ['russes', 'fartlek']],
      ['g_coups', 'Les Raidillons du Col des Pins', 5, 102, ['fartlek', 'roulant']],
      ['g_orignal', 'La Montée du Grand Pic', 6, 101, ['longue', 'roulant']],
      ['g_sommets', 'Marathon des Sept Sommets', 42.2, 105, ['longue', 'roulant', 'mixte', 'fartlek', 'russes']],
      // ultras inventés : longues montées, plateaux roulants, beaucoup de dénivelé
      ['g_ultra50', 'Ultra des Hautes Crêtes', 50, 106, ['longue', 'roulant', 'escalier', 'longue', 'mixte']],
      ['g_ultra80', 'La Traversée des Cimes', 80, 107, ['longue', 'roulant', 'longue', 'pyramide', 'mixte']],
      ['g_ultra100', 'Ultra des Cent Lacs', 100, 108, ['longue', 'roulant', 'roulant', 'longue', 'escalier']]
    ];
    for (const [key, name, km, seed, styles] of FICT) {
      const R = rng(seed); let secs = [[0.3, 0]];
      // blocs d'environ 1,5 km, chacun dans un style, séparés par une courte récupération
      let tot = 0.3, b = 0;
      while (tot < km - 0.4) { const st = styles[b++ % styles.length], blk = STY[st](R, 40); let acc = 0; for (const s of blk) { secs.push(s); acc += s[0]; tot += s[0]; if (acc > 1.3 || tot >= km - 0.4) break; } if (tot < km - 0.6) { const r = [0.15 + R() * 0.15, Math.round(R() * 2)]; secs.push(r); tot += r[0]; } }
      secs.push([0.3, 0]);
      const L = secs.reduce((a, s) => a + s[0], 0), k = km / L;
      // fusionne les sections voisines de même pente
      const out = []; for (const [l, g] of secs) { if (out.length && out[out.length - 1][1] === g) out[out.length - 1][0] += l * k; else out.push([l * k, g]); }
      const shape = out.map(([l, g], i) => [+l.toFixed(3), g, i === 0 ? 'Départ' : i === out.length - 1 ? 'Sprint final' : lbl(g) + ' (' + g + ' %)']);
      ROUTES[key] = { name, place: 'Parcours fictif', km, dplus: 0, src: 'parcours inventé : relief varié de 0 à 10 %', cat: 'fictif', exact: true, shape };
    }
  })();
  /* ---------- Courses sur route fictives : rues de ville au relief doux (faux plats, ponts, une rue en pente) ---------- */
  (() => {
    const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const ROAD = [
      ['r_5k', '5 km du Vieux-Port', 5, 201, 'ville'], ['r_parc', '5 km du Grand Parc', 5, 202, 'ville'], ['r_kom', 'La Montée de la Rue Haute', 3, 206, 'colline'],
      ['r_ponts', 'Le Défi des Ponts', 6, 205, 'ponts'], ['r_night', 'Nocturne des Lumières', 8, 203, 'ville'], ['r_10k', '10 km des Quais', 10, 204, 'ville'],
      ['r_15k', '15 km des Deux Rives', 15, 207, 'ponts'], ['r_21', 'Semi des Boulevards', 21.1, 208, 'ville'], ['r_30', '30 km du Fleuve', 30, 209, 'ponts'],
      ['r_42', 'Marathon de la Baie', 42.195, 210, 'ville'], ['r_50', '50 km de la Grande Avenue', 50, 211, 'ville'],
      ['r_100', '100 km du Tour de la Ville', 100, 212, 'ville']
    ];
    for (const [key, name, km, seed, sty] of ROAD) {
      const R = rng(seed), secs = [[0.4, 0, 'Départ']]; let tot = 0.4;
      while (tot < km - 0.5) {
        let l, g, n;
        if (sty === 'colline') { l = 0.2 + R() * 0.25; g = secs.length % 3 === 0 ? 1 : 3 + Math.round(R() * 5); n = g === 1 ? 'Replat' : 'Rue en pente (' + g + ' %)'; }
        else if (sty === 'ponts' && R() < 0.3) { g = 3 + Math.round(R()); secs.push([0.25, g, 'Pont (' + g + ' %)']); tot += 0.25; l = 0.25; g = -g; n = 'Descente du pont'; }
        else { l = 0.4 + R() * 0.9; g = Math.round((R() * 3 - 1) * 2) / 2; n = g >= 1.5 ? 'Faux plat montant' : g <= -0.5 ? 'Faux plat descendant' : 'Boulevard'; }
        secs.push([l, g, n]); tot += l;
      }
      secs.push([0.3, 0, 'Sprint final']);
      const k = km / secs.reduce((a, s) => a + s[0], 0);
      ROUTES[key] = { name, place: 'Parcours fictif en ville', km, dplus: 0, src: 'parcours inventé : rues de ville au relief doux', cat: 'route', exact: true, fict: true, shape: secs.map(([l, g, n]) => [+(l * k).toFixed(3), g, n]) };
    }
  })();
  /* ---------- Courses sur piste : stade d'athlétisme, tours de 400 m à plat ---------- */
  for (const [key, name, km] of [['t_800', '800 m', 0.8], ['t_1500', '1 500 m', 1.5], ['t_mile', 'Le mile', 1.609], ['t_3000', '3 000 m', 3], ['t_5000', '5 000 m', 5], ['t_10000', '10 000 m', 10]])
    ROUTES[key] = { name: name + ' sur piste', place: 'Stade d\'athlétisme', km, dplus: 0, src: 'piste de 400 m, 8 couloirs', cat: 'piste', exact: true, fict: true, shape: [[km, 0, 'Piste']] };
  // ajuste longueurs et pentes pour retrouver la distance et le D+ officiels
  for (const r of Object.values(ROUTES)) {
    if (r.exact) { r.dplus = Math.round(r.shape.reduce((a, s) => a + (s[1] > 0 ? s[0] * 10 * s[1] : 0), 0)); continue; }
    const L = r.shape.reduce((a, s) => a + s[0], 0), kL = r.km / L;
    r.shape = r.shape.map(s => [s[0] * kL, s[1], s[2]]);
    const up = r.shape.reduce((a, s) => a + (s[1] > 0 ? s[0] * 10 * s[1] : 0), 0);
    const dn = r.shape.reduce((a, s) => a + (s[1] < 0 ? -s[0] * 10 * s[1] : 0), 0);
    r.shape = r.shape.map(s => [s[0], s[1] > 0 ? s[1] * r.dplus / up : s[1] * (r.dminus || r.dplus) / dn, s[2]]);
  }

  /* ---------- Outils de construction ---------- */
  let P, MAXI = 10, MAXS = 16;
  const r5 = x => Math.max(5, Math.round(x / 5) * 5);
  function seg(d, s, i, n, g) { const o = { d: r5(d), s: +Math.min(MAXS, s).toFixed(2), i: +Math.max(0, Math.min(MAXI, i)).toFixed(1), n }; if (g != null) o.g = +g.toFixed(1); return o; }
  // vitesse selon la pente : course facile sur le plat, marche rapide au-delà de 8 %
  function speedFor(g, boost = 0) {
    let s;
    if (g <= 0) s = P.facile + (g < -4 ? 0.6 : 0.3);
    else if (g >= 8) s = P.hike;
    else s = P.facile - (P.facile - P.hike) * g / 8;
    if (g > MAXI) s += 0.3 * (g - MAXI); // tapis plafonné : on compense un peu par la vitesse
    return s + boost;
  }
  const wu = (min = 10) => [seg(min * 60 * 0.6, P.facile - 1.5, 1, 'Échauffement, marche-jogging'), seg(min * 60 * 0.4, P.facile, 1, 'Échauffement')];
  const cd = (min = 5) => [seg(min * 60, P.facile - 1.5, 0, 'Retour au calme')];
  const easy = (min, n = 'Course facile', inc = 1) => [seg(min * 60, P.facile, inc, n)];
  function reps(n, work, rest) { const o = []; for (let k = 1; k <= n; k++) { o.push({ ...work, n: work.n + ' ' + k + '/' + n }); if (k < n) o.push({ ...rest }); } return o; }
  function strides(n) { return reps(n, seg(20, P.inter + 0.5, 1, 'Accélération'), seg(100, P.facile - 1, 1, 'Récup')); }
  const parseMin = t => { const m = /(\d+)\s*min/.exec(t); return m ? +m[1] : null; };
  const parseGrade = t => { const m = /@\s*(\d+)(?:-(\d+))?\s*%/.exec(t); return m ? (m[2] ? (+m[1] + +m[2]) / 2 : +m[1]) : null; };

  /* ---------- Sorties trail sur un sentier réel ---------- */
  function natural(r, gf) { return r.shape.reduce((a, [l, g]) => a + l / speedFor(g * gf) * 3600, 0); }
  function routeSegs(r, totalSec, gf, label) {
    const nat = natural(r, gf); let loops = Math.max(1, Math.round(totalSec / nat / 1.0)); if (totalSec / (nat * loops) < 0.7 && loops > 1) loops--;
    const f = totalSec / (nat * loops), out = [];
    for (let L = 0; L < loops; L++) for (const [l, g, nm] of r.shape) {
      const gg = g * gf;
      out.push(seg(l / speedFor(gg) * 3600 * f, speedFor(gg), gg, (loops > 1 ? 'Tour ' + (L + 1) + ' · ' : '') + (nm || (gg >= 0 ? 'Montée ' + Math.round(gg) + ' %' : 'Descente (tapis à plat, plus vite)')), gg));
    }
    return { segs: out, loops, f };
  }
  // fusionne les sections sans nom consécutives trop courtes
  function tidy(segs) {
    const o = [];
    for (const s of segs) {
      if (s.d < 5) continue;
      const l = o[o.length - 1];
      if (l && s.d < 45 && !/Accélération|Sprint|Récup/.test(s.n || '')) { l.d += s.d; continue; }
      if (l && l.s === s.s && l.i === s.i && (l.g == null || l.g === s.g || (l.g < 0 && s.g < 0)) && (!s.n || /^(Tour \d+ · )?Descente \(tapis/.test(s.n) || s.n === l.n)) { l.d += s.d; continue; }
      o.push({ ...s });
    }
    return o;
  }
  // applique un « bloc soutenu » sur une fenêtre de temps
  function windowApply(segs, from, to, fn) {
    const o = []; let t = 0;
    for (const s of segs) {
      const a = t, b = t + s.d; t = b;
      const cuts = [a, Math.max(a, Math.min(b, from)), Math.max(a, Math.min(b, to)), b];
      for (let k = 0; k < 3; k++) { const d = cuts[k + 1] - cuts[k]; if (d < 5) continue; const p = { ...s, d }; o.push(k === 1 ? fn(p) : p); }
    }
    return o;
  }
  function pickRoute(w, T, gf, force) {
    if (force) return ROUTES[force];
    const pool = ['grinnell', 'angels', 'table', 'tongariro', 'takao'];
    const sc = pool.map(k => { const nat = natural(ROUTES[k], gf), n = Math.max(1, Math.round(T / nat)); return { k, s: Math.abs(Math.log(T / (nat * n))) + (n > 1 ? 0.15 * (n - 1) : 0) }; }).sort((a, b) => a.s - b.s);
    const prev = w > 1 ? lastRoute[w - 1] : null;
    let best = sc[0];
    if (prev === best.k && sc[1] && sc[1].s < best.s + 0.35) best = sc[1];
    return ROUTES[best.k];
  }
  const lastRoute = {};

  function gradeFactor(w, deload) {
    if (w <= 3 || w >= 36) return 0.5;
    if (deload) return 0.55;
    if (w <= 15) return 0.7;
    if (w <= 27) return 0.9;
    if (w <= 32) return 1;
    return 0.8;
  }

  function buildLongue(w, detail, deload, opts = {}) {
    const T = (parseMin(detail) || 50) * 60;
    let gf = opts.gf != null ? opts.gf : gradeFactor(w, deload);
    let force = null;
    if (/simulation|spécifique|pic|terrain si possible/.test(detail)) force = 'tongariro';
    if (/pic/.test(detail) && opts.gf == null) gf = 1;
    if (/modérée/.test(detail)) gf = Math.min(gf, 0.85);
    const extra = /\+\s*(\d+)\s*min/.exec(detail);
    const tailStrides = /lignes droites|accélérations/.test(detail);
    const body = T - (tailStrides ? 8 * 60 : 0);
    const r = pickRoute(w, body, gf, force);
    for (const k in ROUTES) if (ROUTES[k] === r) lastRoute[w] = k;
    const rs = routeSegs(r, body, gf);
    let segs = rs.segs;
    let note = '';
    if (extra) {
      const X = +extra[1] * 60; const total = segs.reduce((a, s) => a + s.d, 0);
      const course = /allure course/.test(detail);
      segs = windowApply(segs, total - X - 5 * 60, total - 5 * 60, p => ({ ...p, s: +(p.s + (course ? P.race - P.facile : (P.tempo - P.facile) * 0.6)).toFixed(2), n: (course ? 'Allure course · ' : 'Soutenu · ') + p.n }));
      if (!/\+\s*\d+\s*min/.test(detail.replace(/^\d+\s*min/, ''))) {}
      note = (course ? 'Les ' : 'Les ') + extra[1] + ' min avant les 5 dernières sont plus rapides.';
    }
    if (tailStrides) segs = segs.concat(strides(4));
    return { segs: tidy(segs), route: r, gf, loops: rs.loops, note };
  }

  function buildDplus(w, detail, deload) {
    const m = parseMin(detail) || 20;
    if (/facile|léger|Optionnel/.test(detail) && !/@/.test(detail)) return { segs: [...easy(Math.max(15, m), 'Course facile, légère pente', 2)] };
    if (/répétitions\s*(\d+)\s*x\s*(\d+)\s*min/.test(detail)) {
      const [, n, mm] = /répétitions\s*(\d+)\s*x\s*(\d+)\s*min/.exec(detail); const g = parseGrade(detail) || 12;
      const block = reps(+n, seg(+mm * 60, speedFor(g, 0.4), g, 'Répétition en côte'), seg(120, P.facile - 2, 1, 'Récup, marche ou jogging'));
      const used = block.reduce((a, s) => a + s.d, 0) + 15 * 60;
      return { segs: [...wu(10), ...block, ...easy(Math.max(5, Math.round((m * 60 - used) / 60)), 'Course facile, terrain vallonné', 3), ...cd(5)] };
    }
    const dp = /~(\d+)-(\d+)\s*m/.exec(detail);
    if (dp) { // D+ maximal : blocs de montée au plafond du tapis
      const n = Math.floor((m - 10) * 60 / (9.5 * 60));
      const block = reps(n, seg(8 * 60, speedFor(MAXI), MAXI, 'Montée façon trail'), seg(90, P.facile - 1, 2, 'Replat, jogging'));
      const left = m * 60 - 10 * 60 - block.reduce((a, s) => a + s.d, 0);
      const segs = [...wu(5), ...block, ...(left >= 60 ? [seg(left, speedFor(3), 3, 'Vallonné facile')] : []), ...cd(5)];
      const got = Math.round(segs.reduce((a, s) => a + s.s * s.d / 3600 * 10 * s.i, 0) / 10) * 10;
      return { segs, note: 'Objectif ' + dp[1] + '–' + dp[2] + ' m : avec un tapis limité à ' + MAXI + ' %, ces blocs donnent environ ' + got + ' m. Ajoute un bloc si tu te sens bien.' };
    }
    if (/spécifique|terrain/.test(detail)) {
      const r = ROUTES.tongariro; const body = (m - 10) * 60;
      return { segs: [...wu(5), ...routeSegs(r, body, 1).segs, ...cd(5)], route: r, gf: 1 };
    }
    if (/simulation de montée/.test(detail)) {
      const steps = [3, 5, 6, 7, 8, 9, 10, 10]; const each = (m - 15) * 60 / steps.length;
      return { segs: [...wu(10), ...steps.map((g, k) => seg(each, speedFor(g), g, 'Montée continue, palier ' + (k + 1))), ...cd(5)] };
    }
    if (/^\d+\s*min$/.test(detail.trim())) { // « 40 min », « 30 min » : vallonné modéré
      const r = ROUTES.tongariro; return { segs: [...wu(5), ...routeSegs(r, (m - 10) * 60, 0.8).segs, ...cd(5)], route: r, gf: 0.8 };
    }
    const g = parseGrade(detail) || 8;
    const main = m * 60, parts = Math.max(1, Math.round(main / 600)), out = [];
    for (let k = 0; k < parts; k++) out.push(seg(main / parts, speedFor(g), g, 'Montée continue ' + Math.round(g) + ' %' + (parts > 1 ? ' · bloc ' + (k + 1) + '/' + parts : '')));
    const note = g > MAXI ? 'Ton tapis plafonne à ' + MAXI + ' % : la vitesse est un peu augmentée pour compenser.' : '';
    return { segs: [...wu(5), ...out, ...cd(5)], note };
  }

  function buildInterval(w, detail, deload) {
    const rpe8 = /RPE 8|RPE 7-8|haute intensité/.test(detail) ? (/RPE 8\)|haute/.test(detail) ? 0.5 : 0.25) : 0;
    let m;
    if (/Fartlek/.test(detail)) return { segs: [...wu(10), ...reps(6, seg(60, P.inter - 0.5, 1, 'Fartlek vif'), seg(120, P.facile, 1, 'Facile')), ...easy(3), ...cd(5)] };
    if ((m = /(\d+)\s*x\s*(\d+)\s*m\b/.exec(detail))) {
      const n = +m[1], dist = +m[2], sp = P.inter + rpe8, ws = dist / (sp / 3.6);
      return { segs: [...wu(12), ...reps(n, seg(ws, sp, 1, dist + ' m'), seg(Math.max(60, ws), P.facile - 2, 0.5, 'Récup, jogging lent')), ...cd(8)] };
    }
    if ((m = /(\d+)\s*x\s*(\d+)\s*s\b/.exec(detail))) {
      const n = +m[1], s = +m[2], cote = /côte/.test(detail) || /sprint côte/.test(detail);
      const work = cote && /sprint/.test(detail) ? seg(s, P.tempo, 8, 'Sprint en côte') : seg(s, P.sprint, /côte/.test(detail) ? 3 : 1, 'Accélération');
      return { segs: [...wu(12), ...reps(n, work, seg(90, P.facile - 2.5, 0.5, 'Récup complète')), ...cd(8)] };
    }
    if ((m = /(\d+)\s*x\s*(\d+)\s*min/.exec(detail))) {
      const n = +m[1], mm = +m[2];
      let work, rest;
      if (/seuil/.test(detail)) { work = seg(mm * 60, P.tempo, 1, 'Seuil'); rest = seg(Math.max(60, mm * 30), P.facile - 1.5, 0.5, 'Récup'); }
      else if (/côte/.test(detail)) { work = seg(mm * 60, P.facile, 8, 'Côte'); rest = seg(mm * 60, P.facile - 2.5, 0.5, 'Récup, redescente'); }
      else if (/vif|haute/.test(detail)) { work = seg(mm * 60, P.inter + rpe8, 1, mm === 1 ? 'Minute vive' : 'Intervalle'); rest = seg(mm * 60, P.facile - 2, 0.5, 'Récup complète'); }
      else { work = seg(mm * 60, P.inter, 1, 'Intervalle'); rest = seg(mm * 60, P.facile - 2, 0.5, 'Récup'); }
      return { segs: [...wu(12), ...reps(n, work, rest), ...cd(8)] };
    }
    if ((m = /Tempo(?: tapis)?\s*(\d+)\s*min/.exec(detail))) return { segs: [...wu(12), seg(+m[1] * 60, P.tempo - 0.3, 1, 'Tempo'), ...cd(8)] };
    if (/simulation course/.test(detail)) {
      const work = [seg(240, speedFor(6, 0.6), 6, 'Montée allure course'), seg(120, P.race + 0.6, 0, 'Relance (descente simulée)')];
      const o = []; for (let k = 1; k <= 5; k++) { o.push({ ...work[0], n: work[0].n + ' ' + k + '/5' }, { ...work[1] }); if (k < 5) o.push(seg(120, P.facile - 2, 1, 'Récup')); }
      return { segs: [...wu(12), ...o, ...cd(8)] };
    }
    if (/allure course/.test(detail)) return { segs: [...wu(12), ...reps(3, seg(600, P.race, 3, 'Allure course, léger faux-plat'), seg(180, P.facile - 2, 1, 'Récup')), ...cd(8)] };
    if (/Courtes accélérations/.test(detail)) return { segs: [...wu(12), ...reps(8, seg(30, P.sprint - 0.5, 1, 'Accélération vive'), seg(90, P.facile - 2, 0.5, 'Récup')), ...cd(8)] };
    if (/accélérations de 20 s/.test(detail)) return { segs: [...easy(15), ...strides(5), ...cd(5)] };
    if (/lignes droites/.test(detail)) return { segs: [...easy(15), ...strides(4), ...cd(5)] };
    return { segs: [...wu(10), ...easy(20), ...cd(5)] };
  }

  function buildFacile(w, k, detail) {
    const m = parseMin(detail) || 25; const mm = /(\d+)-(\d+)\s*min/.exec(detail); const base = mm ? (+mm[1] + +mm[2]) / 2 : m;
    const acc = /accélérations/.test(detail);
    return { segs: [seg(5 * 60, P.facile - 1.5, 1, 'Mise en route'), ...easy(Math.max(5, base - 5 - (acc ? 7 : 0)), /plat/.test(detail) ? 'Course facile, terrain plat' : 'Course très facile', 1), ...(acc ? strides(/3-4|4/.test(detail) ? 4 : 3) : [])] };
  }

  function session(w, k) {
    const p = dayPlan(w, k), d = WEEK[w] || {};
    let res = null;
    if (p.type === 'longue') {
      if (w <= 3) res = buildLongue(w, '52 min', false);
      else if (w >= 36) res = buildLongue(w, '48 min facile + accélérations', true);
      else res = buildLongue(w, p.detail, d.deload);
    } else if (p.type === 'dplus') res = buildDplus(w, p.detail, d.deload);
    else if (p.type === 'interval') res = buildInterval(w, p.detail, d.deload);
    else if (p.type === 'facile') res = buildFacile(w, k, p.detail);
    if (!res) return { ...p, w, k, segs: null };
    const segs = res.segs;
    const sec = segs.reduce((a, s) => a + s.d, 0), km = segs.reduce((a, s) => a + s.s * s.d / 3600, 0), dp = segs.reduce((a, s) => a + s.s * s.d / 3600 * 10 * s.i, 0);
    return { ...p, w, k, id: 'tq-' + w + '-' + k, name: 'S' + w + ' · ' + p.title, segs, sec, km, dplus: dp, route: res.route, gf: res.gf, loops: res.loops, note: res.note };
  }
  function setup(paces, maxI, maxS) { P = paces; MAXI = maxI || 10; MAXS = maxS || 16; for (const k in lastRoute) delete lastRoute[k]; for (let w = 1; w <= WEEKS; w++) session(w, 5); }
  function stats(segs) { return { sec: segs.reduce((a, s) => a + s.d, 0), km: segs.reduce((a, s) => a + s.s * s.d / 3600, 0), dplus: segs.reduce((a, s) => a + s.s * s.d / 3600 * 10 * s.i, 0) }; }
  const BLD = { seg: (...a) => seg(...a), wu: m => wu(m), cd: m => cd(m), easy: (...a) => easy(...a), reps, strides: n => strides(n), speedFor: (g, b) => speedFor(g, b), routeSegs: (...a) => routeSegs(...a), tidy: x => tidy(x),
    longue: buildLongue, dplus: buildDplus, interval: buildInterval, facile: (w, d) => buildFacile(w, 0, d), P: () => P, MAXI: () => MAXI };
  return { setup, session, dayPlan, dateOf, weekOfDate, phaseOf, WEEKS, DAYS, ROUTES, WEEK, B: BLD, stats };
})();

// Mode course : adversaires CPU, fantôme, saison. Aucune dépendance au DOM.
