# PeakRun

Jeu d'entraînement trail pour tapis roulant et vélo d'exercice, dans le navigateur (Web Bluetooth).

- **Saisons sur carte** : chaque case est une séance au choix (course, muscu, stage, épreuve) jusqu'à la grande finale.
- **Courses 3D** contre des coureurs virtuels, avec énergie, attaques, moments forts et circuits qui varient d'un tour à l'autre.
- **Plans personnalisés** générés avec Claude (par copier-coller), stats de coureur, étoiles, défis et test de 12 minutes.
- **Écran du projecteur** : la course en grand sur un projecteur ou une télé, la tablette sert de manette.
- Aucun compte : tes données restent dans ton appareil.

## Utiliser

- Version régulière : https://filbern.github.io/PeakRun/
- Version bêta : https://filbern.github.io/PeakRun/beta/
- Écran du projecteur : https://filbern.github.io/PeakRun/ecran

Sur iPhone et iPad, ouvre l'app dans **Bluefy** (le navigateur Safari ne gère pas le Bluetooth web). Sur Android et ordinateur, Chrome suffit.
Compatible avec plusieurs tapis et vélos connectés en Bluetooth (protocole FitPro des appareils compatibles iFit).

**Sécurité** : l'app commande un tapis en mouvement. Garde toujours le bouton STOP du tapis et la clé de sécurité à portée de main.

## Développement

- `beta/` : la version en cours d'essai. Chaque changement est vérifié automatiquement (`.github/peakrun/verifier.py`).
- La racine : la version régulière, copiée depuis `beta/` seulement quand toutes les vérifications passent.

## Licence

PeakRun est un logiciel libre, distribué sous licence **GNU GPL version 3** (voir `LICENSE`) : tu peux l'utiliser, l'étudier, le modifier et le partager, à condition que les versions modifiées restent sous la même licence.

Le pilotage des appareils FitPro est adapté de [QZ (qdomyos-zwift)](https://github.com/cagnulein/qdomyos-zwift), sous licence GPL-3.0.
PeakRun n'est affilié à aucun fabricant d'équipement ni service d'abonnement, ni approuvé par eux. Les marques citées appartiennent à leurs propriétaires.
