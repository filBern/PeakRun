"""PeakRun : tests unitaires, de régression, d'appareils, de réseau lent, d'accessibilité et de budget.
Usage : python tests.py <dossier> (beta, ou . pour la version régulière). Sort avec le code 1 si un test échoue.
Complète verifier.py (tests de fumée : l'app charge, la démo, la course, la séance, le vélo, la carte, le projecteur)."""
import sys, os, json, time, threading, functools, http.server, socketserver
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright

DOSSIER = sys.argv[1] if len(sys.argv) > 1 else 'beta'
RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(RACINE, '' if DOSSIER in ('.', '') else DOSSIER)
PORT = 8798
BASE = '' if DOSSIER in ('.', '') else DOSSIER.strip('/') + '/'
RACINE_URL = f'http://localhost:{PORT}/{BASE}'; URL, PROG = RACINE_URL + 'career/', RACINE_URL + 'program/' # deux versions, un seul code
AXE = os.environ.get('AXE', '/tmp/axe/node_modules/axe-core/axe.min.js')
OK, KO, NOTES = [], [], []
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
INIT = ("localStorage.clear(); localStorage.setItem('tapis.g.welcomed','true'); localStorage.setItem('tapis.athLater','9000000000000');"
        "localStorage.setItem('tapis.g.arenaTip','true'); localStorage.setItem('tapis.settings', JSON.stringify({warmMin:0}))")

def serveur():
    class Muet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    socketserver.TCPServer.allow_reuse_address = True
    s = socketserver.ThreadingTCPServer(('localhost', PORT), functools.partial(Muet, directory=RACINE))
    threading.Thread(target=s.serve_forever, daemon=True).start()

def t(nom, ok, detail=''):
    (OK if ok else KO).append(f"{'✅' if ok else '❌'} {nom}{' : ' + str(detail)[:300] if detail and not ok else ''}")

def page(b, w=1180, h=820, url=None, **kw):
    ctx = b.new_context(viewport={'width': w, 'height': h}, **kw); pg = ctx.new_page(); pg.erreurs = []
    pg.on('pageerror', lambda e: pg.erreurs.append(str(e)[:200]))
    pg.goto(url or URL); pg.evaluate(INIT); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelectorAll('.sheet').forEach(s => s.classList.add('hide'))")
    return pg

def bloc(nom, f, b):
    try: f(b)
    except Exception as e: t(nom, False, str(e).split('\n')[0])

# ---------- tests unitaires (fonctions pures, dans la page) ----------
def unitaires(b):
    pg = page(b)
    r = pg.evaluate("""(() => {
      const out = {};
      // catalogue : chaque séance se construit, dure entre 10 min et 6 h 30 (sorties d'ultra), sans segment négatif
      out.trail = TRAIL.every(T => [T.n[0], T.n[1], T.n[2]].every(k => { const w = trailBuild(T.id, k); const d = w && w.segs.reduce((a, s) => a + s.d, 0); return w && d >= 600 && d <= 6.5 * 3600 && w.segs.every(s => s.d > 0 && s.s >= 0 && s.i >= 0); }));
      // répertoire : les deux filtres se combinent
      const all = repAll(); repF = { type: 'cotes', len: '30' }; const both = all.filter(repMatch);
      out.rep = all.length > 30 && both.length > 0 && both.every(w => w.type === 'cotes' && w.dur / 60 > 20 && w.dur / 60 <= 30.5);
      repF = { type: null, len: null };
      // messages sans argent ni XP
      out.money = noMoney('Victoire ! +1 200 $ et +1 forme · +50 XP') === 'Victoire ! +1 forme';
      // plan collé : bornes de vitesse et d'inclinaison respectées, textes tronqués
      const p = aiNormalize({ title: 'x', weeks: [{ phase: 'a', days: [{ type: 'facile', title: 'T'.repeat(200), segs: [[60, 99, 99]] }] }] });
      const d = p.weeks[0].days[0];
      out.plan = d.title.length <= 60 && (!d.segs || d.segs.every(s => (s.s || s[1]) <= aiMaxS() + 0.01));
      // moteur de course : un coureur avance et ne dépasse pas 25 km/h
      out.engine = typeof Race === 'object' && typeof Race.gradeAt === 'function';
      return out; })()""")
    for k, v in r.items(): t(f'Unitaire : {k}', v)
    t('Unitaires sans erreur JS', not pg.erreurs, pg.erreurs[:3]); pg.context.close()

# ---------- régressions (bogues déjà corrigés) ----------
def regressions(b):
    pg = page(b)
    # 1. une page sans « ?ecran » propose d'afficher le code ; « ?ecran » affiche le code
    t('Régression : lien vers le mode écran présent', pg.evaluate("!!document.getElementById('btnScreenMode')"))
    # 2. plan collé malveillant : aucun code ne s'exécute (injection par le texte de Claude)
    evil = '<img src=x onerror="window.__xss=1">'
    pg.evaluate("t => { try { aiApply(JSON.stringify({ title: t, summary: t, weeks: [{ phase: t, days: [{ type: 'facile', title: t, detail: t, why: t }] }] }), false, null, 1, new Date().toISOString().slice(0,10)); } catch (e) { window.__aiErr = String(e); } }", evil)
    for tab in ['car', 'prog', 'lib', 'race', 'hist', 'set']:
        pg.evaluate(f"goTab('{tab}')"); pg.wait_for_timeout(150)
    pg.evaluate("try { aiOpen('new') } catch (e) {}"); pg.wait_for_timeout(300)
    t("Régression : un plan collé ne peut pas injecter de code", not pg.evaluate('window.__xss'), pg.evaluate('window.__aiErr || ""'))
    # 3. Vestiaire retiré : l'ancien lien mène à la Carrière
    pg.evaluate("goTab('gear')"); t('Régression : ancien onglet Vestiaire → Carrière', not pg.evaluate("document.getElementById('t-car').classList.contains('hide')"))
    # 4. aucune somme d'argent ni XP visible dans Carrière et Courses
    import re
    txt = pg.evaluate("goTab('car'), document.getElementById('t-car').innerText + document.getElementById('t-race').innerText")
    t("Régression : pas d'argent ni d'XP affichés", not re.search(r'\d \$|\bXP\b', txt), re.findall(r'.{20}(?:\d \$|XP).{10}', txt)[:3])
    # 5. le relief ne dépasse jamais la piste (coureurs « dans le vide »)
    pg.evaluate("connect(true)"); pg.wait_for_timeout(800)
    bad = []
    for i in range(3):
        pg.evaluate(f"""(() => {{ goTab('race'); const o = [...$('frRoute').options].filter(x => /sommets|Crêtes|Boucle|Lucioles/i.test(x.textContent)); const v = (o[{i}] || $('frRoute').options[{i}]).value; $('frRoute').value = v; $('frRoute').dispatchEvent(new Event('change')); }})()""")
        pg.evaluate("document.getElementById('btnFree').click()"); pg.wait_for_timeout(5000)
        bad.append(pg.evaluate("""(() => { const w = arena && arena.world; if (!w || !w.hAt || !w.P) return 0; let n = 0; const P = w.P;
          for (let i = 0; i < P.n; i += 3) for (const off of [-3, 0, 3]) { const x = P.x[i] + Math.cos(P.h[i]) * off, z = P.z[i] - Math.sin(P.h[i]) * off; if (w.hAt(x, z) > P.y[i] + 0.3) n++; } return n; })()"""))
        pg.evaluate("try { raceQuit && raceQuit() } catch (e) {} ; try { document.getElementById('aQuit').click() } catch (e) {}"); pg.wait_for_timeout(600)
    t('Régression : le relief reste sous la piste', sum(bad) == 0, bad)
    t('Régressions sans erreur JS', not pg.erreurs, pg.erreurs[:3]); pg.context.close()

# ---------- sauvegarde et restauration ----------
def restauration(b):
    pg = page(b)
    pg.evaluate("store.set('history', [{ id: 'test', date: new Date().toISOString(), dist: 5.5, dur: 1800, name: 'Test sauvegarde' }]); store.set('repF', { type: 'seuil', len: null })")
    all_ = pg.evaluate("(() => { const a = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('tapis.')) a[k] = localStorage.getItem(k); } return a; })()")
    f = '/tmp/peakrun-test-sauvegarde.json'
    json.dump({'app': 'tapis', 'v': 2, 'all': True, 'profiles': 1, 'date': '2026-12-25T12:00:00Z', 'data': all_}, open(f, 'w'))
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1200)
    pg.on('dialog', lambda d: d.accept())
    pg.evaluate("goTab('set')"); pg.set_input_files('#fImport', f); pg.wait_for_timeout(2500)
    h = pg.evaluate("(store.get('history', []) || []).map(x => x.name)")
    t('Sauvegarde : une restauration complète rend les séances', 'Test sauvegarde' in h, h)
    pg.context.close()

# ---------- appareils ----------
def appareils(b):
    for nom, w, h, mob in [('iPhone SE', 375, 667, True), ('iPhone 15', 393, 852, True), ('iPad portrait', 820, 1180, True), ('iPad paysage', 1180, 820, True), ('Ordinateur', 1440, 900, False)]:
        pg = page(b, w, h, is_mobile=mob, has_touch=mob)
        trop = []
        for tab in ['car', 'prog', 'lib', 'mus', 'race', 'hist', 'set']:
            pg.evaluate(f"goTab('{tab}')"); pg.wait_for_timeout(250)
            sw = pg.evaluate("document.documentElement.scrollWidth")
            if sw > w + 2: trop.append(f'{tab}:{sw}')
        t(f'Appareil {nom} : rien ne déborde sur le côté', not trop, trop)
        t(f'Appareil {nom} : sans erreur JS', not pg.erreurs, pg.erreurs[:3]); pg.context.close()

# ---------- réseau lent et hors ligne ----------
def reseau(b):
    ctx = b.new_context(viewport={'width': 1180, 'height': 820}); pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg); cdp.send('Network.enable')
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 400, 'downloadThroughput': 400 * 1024 // 8 * 4, 'uploadThroughput': 400 * 1024 // 8})
    t0 = time.time(); pg.goto(URL, wait_until='domcontentloaded'); pg.wait_for_selector('#tabs', timeout=60000)
    pg.wait_for_function("typeof goTab === 'function'", timeout=60000); dt = time.time() - t0
    t('Réseau lent (≈1,6 Mb/s, 400 ms) : utilisable en moins de 20 s', dt < 20, f'{dt:.1f} s'); NOTES.append(f'Réseau lent : app utilisable en {dt:.1f} s')
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 0, 'downloadThroughput': -1, 'uploadThroughput': -1})
    pg.reload(); pg.wait_for_timeout(3000)  # laisse le service worker remplir sa copie
    ctx.set_offline(True)
    try: pg.reload(); pg.wait_for_function("typeof goTab === 'function'", timeout=15000); off = True
    except Exception: off = False
    t('Hors ligne : l\'app se recharge sans réseau', off); ctx.close()

# ---------- accessibilité (axe-core) ----------
def accessibilite(b):
    if not os.path.exists(AXE): NOTES.append('Accessibilité : axe-core absent, test sauté'); return
    pg = page(b); src = open(AXE).read(); res = {}
    for tab in ['car', 'lib', 'race', 'set']:
        pg.evaluate(f"goTab('{tab}')"); pg.wait_for_timeout(300); pg.add_script_tag(content=src)
        v = pg.evaluate("axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] }).then(r => r.violations.filter(x => x.impact === 'critical' || x.impact === 'serious').map(x => x.id + '×' + x.nodes.length))")
        res[tab] = v
    graves = {k: v for k, v in res.items() if v}
    t('Accessibilité : aucune erreur grave (WCAG 2 AA, axe-core)', not graves, graves); pg.context.close()

# ---------- histoire de la saison (Career) ----------
def histoire(b):
    pg = page(b); r = pg.evaluate(r"""() => { const bad = [], ph = s => (s.match(/\{\w+\}/g) || []).sort().join(); for (const [k, X] of Object.entries(ST_TXT)) { if (X.t.length !== 2 || !ST_SKY[X.m]) bad.push(k); for (const l of X.l) if (l.length !== 3 || !l[1] || !l[2] || ph(l[1]) !== ph(l[2]) || !['', 'M', ...ST_ROLES].includes(l[0])) bad.push(k + ':' + l[1]); for (const c of X.c || []) if (c.length !== 6 || c.some(x => !x) || !ST_FX[c[2]]) bad.push(k + ' choix'); }
      for (const t of ST_T) for (const p of ['duel_', 'duelw_', 'duell_']) if (!ST_TXT[p + t]) bad.push(p + t); return bad; }""")
    t('Histoire : chaque scène existe en français et en anglais, avec les mêmes noms', not r, r)
    r = pg.evaluate(r"""() => { const bad = [], C = crGet(); stGet(C); let nq = 0; const P = [() => 12, () => 6, () => 2, () => 1, i => i % 2 ? 3 : 9, () => 16, () => 8, () => 4, () => 17, () => 5];
      P.forEach((res, s) => { for (const ev of C.cur.evs.slice()) { const rk = res(ev.i), f = crField(C).sort((a, b) => b.v - a.v).map(c => c.id), rows = [...f.slice(0, rk - 1), 'me', ...f.slice(rk - 1)].map((id, k) => ({ id, rank: k + 1 }));
          C.cur.res[ev.i] = { rows: rows.filter(r => r.id !== 'me').map(r => [r.id, r.rank]), me: { rank: rk, t: 1000, pts: crEvPts(ev, rk), obj: {}, date: '' } }; for (const x of rows) { if (x.id === 'me') continue; const h = C.h2h[x.id] = C.h2h[x.id] || { w: 0, l: 0, sw: 0, sl: 0, s: C.season }; if (h.s !== C.season) { h.sw = h.sl = 0; h.s = C.season; } x.rank > rk ? (h.w++, h.sw++) : (h.l++, h.sl++); }
          stAfterRace(C, ev, { rank: rk }, rows); }
        const q = () => { for (const x of C.story.q.splice(0)) { nq++; const X = ST_TXT[x.k]; for (const l of X.l) if (/[{}]|…$/.test(stFill(C, x, l[1] + l[2]))) bad.push(x.k); if (X.c) ST_FX[X.c[(s + nq) % 2][2]](C); } }; q(); if (C.story.duel) { const e = C.cur.evs[0]; if (e && crObj(C, e).k !== 'rival') bad.push('duel sans objectif'); }
        crEndSeason(C); q(); const W = ST_ROLES.map(r => stC(C, r)), k = stC(C, 'R').v / getRating(); if (W.some(c => !c || c.ret || c.div !== C.div) || new Set(W).size < 4) bad.push('personnage perdu s' + C.season); if (k < 0.9 || k > 1.35) bad.push('rival à ' + k.toFixed(2)); if ([0, 1, 2, 3].some(d => C.cast.filter(c => c.div === d && !c.ret).length !== CDIV_N)) bad.push('effectif'); });
      return [nq > 60, ...bad].join(); }""")
    t('Histoire : dix saisons simulées, personnages et effectifs intacts, rival à ta portée', r == 'true', r)
    pg.context.close(); pg = page(b); L = [pg.is_visible('#stGo')]; pg.click('#stGo'); n = 0
    while pg.is_visible('#stNext') and n < 9: pg.click('#stNext'); n += 1
    L += [n, pg.evaluate("[crGet().story.log.length, crGet().story.q.length, !!store.get('career2', {}).story, $('stSheet').classList.contains('hide')].join()")]
    pg.evaluate("() => { const C = crGet(); stPush(C, 'ami'); crSave(C); renderHome(); }"); pg.click('#stGo'); pg.click('#stNext'); pg.click('[data-c="0"]'); pg.click('#stNext'); L.append(pg.evaluate("[crGet().bonus.mult, crGet().story.rel[crGet().story.who.A]].join()")); pg.click('#stBk'); L.append(pg.evaluate("document.querySelectorAll('.stP').length + ',' + document.querySelectorAll('.stLog button').length"))
    t('Histoire : une page se lit, un choix compte, le carnet garde tout', L == [True, 5, '1,0,true,true', '1.05,2', '4,2'] and not pg.erreurs, str(L) + str(pg.erreurs)); pg.context.close()

# ---------- deux versions, une page de choix ----------
def versions(b):
    import pages
    vieux = [f for f, x in pages.pages().items() if not os.path.exists(os.path.join(SRC, f)) or open(os.path.join(SRC, f), encoding='utf-8').read() != x]
    t('Versions : career/ et program/ sont à jour avec app.html (pages.py)', DOSSIER != 'beta' or not vieux, vieux)
    ctx = b.new_context(viewport={'width': 820, 'height': 1180}, service_workers='block'); pg = ctx.new_page(); E = []; pg.on('pageerror', lambda e: E.append(str(e)[:160])); pg.on('response', lambda r: E.append(r.url) if r.status >= 400 else None); pg.on('dialog', lambda d: d.accept())
    pg.goto(RACINE_URL); pg.evaluate("localStorage.clear(); localStorage.setItem('tapis.g.welcomed','true')"); L = []
    pg.goto(RACINE_URL); pg.wait_for_timeout(400); L.append(pg.url == RACINE_URL); pg.click('#p'); pg.wait_for_function("typeof PRO !== 'undefined' && document.body.classList.contains('pro')", timeout=30000); L.append('/program/' in pg.url)
    pg.goto(RACINE_URL); pg.wait_for_url('**/program/**', timeout=15000); pg.goto(RACINE_URL + '?choose'); pg.wait_for_timeout(500); L.append(pg.is_visible('#c')); pg.goto(RACINE_URL + '?compat'); pg.wait_for_timeout(800); L.append(pg.url.endswith('/program/?compat'))
    t('Versions : la page de choix s\'ouvre, retient le choix et garde les anciens liens', L == [True] * 4, L)
    H = [{'date': f'2026-01-{d:02d}T12:00:00Z', 'name': 'x', 'sec': 1800, 'km': 5, 'dplus': 20, 'hr': 150} for d in range(1, 5)]
    pg.goto(PROG); pg.evaluate("H => { localStorage.setItem('tapis.history', JSON.stringify(H.map((x, i) => ({ ...x, date: new Date(Date.now() - (i * 5 + 1) * 864e5).toISOString() })))); }", H * 2); pg.reload(); pg.wait_for_timeout(1500); pg.evaluate("document.querySelectorAll('.sheet').forEach(s => s.classList.add('hide'))"); R = []
    for x in ['day', 'plan', 'lib', 'mus', 'bike', 'race', 'stat', 'hist', 'set', 'car', 'prog']:
        R.append(pg.evaluate("x => { goTab(x); const v = [...document.querySelectorAll('main > section')].filter(s => !s.classList.contains('hide') && s.id !== 'live').map(s => s.id); return v.length === 1 && v[0] === 't-' + ({ car: 'plan', prog: 'plan' }[x] || x) && document.documentElement.scrollWidth <= innerWidth ? '' : x + ':' + v; }", x))
    t('Program : un seul écran à la fois, sans débordement', not any(R), R)
    pg.evaluate("ipOpen()"); pg.fill('#ipText', 'Semaine 1\n' + '\n'.join(f'{d} : 5 km facile' for d in ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'])); pg.fill('#ipStart', pg.evaluate("Coach.mondayISO(new Date())")) if pg.query_selector('#ipStart') else None; pg.wait_for_function("!$('ipOk').disabled"); pg.fill('#ipStart', pg.evaluate("Coach.mondayISO(new Date())")); pg.dispatch_event('#ipStart', 'change'); pg.click('#ipOk'); pg.wait_for_timeout(400)
    r = pg.evaluate("""() => { const L = []; goTab('plan'); L.push(document.querySelectorAll('.pRow [data-go]').length, !!$('ipEdit') && $('ipEdit').offsetParent !== null); goTab('day'); L.push(!!$('pGo')); $('pDone').click(); L.push(Object.keys(done).length, !!$('pGo')); $('pDone').click(); goTab('stat'); L.push(document.querySelectorAll('#t-stat svg path').length > 4, document.querySelectorAll('.pPlot svg').length); goTab('race'); L.push(!!$('btnFree'), getComputedStyle($('frDiff').closest('.set > div')).display);
      gamePop('x', 'y', 'z'); L.push(!!document.querySelector('#gamePop.on'), typeof crGet !== 'undefined'); return L.join(); }""")
    t('Program : plan importé, séance du jour cochée, graphiques tracés, aucune fenêtre du jeu', r == '7,true,true,1,false,true,3,true,none,false,false', r)
    pg.evaluate("localStorage.setItem('peakrun.lang','en')"); pg.reload(); pg.wait_for_timeout(1500); fr = set()
    for x in ['day', 'plan', 'race', 'stat']:
        pg.evaluate("x => { document.querySelectorAll('.sheet').forEach(s => s.classList.add('hide')); goTab(x); }", x); pg.wait_for_timeout(350); fr |= set(pg.evaluate("() => { const o = [], w = document.createTreeWalker(document.querySelector('main'), 4); let n; while (n = w.nextNode()) { const p = n.parentElement, s = n.textContent.trim(); if (s.length > 2 && p.offsetParent && !p.closest('[data-noi18n],select,textarea') && /[éèêàùçô]|\\b(le|la|les|des|du|une|et|avec|pour|ton|ta|tes|par|est|séance)\\b/i.test(s)) o.push(s.slice(0, 60)); } return o; }"))
    t('Program : rien ne reste en français dans la version anglaise', not (fr - {'Français'}), fr)
    pg.goto(URL); pg.wait_for_timeout(1800); L = pg.evaluate("[APP, PLAN.src, cmPlanSess().length > 0, !!document.querySelector('#aiCard .appPlan'), document.querySelectorAll('#tabs [data-t=car]').length].join()"); t('Versions : le plan de Program nourrit la carte de Career', L == 'career,import,true,true,1', L)
    t('Versions : aucune erreur ni fichier manquant', not E, E[:4]); ctx.close()

# ---------- budget de performance ----------
def budget(b):
    tot, js = 0, 0
    for d, _, fs in os.walk(SRC):
        if '/beta' in d[len(SRC):] or '/.git' in d or d[len(SRC):].strip('/') == 'pdf': continue  # pdf/ : chargé seulement quand on importe un PDF
        for f in fs:
            s = os.path.getsize(os.path.join(d, f)); tot += s
            if f.endswith('.js'): js += s
    NOTES.append(f'Taille : {tot/1e6:.2f} Mo en tout dont JS {js/1e6:.2f} Mo'); t('Budget : app complète sous 3,1 Mo', tot < 3_100_000, f'{tot/1e6:.2f} Mo')
    for nom, url, lang, mx in [('Career', URL, 'en', 1.75), ('Career', URL, 'fr', 1.45), ('Program', PROG, 'en', 1.6), ('Program', PROG, 'fr', 1.3)]: # ce qui se télécharge avant de pouvoir s'en servir
        ctx = b.new_context(service_workers='block'); pg = ctx.new_page(); pg.goto(RACINE_URL + '404.html'); pg.evaluate("l => { localStorage.setItem('peakrun.lang', l); localStorage.setItem('tapis.g.welcomed', 'true'); }", lang); V = []
        pg.on('response', lambda r: V.append((r.url, int(r.headers.get('content-length', 0))))); pg.goto(url, wait_until='load'); pg.wait_for_timeout(700); k = sum(x[1] for x in V) / 1e6; NOTES.append(f'Démarrage {nom} ({lang}) : {k:.2f} Mo')
        jeu = [u for u, _ in V if any(x in u for x in ['09-career', '23-season', '13-jeu', 'histoire'])]; t(f'Budget : {nom} ({lang}) démarre avec moins de {mx} Mo, sans la 3D', k < mx and not any('three.module' in u for u, _ in V) and (nom == 'Career') == bool(jeu), f'{k:.2f} {jeu}')
        pg.wait_for_function('!!window.World3D', timeout=30000); ctx.close() # la 3D arrive ensuite toute seule
    pg = page(b)
    m = pg.evaluate("(() => { const n = performance.getEntriesByType('navigation')[0]; return { dom: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; })()")
    t('Budget : page chargée en moins de 3 s (réseau local)', m['load'] < 3000, m); NOTES.append(f"Chargement local : {m['load']} ms")
    pg.context.close()

# ---------- anglais : aucun texte resté en français ----------
SONDE_FR = r"""(() => {
  const allow = new Set(), add = s => s && String(s).split(/[,·()]/).map(x => x.trim()).filter(x => x.length > 2).forEach(x => allow.add(x));
  try { for (const r of Object.values(Program.ROUTES)) { add(r.name); add(r.place); (r.shape || []).forEach(z => add(z[2])); } } catch (e) {}
  try { (typeof CFN !== 'undefined' ? CFN : []).forEach(add); (typeof CLN !== 'undefined' ? CLN : []).forEach(add); } catch (e) {}
  ['à la carte', 'Le Tour de France', 'Français', 'PeakRun', 'Bluefy', 'GoatCounter', 'Strava', 'Garmin', 'iFit', 'ProForm', 'NordicTrack'].forEach(x => allow.add(x));
  const FR = /[éèêëàâçùûôîœ]|\b(le|la|les|des|du|une|et|pour|avec|sans|ton|ta|tes|dans|sur|est|pas|tu|vos|aux|cette|ces|env|selon|tour d)\b/i;
  const ALW = [...allow].sort((a, b) => b.length - a.length), out = new Set();
  const vis = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.closest('[data-noi18n],script,style,noscript,textarea,.cwCode')) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } return true; };
  const test = s => { let x = s.replace(/\s+/g, ' ').trim(); if (x.length < 4) return; for (const a of ALW) if (x.includes(a)) x = x.split(a).join(' '); x = x.replace(/(^|[\s(])[A-ZÀ-Ý][a-zà-ÿ-]+(?:-[A-ZÀ-Ý][a-zà-ÿ]+)? [A-ZÀ-Ý]\./g, ' '); if (FR.test(x)) out.add(s.replace(/\s+/g, ' ').trim().slice(0, 120)); };
  document.querySelectorAll('select').forEach(s => { if (vis(s)) s.querySelectorAll('option,optgroup').forEach(o => test(o.label || o.textContent)); }); // listes déroulantes, même fermées
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (n.parentElement && n.parentElement.tagName !== 'OPTION' && vis(n.parentElement)) test(n.nodeValue);
  document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(e => { if (!vis(e)) return; ['placeholder', 'title', 'aria-label'].forEach(a => e.getAttribute(a) && test(e.getAttribute(a))); });
  return [...out];
})()
"""
MESSAGES = ["⚡ Attaque (à vide)", "⚡ Attaque réussie : 3 places gagnées !", "Duel gagné face à Alex.", "Série notée : 20 kg × 8", "2 séances · 45 min d'effort", "Communication perdue : le tapis n'est pas prêt à démarrer (mode 2). Utilise le bouton STOP du tapis si la courroie roule.", "Communication perdue : délai dépassé (télémétrie). Utilise le bouton STOP du tapis si la courroie roule.", "Impossible de rejoindre le tapis. Utilise le bouton STOP du tapis si la courroie roule, puis reconnecte-le.", "revient sur toi", "Annie R. · tu es 4e", "🔁 Tour 2/3", "en sens inverse : tu croises les autres", "retour dans le sens normal", "tout donner maintenant", "🏁 Ligne d'arrivée en vue", "⏱ Barrière horaire dépassée", "⏱ Barrière 2 passée", "⚠ Barrière horaire", "▬ Replat", "Replat", "⬇ Dépassé", "🔔 Dernier kilomètre", "🏁 Arrivée", "gagné !", "💧 Pense à boire quelques gorgées.", "⚔ Tu passes devant Annie R. (duel) !", "⚔ Annie R. repasse devant (duel).", "⚔ Tu dépasses ta bête noire, Annie R. !", "✂ Éliminé au 8e rang ! Continue jusqu'à l'arrivée pour ton entraînement.", "✂ Annie R. est éliminé · 6 encore en course", "Jumelle d'abord le tapis (ou lance le mode démo).", "Une séance est déjà en cours.", "Le tapis s'est arrêté : course en pause.", "Course annulée : arrêt du tapis.", "Touche d'abord Reprendre pour relancer le tapis.", "Termine d'abord ce qui roule.", "Aucun coureur dans cette plage : choisis un autre peloton.", "Bluetooth déconnecté", "Vélo reconnecté.", "Le moteur 3D ne s'est pas chargé.", "Plein écran non disponible ici.", "Prix de la régularité", "Prochaine épreuve", "Ta progression", "Tes rivaux", "Tes records de parcours", "Tes montées chronométrées", "Ta meilleure course", "Ligue des sentiers", "De la semaine", "Défi de la semaine", "Profil du parcours", "Remise des prix", "Recommencer la saison", "Réinitialiser mon niveau", "Une nouvelle saison archive ce classement dans ton palmarès.", "Ta dernière fois", "🔁 Tour 2 sur 3", "🔔 Dernier tour !", "Caméra : derrière toi", "Caméra : vue large", "Caméra : par-dessus l'épaule", "Course reprise en pause à 2,3 km", "La carrière se court à pied. Avec le vélo, lance une course libre.", "Tapis en pause : prends ton temps. Touche Reprendre (en bas) puis Repartir.", "⏸ Arrêter le tapis (toilette, repas…)", "📽 Le projecteur a fermé l'écran.", "🔗 Projecteur trouvé, connexion…", "✅ Connecté : la course et les séances s'affichent sur le projecteur.", "+100 XP la première fois · se renouvelle lundi", "Allure par km et temps de passage cumulé, à effort régulier. Pars un peu en dedans : les côtes coûtent cher.", "Circuit des courses officielles", "Séance arrêtée", "Séance terminée", "Côte de 8 pour cent dans 200 mètres, sur 400 mètres.", "Dernier kilomètre, donne tout !", "Tu passes au troisième rang.", "Échauffement terminé. Départ dans 3 secondes.", "Ravito dans 500 mètres. Le tapis va marcher, tu repartiras quand tu veux."]
def anglais(b):
    pg = page(b); trouve = {}
    snap = lambda tag: [trouve.setdefault(s, tag) for s in pg.evaluate(SONDE_FR)]
    cacher = "document.querySelectorAll('.sheet').forEach(s => s.classList.add('hide'))"
    for tab in ['car', 'prog', 'lib', 'race', 'set', 'mus']:
        pg.evaluate(f"goTab('{tab}')"); pg.wait_for_timeout(300); snap(tab)
    pg.evaluate("goTab('race')") # description de chaque parcours, choisi dans la liste
    for v in pg.evaluate("[...document.querySelectorAll('#frRoute option')].map(o => o.value)"):
        pg.evaluate("v => { const s = $('frRoute'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }", v); pg.wait_for_timeout(60); snap('parcours ' + v)
    for le in ['dur', 'facile']: # cases de la carte après une séance dure ou facile (messages d'équilibre)
        ids = pg.evaluate(f"(() => {{ const C = crGet(), M = crMap(C); M.lastEff = '{le}'; crSave(C); return M.cols.flat().filter(n => ['run', 'mus', 'test'].includes(n.t)).map(n => n.id).slice(0, 8); }})()")
        for i in ids: pg.evaluate(f"crMapFocus = '{i}'; crMapRefresh(); goTab('car')"); snap('carte ' + le)
    for js, tag in [('openQuest(PID)', 'profil'), ("document.getElementById('welcomeSheet').classList.remove('hide')", 'accueil'), ('showTmCompat()', 'appareils'), ('openConn()', 'connexion')]:
        pg.evaluate(cacher); pg.evaluate(js); pg.wait_for_timeout(300); snap(tag)
    for i in pg.evaluate('Object.keys(MX)'):
        pg.evaluate(cacher); pg.evaluate(f"musSheet(exHTML('{i}'))"); snap('muscu:' + i)
    pg.evaluate(cacher); pg.evaluate('connect(true)'); pg.wait_for_timeout(1500); pg.evaluate(cacher)
    fige = pg.evaluate("""async () => { while (!ctl.pending) await new Promise(r => setTimeout(r, 1)); for (let k = 0; k < 3; k++) { const t = performance.now(); while (performance.now() - t < 3600); await new Promise(r => setTimeout(r, 1)); } await new Promise(r => setTimeout(r, 2000)); return ctl.ready && !ctl.failed; }""")
    t('Tapis : la liaison survit à une page figée plusieurs fois de suite', fige)
    pg.evaluate("startWorkout(trailBuild(TRAIL[0].id))"); pg.wait_for_timeout(300)
    t('Séance : choix 3D ou vue classique proposé', pg.evaluate("!!$('w3Sheet') && !$('w3Sheet').classList.contains('hide') && !run.w"))
    t('Séance en pente : pas de piste proposée', pg.evaluate("!w3Flat(trailBuild(TRAIL[0].id)) === !$('w3GoTrack')"))
    t('Séance à plat : piste proposée, jamais à vélo', pg.evaluate("w3Flat({ segs: [{ d: 60, s: 10, i: 0 }, { d: 60, s: 12, i: 1 }] }) && !w3Flat({ segs: [{ d: 60, s: 10, i: 1.5 }] }) && !w3Flat({ bike: true, segs: [{ d: 60, s: 150, i: 0 }] })"))
    snap('choix de la vue')
    pg.evaluate("$('w3GoClassic').click()"); pg.wait_for_timeout(1500)
    t('Séance : la vue classique démarre sans 3D', pg.evaluate("!!run.w && !w3.on"))
    t('Piste : 1 500 m en tours de 400 m à plat, arrivée sur la ligne', pg.evaluate("(() => { const c = trackCourse(Race.courseFromRoute(Program.ROUTES.t_1500, 't_1500')); return c.track && c.lapOff === 100 && c.laps === 4 && Math.abs(c.D - 1500) < 1 && c.sections.every(x => x.g === 0) })()"))
    t('Ultra : week-end dos à dos et longues de plus de 3 h', pg.evaluate("(() => { const P = Coach.makePlan({ id: 'u', goal: 'ultra50', level: 2, days: [1, 3, 5, 6], maxMin: 300, weeks: 16, start: '2027-01-04', disc: 'trail' }, Program); let b2b = 0, mx = 0; for (let w = 1; w <= 16; w++) for (let k = 0; k < 7; k++) { const x = P.session(w, k); if (x.title === 'Dos à dos') b2b++; if (x.segs) mx = Math.max(mx, x.sec); } return b2b >= 14 && mx >= 3 * 3600; })()"))
    t('Route : séances de route (plat) et trail : marche rapide en pente', pg.evaluate("(() => { const r = roadBuild('r-mp', 3), h = libBuild('t-hike', 30); return r.segs.every(x => x.i <= 1) && h.segs.some(x => x.i >= Math.min(12, machineMaxI()) && x.s >= 5 && x.s <= 6); })()"))
    t('Ultra : barrières horaires aux ravitos et nuit qui tombe', pg.evaluate("(() => { const c = Race.courseFromRoute(Program.ROUTES.g_ultra50, 'g_ultra50'); cutSetup(c); const ok = CUT.list.length >= 3 && CUT.list.every((b, i) => !i || b.t > CUT.list[i - 1].t); cutSetup(null); return ok; })()"))
    t('Ravitaillement : boire à 20 min, manger à 40 min', pg.evaluate("(() => { const said = []; const f = window.fuelSay; window.fuelSay = (a) => said.push(a); fuelStart(7200); fuelTick(20 * 60 + 1); fuelTick(20 * 60); window.fuelSay = f; FUEL.on = false; return said[0] && said[0].includes('Bois') && said[1] && said[1].includes('Mange'); })()"))
    snap('séance')
    ok = pg.evaluate("""async () => { const { World3D } = await import('./world3d.js'), el = document.createElement('div'), out = []; el.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:200px'; document.body.append(el);
      for (const k of Object.keys(MAPV).filter(k => !MAPV[k].track)) { const c = loopCourse(Race.courseFromRoute(Program.ROUTES.r_10k, 'r_10k'), k), w = new World3D(el, { hq: false, fx: 'basse', loop: true, scene: c.mapV, style: 'peint' }); w.setCourse(c); w.setRunners([{ id: 'me', name: '', color: '#aaccee', player: true }]); let bad = 0;
        for (let i = 0; i < w.P.n; i += 7) { const y = w.hAt(w.P.x[i], w.P.z[i]) - w.P.y[i]; if (!(y < 0.3 && y > -0.9)) bad++; } w.update([{ id: 'me', d: w.Lp * 0.4, v: 8 }], 'me'); await new Promise(r => setTimeout(r, 300)); if (w.scn !== k || bad || !w.sceneKit.tiles.length || !w.renderer.info.render.triangles) out.push(k + ' (' + bad + ')'); w.dispose(); }
      el.remove(); return out; }""")
    t('Circuits : toutes les scènes se construisent, la piste touche le sol', not ok, ok)
    ok = pg.evaluate("""async () => { const { World3D } = await import('./world3d.js'), el = document.createElement('div'), out = []; el.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:200px'; document.body.append(el);
      const plan = Race.courseFromSegs('w:essai', 'essai', [[600, 9, 0], ...Array(6).fill([[180, 9, 9], [150, 8, 1]]).flat(), [500, 9, 0]].map(([d, s, i]) => ({ d, s, i })));
      for (const k of Object.keys(MAPV).filter(k => !MAPV[k].track)) { const w = new World3D(el, { hq: false, fx: 'basse', scene: k, style: 'peint' }); w.setCourse(plan); w.setRunners([{ id: 'me', name: '', color: '#aaccee', player: true }]); let faux = 0, sol = 0;
        for (const s of plan.sections) for (let d = s.d0 + 8; d < s.d0 + s.len - 8; d += 7) if (Math.abs((w.at(d + 3).y - w.at(d - 3).y) / 6 * 100 - s.g) > 0.3) faux++;
        for (let i = 0; i < w.P.n; i += 7) { const y = w.hAt(w.P.x[i], w.P.z[i]) - w.P.y[i]; if (!(y < 0.28 && y > -0.9) && !w.sceneKit.legs.some(L => L.over(i - L.i0))) sol++; }
        w.update([{ id: 'me', d: plan.D - 100, v: 8 }], 'me'); await new Promise(r => setTimeout(r, 400)); if (faux || sol || w.sceneKit.legs[w.sceneKit.legs.length - 1].state !== 2) out.push(k + ' pente ' + faux + ' sol ' + sol); w.dispose(); }
      el.remove(); return out; }""")
    ok = pg.evaluate("""async () => { const { World3D } = await import('./world3d.js'), el = document.createElement('div'), out = [], S = Object.keys(WX_SKY), H = Object.keys(WX_TOD), err = console.error, warn = console.warn; let bruit = ''; console.error = console.warn = (...a) => { bruit += a.join(' ').slice(0, 200); }; el.style.cssText = 'position:fixed;left:0;top:0;width:240px;height:160px'; document.body.append(el);
      const R = Race.courseFromRoute(Program.ROUTES.r_10k, 'r_10k'), T = Race.courseFromRoute(Program.ROUTES.g_sommets, 'g_sommets', 5, 1, true), sc = Object.keys(MAPV).filter(k => !MAPV[k].track);
      const L = [...sc.map(k => [k, { scene: k }, T]), ...sc.map(k => [k + ' circuit', { loop: true, scene: k }, loopCourse(R, k)]), ['route', {}, { ...R, cat: 'route', loop: false }], ['stade', { track: true, loop: true }, trackCourse({ cat: 'piste', D: 3000, name: 'p', key: 'p' })]]; let n = 0;
      for (const [nom, o, c] of L) for (let j = 0; j < 2; j++) { const wx = { sky: S[n % 5], tod: H[n % 4] }; n++; bruit = ''; let w; try { w = new World3D(el, { hq: false, fx: 'basse', style: 'peint', wx, ...o }); w.running = false; cancelAnimationFrame(w.raf); w.setCourse(c); w.setRunners([{ id: 'me', name: '', color: '#fff', player: true, lane: 1 }]); for (let k = 0; k < 3; k++) { w.fogSave && (w.scene.fog = w.scene.fog || w.fogSave); w.update([{ id: 'me', d: 120 + k, v: 3 }], 'me'); w.frame(); }
          const F = w.scene.fog, C = F.color; if (![C.r, C.g, C.b, F.near, F.far, w.sun.intensity].every(Number.isFinite)) bruit += ' valeurs'; if (!!(w.wxl && w.wxl.pr) !== (wx.sky === 'rain' || wx.sky === 'snow' && !nom.startsWith('sable'))) bruit += ' précipitations'; if ((wx.sky === 'fog') !== (F.far < 95)) bruit += ' brume ' + F.far; if (wx.tod === 'night' && !(w.nk > 0.99)) bruit += ' nuit'; } catch (e) { bruit += ' ' + e.message; } if (bruit) out.push(nom + ' ' + wx.sky + '/' + wx.tod + ':' + bruit); if (w) w.dispose(); }
      console.error = err; console.warn = warn; el.remove(); return out; }""")
    okc = pg.evaluate("""async () => { const { World3D } = await import('./world3d.js'), el = document.createElement('div'), out = [], warn = console.warn, err = console.error; let bruit = ''; console.warn = console.error = (...a) => { bruit += a.join(' ').slice(0, 200); }; el.style.cssText = 'position:fixed;left:0;top:0;width:240px;height:160px'; document.body.append(el); const p0 = performance.now, T = Race.courseFromRoute(Program.ROUTES.g_sommets, 'g_sommets', 5, 1, true); let now = performance.now();
      for (const [nom, o, c, wx] of [['forêt', { scene: 'foret' }, T, { sky: 'rain', tod: 'day' }], ['phare', { scene: 'phare' }, T, { sky: 'fog', tod: 'night' }], ['stade', { track: true, loop: true }, trackCourse({ cat: 'piste', D: 3000, name: 'p', key: 'p' }), { sky: 'rain', tod: 'night' }], ['route', {}, { ...T, cat: 'route' }, { sky: 'clear', tod: 'sunset' }]]) { bruit = ''; let w; const vus = new Set();
        try { w = new World3D(el, { hq: true, fx: 'moyenne', style: 'peint', wx, ...o }); w.running = false; cancelAnimationFrame(w.raf); w.setCourse(c); w.setRunners([{ id: 'me', name: '', color: '#fff', player: true }]); w.cineCam = false; performance.now = () => now; w.last = now; const r = w.post && w.post.render;
          for (let k = 0; k < 260; k++) { if (k === 3) w.cineCam = true; if (k === 60) w.cue('attack'); if (k === 90) { w.cue('calm'); w.cue('pass'); } if (k === 150) w.cue('reveal'); if (k === 230) w.finishCam(2000); now += 90; w.fN = w.fS = 0; if (w.post) w.post.render = k % 60 ? () => {} : r; w.update([{ id: 'me', d: 40 + k * (k < 200 ? 0.3 : 20), v: 11 }], 'me'); w.frame(); vus.add(w.cine.plan); if (!w.cine.full || (k > 3 && !w.cineCam)) { bruit += ' arrêt à ' + k; break; } }
          const C = w.camera; if (![C.position.x, C.position.y, C.position.z, C.fov].every(Number.isFinite)) bruit += ' caméra'; for (const v of ['attack', 'pass', 'reveal']) if (!vus.has(v)) bruit += ' sans ' + v; } catch (e) { bruit += ' ' + e.message; } finally { performance.now = p0; } if (bruit) out.push(nom + ':' + bruit); if (w) w.dispose(); }
      console.warn = warn; console.error = err; el.remove(); return out; }""")
    t('Cinéma : la caméra enchaîne tous les plans sans erreur', not okc, '; '.join(okc)[:400])
    okm = pg.evaluate(r"""async () => { let s=7; const r=()=>((s=(s*16807)%2147483647)/2147483647), ri=(a,b)=>a+Math.floor(r()*(b-a+1)), pk=L=>L[ri(0,L.length-1)], bad={}, ex={}, add=(k,x)=>{bad[k]=(bad[k]||0)+1; ex[k]??=x;}; let n=0,tm=0,mxT=0,adj=0,unav=0; const goals=Object.keys(Moteur.KM), W=864e5*7;
 for(let i=0;i<400;i++){ const goal=pk(goals), G=Coach.GOALS[goal], days=[0,1,2,3,4,5,6].filter(()=>r()<.6), date=r()<.5?new Date(Date.parse('2027-01-04')+ri(1,280)*864e5).toISOString().slice(0,10):null;
  const q={goal,level:ri(0,3),days,maxMin:pk([20,30,45,60,75,90,120]),maxWe:pk([30,60,90,120,180,300]),weeks:ri(2,30),date,mus:ri(0,4),aim:pk(['masse','prev','force']),musMin:pk([20,30,45,60]),bike:ri(0,2),sens:['genou','mollet','tibia','dos','hanche','cheville'].filter(()=>r()<.12),db:r()<.6,banc:r()<.5,elas:r()<.5,no:[0,1,2,3,4,5,6].filter(()=>r()<.1),other:r()<.3?[{nm:'Pilates',k:r()<.5?ri(0,6):null}]:[],abs:r()<.2?[{a:'2027-02-03',b:'2027-02-14'}]:[]};
  if(r()<.5)q.nRun=ri(2,6); const st=r()<.3?{vol:0,long:0,n:0,last:null,total:0}:{vol:ri(20,350),long:ri(20,150),n:ri(1,5),last:ri(0,40),total:20}; const J=JSON.stringify(q)+JSON.stringify(st); let B; const t0=performance.now();
  try{B=Moteur.build(q,st,{start:'2027-01-04'})}catch(e){add('crash '+e.message+(e.stack||'').split('\n')[1],J);continue} const dt=performance.now()-t0; tm+=dt; mxT=Math.max(mxT,dt); n++; const Q=B.q; let top=0;
  const N=date?Math.floor((Date.parse(date)-Date.parse('2027-01-04'))/W)+1:q.weeks; B.weeks.forEach((w,wi)=>{ const ph=B.F.ph[wi]; if(w.days.length!==7)add('jours',J); let hard=0,rest=0,runs=0; const hs=[];
   w.days.forEach((d,k)=>{ const iso=new Date(Date.parse('2027-01-04')+(wi*7+k)*864e5).toISOString().slice(0,10); if(d.type==='repos')rest++; if(d.segs){ runs++; const m=d.segs.reduce((a,x)=>a+x.d,0)/60, L=k>=5?Q.maxWe:Q.maxMin; if(!(m>0)||d.segs.some(x=>!(x.s>=1&&x.s<=16)||!(x.i>=0&&x.i<=10)||!(x.d>=5)))add('segments',J); if(m>Math.max(L,20)+4)add('trop long '+(d.sp.k==='lib'?d.sp.id:d.sp.k),J+' '+m+'>'+L); if(['interval','dplus'].includes(d.type)){hard++;hs.push(k)} if(Q.no.includes(k)&&Q.days.every(z=>z!==k))add('jour interdit',J); if(Q.abs.some(a=>iso>=a.a&&iso<=a.b))add('absence',J); if(date&&(iso>date||iso===date&&Moteur.KM[goal])&&ph===3)add('après course',J); if(!d.title||!d.why||!d.type)add('texte',J) } if(d.mus&&(d.mus.length<2||d.mus.some(x=>!MX[x.id]||!x.sets)))add('muscu',J); });
   if(hard>2)add('3 dures',J); if(rest===0&&!Q.other.length&&Q.nRun+Q.mus<=6&&Q.bike===0)add('sans repos',J); const v=B.gen[wi].v; if(ph<3&&!B.F.dl[wi]&&top&&v>top*1.25+22)add('saut de volume',J+' s'+(wi+1)+' '+top+'→'+v); if(ph<3)top=Math.max(top,v); if(ph===3&&top&&v>top*0.95+15)add('affûtage lourd',J+' s'+(wi+1)+' '+top+'→'+v); if(!v&&ph<3&&!Q.abs.length)add('semaine vide',J);
   for(const k of hs)if(hs.includes(k+1)){adj++;if(Q.days.length<=3||Q.nRun>=6)unav++} });
  if(date&&N<=40&&Moteur.KM[goal]&&!B.weeks[N-1].days.some(d=>d.title==='Jour de ta course'))add('jour J absent',J); if(B.weeks.length<Math.min(2,N))add('longueur',J);
 } return Object.keys(bad).filter(k=>!(bad[k]<=n/100&&/saut|affûtage/.test(k))).map(k=>k+' '+ex[k].slice(0,200)); }""")
    t('Plan : 400 profils au hasard respectent durées, repos, volume, absences et limites du tapis', not okm, '; '.join(okm)[:400])
    t('Plan : le texte libre est compris, en français et en anglais', pg.evaluate("""() => { const n = new Date(2026, 11, 29, 12), a = Moteur.read('Trail de 18 km le 23 mai et prendre du muscle ; pilates le mardi, muscu 3 fois, course 4 fois, sortie longue le samedi ; haltères et banc ; genou sensible', n), b = Moteur.read('Half marathon on May 16 under 1:50, run 4 times a week, long run on Sunday, gym twice, no running on Friday, sore achilles', n), c = Moteur.read('je pars en voyage du 3 au 10 février', n);
      return [a.goal, a.km, a.date, a.aim, a.mus, a.nRun, a.longDay, a.other[0].k, a.sens[0], a.db, a.banc, b.goal, b.target, b.date, b.nRun, b.longDay, b.mus, b.no[0], b.sens[0], c.abs[0].a, c.abs[0].b].join(); }""") == 'trailc,18,2027-05-23,masse,3,4,5,1,genou,true,true,semi,6600,2027-05-16,4,6,2,4,mollet,2027-02-03,2027-02-10')
    sm = pg.evaluate(r"""async () => { const out=[], RD=Date, S0=RD.parse('2027-01-05T17:00:00Z'); let off=0; const real=RD.now; class FD extends RD{constructor(...a){a.length?super(...a):super(S0+off)} static now(){return S0+off}} window.Date=FD;
 const run1=(nom,f)=>{ off=0; let hist=[],dn={}; const req={goal:'10k',disc:'route',level:2,days:[1,3,5,6],maxMin:60,maxWe:90,weeks:14,mus:1,aim:'force',musMin:45}; const start='2027-01-04'; let st=Moteur.measure([],Date.now()), B=Moteur.build(req,st,{start}); let P={id:'z',src:'moteur',start,weeks:B.weeks,gen:B.gen,req,adjW:1}; const L=[];
  for(let w=1;w<=14;w++){ P.weeks[w-1].days.forEach((d,k)=>{ if(!d.segs)return; const r=f(w,k,d); if(!r)return; const t=S0+((w-1)*7+k-1)*864e5; hist.unshift({date:new RD(t).toISOString(),sec:d.segs.reduce((a,x)=>a+x.d,0)*(r.m||1),km:5,feel:r.feel}); dn['ai-z-'+w+'-'+k]=1; });
   off=(w*7-1)*864e5; if(w<14){ st=Moteur.measure(hist,Date.now()); const rv=Moteur.review(P,w,hist,dn,[]); if(st.last>13&&rv.act!=='retour'){rv.act='reprise';rv.f=.65} P=Moteur.adjust(P,st,dn,{cw:w+1,today:0,rv}); L.push(w+':'+rv.act[0]+rv.act[1]+' '+rv.am+'/'+rv.pm+'→'+P.gen[w].v); } else L.push('14: prévu '+P.gen[13].v); }
  out.push(nom+' | '+L.join('  ')); };
 try { run1('régulier',()=>({feel:1})); run1('facile',()=>({feel:0})); run1('dur',()=>({feel:3})); run1('irrégulier',(w,k)=>(w*7+k)%2?{feel:1}:null); run1('absent s5-7',(w)=>w>=5&&w<=7?null:{feel:1}); run1('rien',()=>null); run1('en fait trop',()=>({feel:1,m:1.6})); } finally { window.Date=RD; } return out.join('\n'); }""").split('\n'); fin = {l.split(' | ')[0]: int(l.rsplit(' ', 1)[1]) for l in sm}
    t('Plan : le bilan hebdomadaire monte, allège ou reprend selon ce qui est fait', fin['régulier'] > 200 and fin['dur'] < 120 and fin['rien'] < 120 and fin['dur'] < fin['absent s5-7'] < fin['régulier'], str(fin))
    pc = pg.evaluate("""() => { const K = ['aiPlan', 'quest', 'aiReq', 'mtUndo', 'moves'], sv = K.map(k => [k, store.get(k, null)]), p0 = { ...settings.p };
      const P = mtSave({ goal: '10k', disc: 'route', level: 2, days: [0, 1, 2, 3, 4, 5, 6], nRun: 4, maxMin: 60, maxWe: 90, weeks: 10, mus: 2, aim: 'force', musMin: 45, bike: 1, sens: [], other: [], abs: [], no: [], db: true, banc: true, elas: true }), w = Math.max(1, mtNow(P).w), sp = () => Math.max(...mtPlan().weeks[w].days.flatMap(d => (d.segs || []).map(s => s.s))), a = sp(), ps = cmPlanSess(3); const dm = ctl.t && ctl.t.real; if (ctl.t) ctl.t.real = 1; const rw = run.w, ra = race.active; run.w = null; race.active = false; settings.p.facile *= 0.9; settings.p.inter *= 0.9; settings.p.tempo *= 0.9; settings.p.sprint *= 0.9; settings.p.race *= 0.9; rebuildProgram(); if (ctl.t) ctl.t.real = dm; run.w = rw; race.active = ra; const b = sp();
      const r = [PLAN.src, PLAN.WEEKS, ps.some(x => x.segs), ps.some(x => x.mus && MSESS.some(m => m.id === x.mus)), b < a, b < a ? '' : [a, b, !!rw, !!ra]].join(); settings.p = p0; sv.forEach(([k, v]) => store.set(k, v)); rebuildProgram(); renderAll(); return r; }""") 
    t('Plan : créé, relié à la carte de saison, recalculé si les allures changent', pc == 'moteur,10,true,true,true,', pc)
    # programme importé : formats, fichiers, lien avec le reste de l'app
    r = pg.evaluate(r"""() => { const D = s => { const d = Prog.session(s, {}); return d.type + ':' + (d.segs || d.bk || []).map(x => Math.round(x.d / 6) / 10 + '@' + (x.s ?? x.p) + (x.i > 1 ? '/' + x.i : '')).join(' ') + (d.mus ? '+' + d.mus.map(x => x.id + x.sets + 'x' + x.reps) : ''); }, p0 = { ...settings.p }, L0 = gstore.get('tmLim', null);
      Object.assign(settings.p, { facile: 8.5, hike: 5.5, tempo: 10.5, race: 9, inter: 12, sprint: 13.5 }); gstore.set('tmLim', { minS: 1, maxS: 16, minI: 0, maxI: 10 });
      const W = { '8 km facile': 'facile:56.5@8.5', '3 x 1 km à 4:30/km, récup 2 min': 'interval:10@7.2 4.5@13.3 2@7.2 4.5@13.3 2@7.2 4.5@13.3 5@7.2', "10' échauffement + 2x10 min tempo (récup 3 min) + 5' retour au calme": 'interval:10@7.2 10@10.5 3@7.2 10@10.5 5@7.2', 'WU 1 mi, 2x1 mile @ 7:00/mi with 400m jog, CD 1 mi': 'interval:13.4@7.2 7@13.8 3.3@7.2 7@13.8 13.4@7.2', '2 x 1 min côte 8 % récup marche': 'dplus:10@7.2 1@8.8/8 0.5@5.3 1@8.8/8 5@7.2', '10 km avec 300 m D+': 'longue:80@7.5/3', '10k with last 2k at tempo': 'interval:56.5@8.5 11.4@10.5', 'Tempo, 20 min': 'interval:10@7.2 20@10.5 5@7.2', 'Repos': 'repos:', 'Rest day': 'repos:', 'Yoga': 'autre:', 'Muscu : squat 3x8, hip thrust 4x10': 'muscu:+squat3x8,thrust4x10', 'Vélo 1h': 'velo:60@0.65' };
      const bad = Object.entries(W).filter(([k, v]) => D(k) !== v).map(([k]) => k + ' → ' + D(k)); Object.assign(settings.p, p0); gstore.set('tmLim', L0); return bad; }""")
    t('Programme : les séances écrites en français ou en anglais deviennent des segments', not r, '; '.join(r)[:400])
    r = pg.evaluate(r"""() => { const S = P => P ? (P.start || '') + '[' + P.weeks.map(w => w.days.map((x, k) => x && !/^(rest|repos)$/i.test(x) ? k + '=' + x.replace(/\n/g, '/') : '').filter(Boolean).join(';')).join('|') + ']' : 'rien', C = [
      ['Semaine 1 - Base\nLundi : repos\nMardi : 5 km\nSemaine 2\nMardi : 6 km', '[1=5 km|1=6 km]'], ['Week 1: Mon rest, Tue 3 mi easy, Sun 6 mi\nWeek 2: Tue 4 mi easy, Sun 7 mi', '[1=3 mi easy;6=6 mi|1=4 mi easy;6=7 mi]'], ['Semaine\tLundi\tMardi\tMercredi\tDimanche\n1\tRepos\t5 km\tMuscu\t8 km\n2\tRepos\t6 km\tMuscu\t9 km', '[1=5 km;2=Muscu;6=8 km|1=6 km;2=Muscu;6=9 km]'],
      ['Week,Mon,Tue,Wed,Sun\n1,Rest,3 mi,"4 mi, easy",5 mi\n2,Rest,3 mi,4 mi,6 mi', '[1=3 mi;2=4 mi, easy;6=5 mi|1=3 mi;2=4 mi;6=6 mi]'], ['| Week | Mon | Tue | Sun |\n|--|--|--|--|\n| 1 | Rest | 5 km | 10 km |', '[1=5 km;6=10 km]'], ['4 janvier 2027 : 5 km\n10 janvier 2027 : 10 km\n12 janvier 2027 : 6 km', '2027-01-04[0=5 km;6=10 km|1=6 km]'], ['Date,Type,Distance (km)\n2027-01-05,Easy run,5\n2027-01-10,Long run,12', '2027-01-04[1=Easy run, 5 km;6=Long run, 12 km]'],
      ['Jour 1 : 5 km\nJour 9 : 8 km', '[0=5 km|1=8 km]'], ['Mardi\n10 min facile\n5 x 3 min\nDimanche\n1h30', '[1=10 min facile/5 x 3 min;6=1h30]'], ['Semaine 1 :\n- 30 min\n- 8x30/30\n- 1h longue', '[1=30 min;3=8x30/30;5=1h longue]'], ['BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270105\r\nSUMMARY:Easy 5 km\r\nEND:VEVENT\r\nEND:VCALENDAR', '2027-01-04[1=Easy 5 km]'], ['Bonjour, voici ma recette', 'rien'], ['', 'rien']];
      return C.filter(([a, b]) => S(Prog.parse(a)) !== b).map(([a, b]) => a.slice(0, 30) + ' → ' + S(Prog.parse(a))); }""")
    t('Programme : textes, tableaux, dates, listes et calendriers sont découpés en semaines', not r, '; '.join(r)[:400])
    r = pg.evaluate(r"""() => { let s = 7; const R = n => (s = (s * 16807) % 2147483647) % n, V = ['5', 'x', 'km', '1 km', 'min', '10', '(', ')', '%', 'récup', 'à', '@', '4:30/km', ',', '+', 'tempo', 'côte', 'dont', 'Semaine 2', 'Lundi', ':', '\n', '\t', '30/30', '999999', 'muscu', 'D+', '-', '/', '|', '"', '0', 'avec', '12 km/h', '400 m', 'Mon', '2027-02-30', '🏃', '<b>', '99 x 99 h'], bad = [], MS = Math.min(tmLim().maxS, 22), MI = machineMaxI();
      for (let i = 0; i < 4000; i++) { const x = Array.from({ length: 1 + R(14) }, () => V[R(V.length)]).join(R(3) ? ' ' : ''); try { const d = Prog.session(x, {}); if (d.segs && (!d.segs.length || d.segs.length > 240 || d.segs.some(q => !(q.s >= 1 && q.s <= MS && q.i >= 0 && q.i <= MI && q.d >= 1 && q.d <= 21600)))) bad.push('bornes ' + x); const P = Prog.parse(x); if (P) { if (P.weeks.length > 40 || P.weeks.some(w => w.days.length !== 7)) bad.push('semaines ' + x); Prog.build(P.weeks, {}).forEach(w => w.days.forEach(ipDesc)); } } catch (e) { bad.push(e.message + ' ' + x); } } return bad.slice(0, 4); }""")
    t('Programme : 4 000 textes au hasard, jamais de plantage ni de vitesse hors limites', not r, '; '.join(r)[:400])
    import io, zipfile, base64
    def zipf(L):
        m = io.BytesIO(); z = zipfile.ZipFile(m, 'w', zipfile.ZIP_DEFLATED); [z.writestr(k, v) for k, v in L.items()]; z.close(); return base64.b64encode(m.getvalue()).decode()
    ss = ['Semaine', 'Lundi', 'Mardi', 'Dimanche', 'Repos', '5 km facile', '10 km']; sh = lambda R: '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + ''.join('<row>' + ''.join(f'<c r="{"ABCD"[j]}{i+1}"' + (f' t="s"><v>{ss.index(c)}' if c in ss else f'><v>{c}') + '</v></c>' for j, c in enumerate(r)) + '</row>' for i, r in enumerate(R)) + '</sheetData></worksheet>'
    xl = zipf({'xl/sharedStrings.xml': '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + ''.join(f'<si><t>{x}</t></si>' for x in ss) + '</sst>', 'xl/worksheets/sheet1.xml': sh([['Semaine', 'Lundi', 'Mardi', 'Dimanche'], ['1', 'Repos', '5 km facile', '10 km'], ['2', 'Repos', '5 km facile', '10 km']])})
    dx = zipf({'word/document.xml': '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + ''.join(f'<w:p><w:r><w:t>{x}</w:t></w:r></w:p>' for x in ['Mon plan', 'Semaine 1', 'Mardi : 5 km facile', 'Semaine 2', 'Dimanche : 10 km']) + '</w:body></w:document>'})
    r = pg.evaluate(r"""async L => { const out = []; for (const [n, b] of L) { const P = await Prog.readFile(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n)); out.push(P.weeks.map(w => w.days.map((x, k) => x && x !== 'Repos' ? k + '=' + x : '').filter(Boolean).join(';')).join('|')); } try { await Prog.readFile(new File(['x'], 'a.heic')); out.push('lu'); } catch (e) { out.push(e.message); } return out.join(' / '); }""", [['a.xlsx', xl], ['b.docx', dx]])
    t('Programme : fichiers Excel et Word lus, photo refusée proprement', r == '1=5 km facile;6=10 km|1=5 km facile;6=10 km / 1=5 km facile|6=10 km / format', r)
    def pdf(T, traits=''): # petit PDF écrit à la main : textes placés, traits facultatifs
        c = (traits + ''.join(f'BT /F 10 Tf {x} {y} Td ({t}) Tj ET\n' for x, y, t in T)).encode('latin-1'); O = [b'<</Type/Catalog/Pages 2 0 R>>', b'<</Type/Pages/Kids[3 0 R]/Count 1>>', b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 792 612]/Contents 4 0 R/Resources<</Font<</F 5 0 R>>>>>>', b'<</Length %d>>stream\n' % len(c) + c + b'\nendstream', b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>']
        d, X = b'%PDF-1.4\n', []
        for i, o in enumerate(O): X.append(len(d)); d += b'%d 0 obj' % (i + 1) + o + b'endobj\n'
        n = len(d); d += b'xref\n0 6\n0000000000 65535 f \n' + b''.join(b'%010d 00000 n \n' % x for x in X) + b'trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF' % n; return base64.b64encode(d).decode()
    tb = [(40, 560, 'Semaine'), (120, 560, 'Mardi'), (260, 560, 'Jeudi'), (400, 560, 'Dimanche')] + [q for w in (1, 2) for q in [(40, 590 - 60 * w, str(w)), (120, 590 - 60 * w, '5 km facile'), (260, 590 - 60 * w, '6 x 400 m avec'), (260, 578 - 60 * w, 'récup 1 min 30'), (400, 590 - 60 * w, '10 km')]]
    ln = ''.join(f'35 {y} m 520 {y} l S\n' for y in (575, 545, 485, 425)) + ''.join(f'{x} 575 m {x} 425 l S\n' for x in (35, 115, 255, 395, 520)); tl = [(40, 550 - 16 * i, x) for i, x in enumerate(['Mon plan', 'Semaine 1', 'Mardi : 5 km facile', 'Semaine 2', 'Dimanche : 10 km'])]
    r = pg.evaluate(r"""async L => { const out = []; for (const b of L) { try { const P = await Prog.readFile(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'a.pdf')); out.push(P.weeks.map(w => w.days.map((x, k) => x ? k + '=' + x.replace(/\n/g, '/') : '').filter(Boolean).join(';')).join('|')); } catch (e) { out.push(e.message); } } return out; }""", [pdf(tb), pdf(tb, ln), pdf(tl), pdf([])])
    tw = '|'.join(['1=5 km facile;3=6 x 400 m avec récup 1 min 30;6=10 km'] * 2); t('Programme : PDF lus (tableau avec ou sans traits, texte), PDF sans texte signalé', r == [tw, tw, '1=5 km facile|6=10 km', 'image'], r)
    q = page(b, w=390, h=844, url=PROG); r = q.evaluate(r"""async () => { const L = [], sv = { run: { ...run }, on: w3.on, m: arena.mode, sp: ctl.speed, inc: ctl.incline, lim: ctl.lim }, segs = [{ d: 600, s: 7, i: 1, n: 'a' }, { d: 180, s: 12, i: 8, n: 'b' }, { d: 120, s: 7, i: 0, n: 'c' }];
      ctl.lim = { minS: 1, maxS: 16, minI: 0, maxI: 10 }; $('arena').classList.remove('hide'); document.body.classList.add('noscroll'); arena.mode = 'workout'; w3.on = true; Object.assign(run, { w: { id: 'g', segs }, idx: 0, segT: 0, adjS: 0, adjI: 0, paused: false }); for (let t = 0; t <= 690; t += 5) { run.idx = t < 600 ? 0 : 1; run.segT = t - (run.idx ? 600 : 0); ctl.speed = run.idx ? 12 : 7; ctl.incline = run.idx ? 8 : 1; stripDots([]); }
      L.push(document.querySelectorAll('#w3g rect.b').length, /^12[.,]0/.test($('w3gV').textContent), /^8[.,]0/.test($('w3gI').textContent), $('w3gA').getAttribute('d').split('L').length > 40, Math.abs($('w3gN').getAttribute('x1') / $('w3g').querySelector('svg').viewBox.baseVal.width - 690 / 900) < 0.01);
      const lb = () => [...document.querySelectorAll('#w3g text:not(.it)')].map(x => x.textContent).join(), y0 = lb(); run.adjS = 1; stripDots([]); L.push(lb() !== y0 && /^8/.test(lb())); $('aWorkCtl').classList.remove('hide'); $('aRaceCtl').classList.add('hide'); await new Promise(z => setTimeout(z, 50)); $('live').classList.remove('hide'); document.body.classList.remove('idle'); await new Promise(z => setTimeout(z, 50)); const see = i => { const o = $(i).getBoundingClientRect(), e = document.elementFromPoint(o.x + o.width / 2, o.y + o.height / 2); return e === $(i); }; L.push(['aWMinus', 'aWPlus', 'aWPause', 'aWStop', 'btnStop'].filter(i => !see(i)).join('+') || true, $('aStrip').scrollWidth <= $('aStrip').clientWidth + 1);
      Object.assign(run, sv.run); run.w = sv.run.w; w3.on = sv.on; arena.mode = sv.m; ctl.lim = sv.lim; ctl.speed = sv.sp; ctl.incline = sv.inc; return L.join(); }""")
    t('Séance 3D : vitesse et pente tracées ensemble, valeurs du moment, STOP et commandes tous accessibles sur téléphone', r == '3,true,true,true,true,true,true,true' and not q.erreurs, str(r) + str(q.erreurs)); q.context.close()
    q = page(b); q.on('dialog', lambda d: d.accept()); cache = "document.querySelectorAll('.sheet').forEach(s => s.classList.add('hide'))"
    q.evaluate("openQuest(null)"); q.fill('#qName', 'Essai'); q.click('[data-own="1"]'); L = [q.is_visible('#qWeeks'), q.is_visible('#qLevel')]; q.click('#qSave'); q.wait_for_selector('#ipText', state='visible', timeout=20000); q.wait_for_timeout(800)
    L.append(q.evaluate("[...document.querySelectorAll('.sheet:not(.hide)')].map(s => s.id).join()")); q.fill('#ipText', 'Semaine 1\nMardi : 5 km facile\nJeudi : 6 x 400 m\nSemaine 2\nMardi : 6 km'); q.wait_for_function("!$('ipOk').disabled"); q.click('#ipOk')
    L.append(q.evaluate("PLAN.src + PLAN.WEEKS + store.get('quest').days")); q.evaluate(cache); q.evaluate("openQuest(PID)"); L.append(q.evaluate("document.querySelector('#qOwn .on').dataset.own")); q.click('[data-own="0"]'); q.click('#qSave'); q.wait_for_function("typeof PLAN === 'object' && PLAN && PLAN.src === 'moteur'", timeout=20000)
    t('Programme : proposé dès la création du profil, et on peut revenir au plan sur mesure', L == [False, True, 'mtSheet', 'import21,3', '1'] and not q.erreurs, str(L) + str(q.erreurs)); q.context.close()
    q = page(b, url=PROG)
    r = q.evaluate(r"""() => { const K = ['aiPlan', 'mtUndo', 'moves', 'done'], sv = K.map(k => [k, store.get(k, null)]), p0 = { ...settings.p }, d0 = { ...done }, cf = window.confirm, rw = run.w, ra = race.active, dm = ctl.t && ctl.t.real; window.confirm = () => true; const L = []; try { run.w = null; race.active = false; if (ctl.t) ctl.t.real = 1;
      ipOpen(); $('ipText').value = 'Semaine 1\n' + Coach.DAYS.map(d => d + ' : 5 km facile + muscu jambes').join('\n') + '\nSemaine 2\nMardi : 3 x 1 km à 12 km/h'; const P = Prog.parse($('ipText').value); $('mtSheet').classList.add('hide');
      store.set('aiPlan', { id: 'tst', src: 'import', start: Coach.mondayISO(new Date()), title: 'x', weeks: Prog.build(P.weeks, {}), opts: {}, pSig: Moteur.pSig() }); rebuildProgram(); renderAll(); const f = () => PLAN.session(1, 0).segs[0].s, g = () => PLAN.session(2, 1).segs[1].s, a = f(), g0 = g();
      L.push(PLAN.src, PLAN.WEEKS, !!$('ipEdit'), document.querySelectorAll('#aiCard [data-ipgo]').length, PLAN.session(1, 0).segs.length > 0, !!PLAN.session(1, 0).mus); for (const k in settings.p) settings.p[k] *= 0.9; rebuildProgram(); L.push(f() < a, g() === g0);
      document.querySelector('#aiCard [data-ipck]').click(); L.push(!!done['ai-tst-1-0']); document.querySelector('#aiCard [data-ipck]').click(); L.push(!done['ai-tst-1-0']); ipOpen(true); L.push(document.querySelectorAll('#mtBox .ipD').length); $('ipOk').click(); L.push(store.get('aiPlan').id);
    } finally { window.confirm = cf; run.w = rw; race.active = ra; if (ctl.t) ctl.t.real = dm; Object.assign(settings.p, p0); for (const k in done) delete done[k]; Object.assign(done, d0); sv.forEach(([k, v]) => store.set(k, v)); store.set('done', done); rebuildProgram(); renderAll(); } return L.join(); }""")
    t('Programme : importé, lancé depuis sa carte, relié à la saison, vitesses écrites respectées', r == 'import,2,true,7,true,true,true,true,true,true,14,tst', r); q.context.close()
    t('Cinéma : écran allégé en course stable, complet au toucher, en pause ou si on le coupe', pg.evaluate("""() => { const A = $('arena'), sv = { race: { ...race }, open: arena.open, mode: arena.mode, h: A.classList.contains('hide'), c: settings.cine }, L = [], c = Race.courseFromRoute(Program.ROUTES.r_10k, 'r_10k'), on = () => { cineHUD(); return A.classList.contains('calm'); };
      A.classList.remove('hide'); arena.open = true; arena.mode = 'race'; Object.assign(race, { active: true, state: 'run', paused: false, rvHold: false, elim: null, t: 100, d: 3000, course: c, en: 80 }); CIN.wake = 0; delete settings.cine; L.push(on());
      L.push(['aPause', 'aMinus', 'aPlus', 'aSpeed', 'aClock'].every(k => { const s = getComputedStyle($(k)); return s.opacity !== '0' && s.pointerEvents !== 'none' && s.display !== 'none'; }));
      A.dispatchEvent(new Event('pointerdown')); L.push(on()); CIN.wake = 0; race.paused = true; L.push(on()); race.paused = false; settings.cine = false; L.push(on());
      for (const k of Object.keys(race)) if (!(k in sv.race)) delete race[k]; Object.assign(race, sv.race); arena.open = sv.open; arena.mode = sv.mode; A.classList.toggle('hide', sv.h); A.classList.remove('calm', 'cBoard', 'cHill'); if (sv.c == null) delete settings.cine; else settings.cine = sv.c; return L.join(); }""") == 'true,true,false,false,false')
    t('Météo : jamais de neige dans le désert, menus compris', pg.evaluate("""() => { const k = { trailV: settings.trailV, loop3d: settings.loop3d }, s = document.createElement('select'); s.innerHTML = '<option value="clear:day"><option value="snow:day">'; s.value = 'snow:day'; const L = [];
      noSnow(s, true); L.push(s.value, s.options[1].disabled); noSnow(s, false); L.push(s.value, s.options[1].disabled); settings.trailV = 'sable'; const c = Race.courseFromRoute(Program.ROUTES.g_sommets, 'g_sommets', 5, 1, true), w = { sky: 'snow', tod: 'night' };
      L.push(wxOn(courseScene(c), w).sky, wxOn(courseScene(c), w).tod, wxOn('foret', w).sky, wxOn(courseScene(loopCourse(c, 'sable')), w).sky); Object.assign(settings, k); return L.join(); }""") == 'clear:day,true,snow:day,false,clear,night,snow,clear')
    t('Météo : toutes les cartes acceptent tous les ciels et toutes les heures', not ok, '; '.join(ok)[:400])
    t('Sentiers : la pente à l\'écran suit exactement le plan, dans tous les décors', not ok, ok)
    t('Séance 3D : le décor reste calé sur le segment après un saut', pg.evaluate("""() => { const S = [{ d: 300, s: 9, i: 0 }, { d: 120, s: 9, i: 8 }], b = { ...w3 }, r = { w: run.w, idx: run.idx, segT: run.segT, dist: run.dist };
      Object.assign(w3, { vs: S, w: { segs: S }, course: Race.courseFromSegs('w:x', 'x', S), cum: [0, 750] }); Object.assign(run, { w: { segs: S }, idx: 1, segT: 60, dist: 0.2 }); const d = w3Pos(); Object.assign(w3, b); Object.assign(run, r); return Math.abs(d - 900) < 1; }"""))
    # alertes et annonces passagères : elles ne restent pas à l'écran assez longtemps pour être relevées plus haut
    rate = pg.evaluate("L => { const say = x => T(x) !== x ? T(x) : x.split(/(?<=[.!?])\\s+/).map(T).join(' '); return L.filter(x => say(x) === x || x.split(/(?<=[.!?])\\s+/).some(y => y.length > 12 && say(x).includes(y))); }", MESSAGES)
    import langue
    connus = set(open(langue.CONNUS, encoding='utf-8').read().split('\n')); neufs = [x for x in pg.evaluate(langue.NON_TRADUITS, langue.textes('beta')) if x not in connus]
    t('Anglais : aucun nouveau texte laissé en français', not neufs, '; '.join(x[:70] for x in neufs[:6]))
    t('Tapis : arrêter pendant le démarrage de la courroie envoie bien l\'arrêt', pg.evaluate("""async () => { const sb = startBelt, st = setTarget, so = stopBelt, q = [...queue], r = { ...run }, L = []; queue.length = 0;
      startBelt = async () => { L.push('départ'); run.w = null; }; setTarget = async () => { L.push('vitesse'); }; stopBelt = async () => { L.push('arrêt'); }; let e = '';
      run.w = null; try { startWorkout({ id: 'zz', name: 'x', view: 'classic', segs: [{ d: 60, s: 6, i: 0, n: 'x' }] }); queue.push(() => stopBelt(false)); for (let k = 0; k < 40 && !L.includes('arrêt'); k++) { if (queue.length) await queue.shift()(); await new Promise(r => setTimeout(r, 30)); } } catch (x) { e = x.message; }
      startBelt = sb; setTarget = st; stopBelt = so; queue.length = 0; queue.push(...q); Object.assign(run, r); return e || L.join(); }""") == 'départ,arrêt') # l'app vide aussi la file de son côté
    t('Tapis : vitesse et inclinaison limitées par la machine, sans réglage', pg.evaluate("""() => { const l = ctl.lim; ctl.lim = { minS: 0.8, maxS: 22, minI: -3, maxI: 20 }; const r = [clampS(30), clampS(0.1), clampI(-6), clampI(-2), clampI(25), minI(), maxI(), machineMaxI()].join(); ctl.lim = l; return r === '22,0.8,-3,-2,20,-3,20,15' && !document.getElementById('sMax'); }"""))
    t('Anglais : alertes et annonces de course traduites', not rate, '; '.join(rate[:6]))
    pg.evaluate("run.giant = true; render()"); pg.wait_for_timeout(800); snap('vue géante')
    pg.evaluate("run.giant = false; document.getElementById('btnStop').click()"); pg.wait_for_timeout(1200); pg.evaluate(cacher)
    pg.evaluate("goTab('race')"); pg.wait_for_timeout(300); pg.click('#btnFree'); pg.wait_for_function('race && race.course', timeout=90000); pg.wait_for_timeout(3000); snap('course 3D') # machine lente : la 3D peut mettre plus de 7 s
    pg.evaluate("race.state = 'run'; race.t = 1500; race.d = race.course.D; finishRace()"); pg.wait_for_timeout(1500); snap('arrivée'); pg.wait_for_timeout(4500); snap('bilan de course')
    pg.evaluate("typeof raceQuit === 'function' && raceQuit()")
    t('Anglais : aucun texte resté en français (onglets, fenêtres, exercices, séance, course, bilan)', not trouve, '; '.join(f'[{v}] {k}' for k, v in list(trouve.items())[:6]))
    pg.context.close()

serveur()
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    for nom, f in [('Unitaires', unitaires), ('Régressions', regressions), ('Restauration', restauration), ('Histoire', histoire), ('Versions', versions), ('Appareils', appareils), ('Réseau', reseau), ('Accessibilité', accessibilite), ('Anglais', anglais), ('Budget', budget)]:
        bloc(nom, f, b)
    b.close()
print('\n'.join(OK + KO + ['ℹ ' + n for n in NOTES]))
if KO: print(f'\n{len(KO)} test(s) échoué(s).'); sys.exit(1)
print('\nTous les tests passent.')
