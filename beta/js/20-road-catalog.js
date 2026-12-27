/* PeakRun · Catalogue de séances sur route, et séances d'ultra (trail et route) */
/* ================= Route et ultra =================
   Sur route : à plat, on travaille la vitesse (VMA), le seuil et l'allure objectif ; les côtes restent courtes, pour la force.
   En ultra trail : marche rapide dans le raide (12 à 15 %, 5 à 6 km/h), longues sorties course-marche, week-ends dos à dos.
   En ultra sur route : longues sorties course-marche à plat (9 min de course, 1 min de marche) et dos à dos.
   Vitesses calculées sur les allures du profil, pentes plafonnées à l'inclinaison max du tapis. Le pilotage du tapis ne change pas. */
function roadCtx() {
  const C = trailCtx(), P = C.P;
  const dist = (m, v) => m / 1000 / v * 60; // minutes pour parcourir m mètres à v km/h
  const wu = (m = 12) => [C.S(m - 3, P.facile * 0.85, 1, 'Échauffement'), C.S(3, P.facile, 1, 'Échauffement, on accélère un peu')];
  const cd = (m = 6) => [C.S(m, P.facile * 0.8, 0, 'Retour au calme')];
  return { ...C, dist, wu, cd };
}
const ROAD = [
  // ---- Endurance ----
  { id: 'r-easy', fam: 'Endurance', type: 'facile', n: [40, 25, 75], name: n => `Course facile ${n} min`,
    why: 'Le gros du volume d\'un coureur sur route : une allure où tu peux parler. C\'est elle qui fait progresser l\'endurance.',
    build: (n, C) => [C.S(5, C.P.facile * 0.85, 1, 'Mise en route'), C.S(n - 8, C.P.facile, 1, 'Course facile'), ...C.cd(3)] },
  { id: 'r-strides', fam: 'Endurance', type: 'facile', n: [6, 4, 8], name: n => `Footing + ${n} lignes droites`,
    why: 'Une course facile puis de courtes accélérations relâchées : de la vitesse et une foulée plus économique, sans fatigue.',
    build: (n, C) => [...C.wu(10), C.S(20, C.P.facile, 1, 'Course facile'), ...C.R(n, [C.S(1 / 3, C.P.sprint, 1, 'Ligne droite, relâché')], [C.S(1, C.P.facile * 0.8, 1, 'Récup en trottinant')]), ...C.cd(5)] },
  { id: 'r-prog', fam: 'Endurance', type: 'longue', n: [70, 50, 180], name: n => `Longue progressive ${n} min`,
    why: 'Sortie longue à plat qui accélère par paliers : finir plus vite qu\'au départ, comme dans une course bien gérée.',
    build: (n, C) => [...C.wu(10), C.S((n - 16) * 0.45, C.P.facile * 0.95, 1, 'Tout doux'), C.S((n - 16) * 0.35, C.P.facile, 1, 'Endurance'), C.S((n - 16) * 0.2, C.P.race, 1, 'À l\'allure objectif'), ...C.cd()] },
  // ---- VMA ----
  { id: 'r-400', fam: 'VMA', type: 'interval', n: [8, 6, 12], name: n => `${n} × 400 m`,
    why: 'Le classique de la piste : des 400 m rapides et réguliers, récupération en trottinant. Monte ta VMA et ta foulée.',
    build: (n, C) => [...C.wu(), ...C.R(n, [C.S(C.dist(400, C.P.inter * 1.03), C.P.inter * 1.03, 1, '400 m rapide')], [C.S(1.5, C.P.facile * 0.75, 1, 'Récup en trottinant')]), ...C.cd()] },
  { id: 'r-1000', fam: 'VMA', type: 'interval', n: [5, 3, 6], name: n => `${n} × 1000 m`,
    why: 'Des kilomètres à allure 5 km : la séance qui fait gagner des secondes au kilomètre sur 5 et 10 km.',
    build: (n, C) => [...C.wu(), ...C.R(n, [C.S(C.dist(1000, C.P.inter), C.P.inter, 1, '1000 m à allure 5 km')], [C.S(2, C.P.facile * 0.75, 1, 'Récup en trottinant')]), ...C.cd()] },
  { id: 'r-pyra', fam: 'VMA', type: 'interval', n: [1, 1, 2], name: n => n > 1 ? 'Pyramide de vitesse × 2' : 'Pyramide 200-400-800-1200-800-400-200',
    why: 'Des distances qui montent puis redescendent : la vitesse varie, la tête reste occupée, le cardio travaille fort.',
    build: (n, C) => { const L = [200, 400, 800, 1200, 800, 400, 200], out = [...C.wu()];
      for (let k = 0; k < n; k++) L.forEach((m, j) => { const v = m <= 400 ? C.P.inter * 1.04 : C.P.inter * 0.98; out.push(C.S(C.dist(m, v), v, 1, m + ' m')); if (j < L.length - 1 || k < n - 1) out.push(C.S(m >= 800 ? 2 : 1.5, C.P.facile * 0.75, 1, 'Récup')); });
      return [...out, ...C.cd()]; } },
  // ---- Seuil ----
  { id: 'r-tempo', fam: 'Seuil', type: 'interval', n: [20, 15, 35], name: n => `Tempo ${n} min`,
    why: 'Un effort continu « confortablement difficile » : repousse le moment où les jambes brûlent sur semi et marathon.',
    build: (n, C) => [...C.wu(), C.S(n, C.P.tempo, 1, 'Tempo, régulier'), ...C.cd(8)] },
  { id: 'r-cruise', fam: 'Seuil', type: 'interval', n: [3, 2, 4], name: n => `${n} × 10 min au seuil`,
    why: 'Le seuil en blocs, avec de courtes pauses : plus de temps au seuil qu\'en un seul tempo, pour la même fatigue.',
    build: (n, C) => [...C.wu(), ...C.R(n, [C.S(10, C.P.tempo, 1, 'Seuil')], [C.S(2, C.P.facile * 0.8, 1, 'Récup')]), ...C.cd(8)] },
  // ---- Allure objectif ----
  { id: 'r-mp', fam: 'Allure objectif', type: 'interval', n: [3, 2, 4], name: n => `${n} × 12 min à l'allure objectif`,
    why: 'Graver dans les jambes l\'allure de ta course : régulière, sans regarder la montre, jusqu\'à ce qu\'elle devienne naturelle.',
    build: (n, C) => [...C.wu(), ...C.R(n, [C.S(12, C.P.race, 1, 'Allure objectif')], [C.S(2, C.P.facile * 0.85, 1, 'Récup')]), ...C.cd()] },
  { id: 'r-mplong', fam: 'Allure objectif', type: 'longue', n: [80, 60, 180], name: n => `Longue avec allure objectif ${n} min`,
    why: 'Sortie longue dont le dernier tiers se court à l\'allure objectif : la répétition générale du marathon ou du semi.',
    build: (n, C) => [...C.wu(10), C.S((n - 16) * 0.66, C.P.facile, 1, 'Endurance'), C.S((n - 16) * 0.34, C.P.race, 1, 'Allure objectif, jambes déjà fatiguées'), ...C.cd()] },
  // ---- Force ----
  { id: 'r-hills', fam: 'Force', type: 'dplus', n: [8, 6, 10], name: n => `${n} côtes courtes de 45 s`,
    why: 'Sur route aussi, de courtes côtes rapides bâtissent la force des mollets et des fessiers, sans les impacts de la vitesse pure.',
    build: (n, C) => [...C.wu(), ...C.R(n, [C.S(0.75, C.up(C.P.inter, 5), 5, 'Côte rapide à 5 %')], [C.S(1.5, C.P.facile * 0.75, 1, 'Retour en trottinant')]), ...C.cd()] },
  // ---- Ultra sur route ----
  { id: 'r-rwlong', fam: 'Ultra', type: 'longue', n: [150, 90, 330], name: n => `Longue course-marche ${n} min`,
    why: 'En ultra sur route, on marche 1 minute toutes les 9 minutes dès le départ : les jambes durent beaucoup plus longtemps. Mange et bois à chaque marche.',
    build: (n, C) => { const out = [...C.wu(8)]; let t = 0; while (t < n - 14.5) { const m = Math.min(9, n - 14 - t); out.push(C.S(m, C.P.facile * 0.95, 1, 'Course')); t += m; if (t < n - 15) { out.push(C.S(1, 5.5, 1, 'Marche : mange et bois')); t += 1; } }
      return [...out, ...C.cd()]; } },
  { id: 'r-b2b', fam: 'Ultra', type: 'longue', n: [75, 45, 160], name: n => `Dos à dos ${n} min`,
    why: 'Le lendemain de ta sortie longue : une sortie moyenne sur jambes fatiguées. C\'est la deuxième moitié de l\'ultra que tu prépares.',
    build: (n, C) => [C.S(8, C.P.facile * 0.85, 1, 'Mise en route, jambes lourdes'), C.S(n - 13, C.P.facile * 0.93, 1, 'Facile, régulier'), ...C.cd(5)] }
];
// séances d'ultra trail, dans le catalogue de trail
TRAIL.push(
  { id: 't-hike', fam: 'Marche rapide', type: 'dplus', n: [40, 25, 60], name: n => `Marche rapide en pente ${n} min`,
    why: 'En ultra, tout le monde marche dans le raide : à 12–15 %, 5 à 6 km/h, mains sur les cuisses. Marcher vite, ça s\'entraîne.',
    build: (n, C) => { const v = g => C.r1(Math.max(5, Math.min(6, C.hk(g) + 0.4))), out = [...C.wu(8)]; let t = 0, k = 0;
      while (t < n - 0.5) { const m = Math.min(5, n - t), g = k++ % 2 ? 15 : 12; out.push(C.S(m, v(g), g, 'Marche rapide à ' + C.g(g) + ' %')); t += m; }
      return [...out, ...C.cd(6)]; } },
  { id: 't-ultra', fam: 'Ultra', type: 'longue', n: [180, 120, 360], name: n => `Sortie ultra ${n} min`,
    why: 'Le temps sur les pieds : course facile sur le plat et les bosses douces, marche rapide dans chaque montée raide. Mange et bois toutes les 20 à 30 minutes.',
    build: (n, C) => { const L = [[10, 2, 'r'], [6, 12, 'h'], [8, 4, 'r'], [5, 15, 'h'], [10, 1, 'r'], [6, 10, 'h']], out = [...C.wu(10)]; let t = 0, k = 0;
      while (t < n - 16.5) { const [m0, g, kd] = L[k++ % L.length], m = Math.min(m0, n - 16 - t); out.push(kd === 'h' ? C.S(m, C.r1(Math.max(4.5, Math.min(6, C.hk(g) + 0.3))), g, 'Marche rapide en montée') : C.S(m, C.up(C.P.facile * 0.95, g), g, 'Course facile')); t += m; }
      return [...out, ...C.cd(6)]; } },
  { id: 't-b2b', fam: 'Ultra', type: 'longue', n: [90, 50, 180], name: n => `Dos à dos ${n} min`,
    why: 'Le lendemain de ta sortie longue : sur des jambes fatiguées, comme dans la deuxième moitié d\'un ultra. Facile, en vallons doux.',
    build: (n, C) => { const out = [C.S(8, C.P.facile * 0.85, 1, 'Mise en route, jambes lourdes')]; let t = 0, k = 0;
      while (t < n - 13.5) { const m = Math.min(7, n - 13 - t), g = [2, 6, 1, 9, 3][k++ % 5]; out.push(g >= 6 ? C.S(m, C.r1(Math.max(4.5, C.hk(g))), g, 'Marche rapide') : C.S(m, C.up(C.P.facile * 0.92, g), g, 'Facile')); t += m; }
      return [...out, ...C.cd(5)]; } }
);
TRAIL_ROT.hills[1].push('t-hike'); TRAIL_ROT.hills[2].push('t-hike');
{ const T = TRAIL.find(x => x.id === 't-rhlong'); if (T) T.n[2] = 300; } // les longues d'ultra durent jusqu'à 5 h
function roadBuild(id, n) {
  const T = ROAD.find(x => x.id === id); if (!T) return null;
  const C = roadCtx(), k = Math.max(T.n[1], Math.min(T.n[2], Math.round(n || T.n[0])));
  return { id: T.id, name: T.name(k), why: T.why, fam: T.fam, type: T.type, segs: T.build(k, C).filter(s => s.d > 0), n: k };
}
// une séance du catalogue, route (« r- ») ou trail (« t- »)
function libBuild(id, n) { return String(id).startsWith('r-') ? roadBuild(id, n) : trailBuild(id, n); }
function libDef(id) { return (String(id).startsWith('r-') ? ROAD : TRAIL).find(x => x.id === id); }
function roadPresets() { return ROAD.map(T => { const w = roadBuild(T.id); return { id: 'p-' + T.id, name: '🛣 ' + w.name, segs: w.segs, grp: 'Route · ' + T.fam, why: T.why }; }); }
// sortie longue d'un plan d'ultra : sortie ultra en sentier ou course-marche sur route, en alternance avec les autres longues
function ultraLong(G, w, L, ph, dl) {
  const id = G.trail ? (dl || ph === 3 ? 't-rhlong' : w % 2 ? 't-ultra' : 't-rhlong') : (dl || ph === 3 ? 'r-prog' : w % 2 ? 'r-rwlong' : 'r-mplong');
  const b = libBuild(id, L); if (!b) return null;
  return { segs: b.segs, detail: b.name, title: b.name, type: 'longue', note: '💡 ' + b.why };
}
safe(() => { rebuildProgram(); renderAll(); });
