"""PeakRun : aucune clé secrète ni donnée personnelle dans le dépôt public.
Cherche dans tous les fichiers suivis et dans les messages de commit :
- des formes de clés connues (Anthropic, GitHub, AWS, Google, Slack, clés privées) ;
- les mots privés listés dans le secret GitHub PRIVATE_WORDS (séparés par des virgules), jamais écrits dans le dépôt.
Sort avec le code 1 si quelque chose est trouvé."""
import os, re, subprocess, sys

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CLES = {
    'clé Anthropic': r'sk-ant-[A-Za-z0-9_\-]{20,}',
    'jeton GitHub': r'(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}',
    'clé AWS': r'AKIA[0-9A-Z]{16}',
    'clé Google': r'AIza[0-9A-Za-z_\-]{35}',
    'jeton Slack': r'xox[abprs]-[A-Za-z0-9\-]{10,}',
    'clé privée': r'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----',
    'clé OpenAI': r'sk-(?:proj-)?[A-Za-z0-9]{32,}',
}
MOTS = [m.strip() for m in os.environ.get('PRIVATE_WORDS', '').split(',') if m.strip()]
trouve = []
fichiers = subprocess.run(['git', 'ls-files'], cwd=RACINE, capture_output=True, text=True).stdout.split('\n')
for f in filter(None, fichiers):
    if f.endswith(('.png', '.jpg', '.woff2', '.ico')) or f.endswith('three.module.min.js'): continue
    try: txt = open(os.path.join(RACINE, f), encoding='utf-8', errors='ignore').read()
    except Exception: continue
    for nom, rx in CLES.items():
        if re.search(rx, txt): trouve.append(f'{nom} dans {f}')
    for m in MOTS:
        if re.search(r'\b' + re.escape(m) + r'\b', txt, re.I): trouve.append(f'mot privé n° {MOTS.index(m) + 1} dans {f}')
log = subprocess.run(['git', 'log', '--format=%an%n%ae%n%s%n%b', '-n', '400'], cwd=RACINE, capture_output=True, text=True).stdout
for m in MOTS:
    if re.search(r'\b' + re.escape(m) + r'\b', log, re.I): trouve.append(f'mot privé n° {MOTS.index(m) + 1} dans l\'historique des commits')
for nom, rx in CLES.items():
    if re.search(rx, log): trouve.append(f'{nom} dans un message de commit')
print('\n'.join('❌ ' + x for x in trouve) or '✅ Aucune clé ni donnée privée trouvée' + ('' if MOTS else ' (liste PRIVATE_WORDS absente : seules les clés ont été cherchées)'))
sys.exit(1 if trouve else 0)
