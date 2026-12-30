"""PeakRun : couverture de la traduction anglaise.
Ouvre l'app en anglais, parcourt les onglets, une séance et une course, puis liste les textes encore en français.
Usage : python .github/peakrun/i18n.py [beta|.]   →   écrit /tmp/peakrun-a-traduire.txt"""
import sys, os, re, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

DOSSIER = sys.argv[1] if len(sys.argv) > 1 else 'beta'
RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = 8797; BASE = '' if DOSSIER in ('.', '') else DOSSIER.strip('/') + '/'
URL = f'http://localhost:{PORT}/{BASE}career/'
FR = re.compile(r"[éèêàùçâîôûœ]|\b(le|la|les|des|du|ton|ta|tes|une|pour|avec|sans|est|pas|dans|sur|et|ou|tu|à)\b", re.I)
COLLECT = """(() => { const out = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest('script,style,[data-noi18n],.hide') || !p.offsetParent && p.tagName !== 'OPTION') continue; const t = n.nodeValue.replace(/\\s+/g, ' ').trim(); if (/[A-Za-zÀ-ÿ]{2}/.test(t)) out.add(t); }
  return [...out]; })()"""

class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(('localhost', PORT), functools.partial(Muet, directory=RACINE))
threading.Thread(target=srv.serve_forever, daemon=True).start()

vus = set()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1180, 'height': 820})
    pg.goto(URL); pg.evaluate("localStorage.clear(); localStorage.setItem('peakrun.lang','en')"); pg.reload(); pg.wait_for_timeout(1500)
    vus |= set(pg.evaluate(COLLECT))
    pg.evaluate("localStorage.setItem('tapis.g.welcomed','true'); localStorage.setItem('tapis.athLater','9000000000000')"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelectorAll('.sheet').forEach(x => x.classList.add('hide'))")
    for t in ['car', 'prog', 'lib', 'mus', 'bike', 'race', 'hist', 'set']:
        pg.evaluate(f"goTab('{t}'); document.querySelectorAll('details').forEach(d => d.open = true)"); pg.wait_for_timeout(500)
        vus |= set(pg.evaluate(COLLECT))
    pg.evaluate("openConn()"); pg.wait_for_timeout(300); vus |= set(pg.evaluate(COLLECT))
    pg.evaluate("connect(true)"); pg.wait_for_timeout(1000)
    pg.evaluate("document.querySelectorAll('.sheet').forEach(x => x.classList.add('hide')); startWorkout(PRESETS[1])"); pg.wait_for_timeout(3000)
    vus |= set(pg.evaluate(COLLECT))
    b.close()
reste = sorted(t for t in vus if FR.search(t))
tot = len(vus); ok = tot - len(reste)
open('/tmp/peakrun-a-traduire.txt', 'w').write('\n'.join(reste))
print(f'Traduction anglaise : {ok}/{tot} textes visibles ({100 * ok // max(tot, 1)} %). Reste à traduire : /tmp/peakrun-a-traduire.txt')
