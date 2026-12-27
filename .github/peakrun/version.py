"""Numéro de version de PeakRun : MAJEUR.MINEUR.nombre de commits.
À lancer juste avant chaque commit de la bêta : écrit beta/version.js avec le numéro du commit qui va suivre.
La version régulière reçoit le même fichier quand la bêta y est copiée."""
import subprocess, pathlib, sys
BASE = '0.1'  # à changer à la main pour une étape importante (0.2, 1.0...)
racine = pathlib.Path(__file__).resolve().parents[2]
n = int(subprocess.check_output(['git', 'rev-list', '--count', 'HEAD'], cwd=racine).decode().strip()) + 1
v = f'{BASE}.{n}'
(racine / 'beta' / 'version.js').write_text(f"// PeakRun {v} : MAJEUR.MINEUR.commits, écrit par .github/peakrun/version.py\nconst PEAKRUN_VERSION = '{v}';\n")
print(v)
