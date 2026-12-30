"""Produit beta/career/ et beta/program/ à partir d'un seul modèle (app.html) : les deux versions partagent le même code.
Usage : python3 .github/peakrun/pages.py (à relancer après chaque changement de app.html ; tests.py vérifie que c'est fait)."""
import json, os, sys
ICI = os.path.dirname(os.path.abspath(__file__)); BETA = os.path.join(ICI, '..', '..', 'beta')
WEL = {
 'career': """  <h3 id="welTitle">Ton tapis devient un jeu de trail</h3>
  <p class="welLead">PeakRun Career pilote ton tapis roulant ou ton vélo Bluetooth pendant des parcours de trail en 3D. Gratuit, dans le navigateur, sans compte ni abonnement.</p>
  <ul class="welList">
    <li><b>Parcours 3D et carrière</b> : des saisons à jouer, des courses contre des coureurs virtuels et des séances guidées.</li>
    <li><b>Vitesse et inclinaison automatiques</b> sur la plupart des tapis et vélos Bluetooth.</li>
    <li><b>Tes données restent dans ton appareil</b> : aucun compte, aucune publicité.</li>
  </ul>""",
 'program': """  <h3 id="welTitle">Ton programme pilote ton tapis</h3>
  <p class="welLead">PeakRun Program suit ton plan d'entraînement et règle ton tapis roulant ou ton vélo Bluetooth à ta place. Gratuit, dans le navigateur, sans compte ni abonnement.</p>
  <ul class="welList">
    <li><b>Un plan sur mesure ou le tien</b> : importe un PDF, un fichier Excel ou Word, ou laisse l'app bâtir ton plan.</li>
    <li><b>Vitesse et inclinaison automatiques</b> sur la plupart des tapis et vélos Bluetooth.</li>
    <li><b>Tes données restent dans ton appareil</b> : aucun compte, aucune publicité.</li>
  </ul>"""}
APPS = {
 'career': dict(TAG='Career', TITLE='PeakRun Career · the trail running game for your treadmill', SHORT='PeakRun Career', DESC='Play full trail seasons on your treadmill or exercise bike: 3D races, rivals, divisions and a season map. Free, no account, in your browser.', CSS='', JS='', COLOR='#145c65'),
 'program': dict(TAG='Program', TITLE='PeakRun Program · training plans that drive your treadmill', SHORT='PeakRun Program', DESC='Follow a custom plan or import your own (PDF, Excel, Word). Your treadmill sets speed and incline by itself, and your progress is measured. Free, no account, in your browser.', CSS='\n<link rel="stylesheet" href="css/pro.css">', JS='\n<script src="js/48-pro.js"></script>', COLOR='#f3f6f8')}
def pages():
    src = open(os.path.join(ICI, 'app.html'), encoding='utf-8').read(); out = {}
    for app, v in APPS.items():
        s = src
        for k, x in {**v, 'APP': app, 'WELCOME': WEL[app]}.items(): s = s.replace('{{' + k + '}}', x)
        assert '{{' not in s, app
        s = '\n'.join(l.split('<!--')[0] if l.endswith(('<!--career-->', '<!--program-->')) else l for l in s.split('\n') if not (l.endswith(('<!--career-->', '<!--program-->')) and not l.endswith(f'<!--{app}-->')))
        out[f'{app}/index.html'] = '<!-- Produit par .github/peakrun/pages.py : modifier app.html, pas ce fichier. -->\n'.join(s.split('\n', 1)[0:1] + ['']) .rstrip('\n') + '\n' + s.split('\n', 1)[1]
        out[f'{app}/manifest.webmanifest'] = json.dumps({'name': v['SHORT'], 'short_name': v['SHORT'], 'description': v['DESC'], 'lang': 'en', 'id': './', 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#f3f6f8', 'theme_color': v['COLOR'], 'icons': [{'src': '../icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': '../icon.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'}]}, indent=2, ensure_ascii=False) + '\n'
    return out
if __name__ == '__main__':
    for f, s in pages().items():
        p = os.path.join(BETA, f); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(s); print(f, len(s))
