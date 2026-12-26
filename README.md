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

## Confidentialité

Aucun compte, aucun serveur, aucun cookie, aucune mesure d'audience. Les données restent dans le navigateur de l'appareil.
Détails et conditions d'utilisation : https://filbern.github.io/PeakRun/confidentialite.html.
Pour tout effacer : Réglages › Tes données › « Effacer toutes mes données ».

## Comment c'est construit

- **Site statique** servi par GitHub Pages, sans étape de compilation : `index.html`, `css/app.css` et les modules `js/00-…` à `js/31-…`, chargés dans l'ordre.
- **Points d'extension** (`js/00-extend.js`) : les modules ajoutent leur comportement aux fonctions de base sans les réécrire. Dans la console : `console.table(EXTENSIONS)`.
- **3D** : three.js r170 inclus (`three.module.min.js`), monde dans `world3d.js`, effets et relief dans `world-fx.js`, extensions three.js dans `fx/`.
- **Langues** : l'app est écrite en français ; en anglais (langue par défaut), `js/00-i18n.js` traduit chaque texte affiché grâce au dictionnaire `i18n/en.js` (les nombres s'écrivent `#` dans les clés). Choix de la langue : Réglages › Langue, ou le lien du pied de page. `python .github/peakrun/i18n.py beta` mesure la couverture et liste les textes encore en français.
- **Hors ligne** : `sw.js` garde une copie de l'app. Change le numéro de version `V` à chaque modification pour que les appareils la reprennent.
- **Erreurs** : notées avec l'heure dans Réglages › Journal technique (copiable). Rien n'est envoyé ailleurs.
- **Écran du projecteur** (`js/26-cast.js`) : vidéo WebRTC directe entre les appareils. La mise en relation passe par des relais MQTT publics, chiffrée (AES-GCM) avec une clé tirée du code.

## Développement et déploiement

- `beta/` : la version d'essai, qui sert d'environnement de préproduction (https://filbern.github.io/PeakRun/beta/).
- La racine : la version régulière, copiée depuis `beta/` seulement quand toutes les vérifications passent.

À chaque modification de `beta/`, GitHub Actions (`.github/workflows/verifier-publier.yml`) lance :

1. `scan.py` : aucune clé secrète (Anthropic, GitHub, AWS, Google…) ni mot privé dans les fichiers et les messages de commit. Les mots privés viennent du secret `PRIVATE_WORDS` (Settings › Secrets and variables › Actions), jamais écrit dans le dépôt.
2. `verifier.py` : tests de fumée. L'app charge, puis la démo, la course 3D, une séance, le vélo, la carte de saison et l'écran du projecteur fonctionnent.
3. `tests.py` : tests unitaires (catalogue, filtres, plans collés), tests de régression (bogues déjà corrigés, injection par un plan collé, relief sous la piste), restauration d'une sauvegarde, 5 tailles d'appareil, réseau lent, hors ligne, accessibilité WCAG 2 AA (axe-core) et budget de taille et de chargement.

Pour lancer les tests à la main : `pip install playwright && python -m playwright install chromium`, puis `python .github/peakrun/verifier.py beta` et `python .github/peakrun/tests.py beta`. Pour le test d'accessibilité, fais d'abord `npm i axe-core` dans `/tmp/axe`, ou indique le chemin du fichier dans la variable `AXE`.

**Publier** : onglet Actions › « PeakRun · vérifier et publier » › Run workflow › case **publier**. On peut aussi mettre `[publier]` dans le message de commit.

**Revenir en arrière** si une publication pose problème : même bouton, case **restaurer**. La version régulière redevient celle d'avant la dernière publication. On peut aussi indiquer un commit précis. La bêta n'est pas touchée.

**Surveillance** (`.github/workflows/surveillance.yml`) : deux fois par jour, le site en ligne est ouvert pour de vrai (version régulière, bêta, écran, confidentialité, plan du site). En cas d'échec, GitHub envoie un courriel au propriétaire du dépôt.

**Dépendances** : une seule, three.js r170 (licence MIT), incluse dans le dépôt. Aucun paquet npm n'est chargé par l'app.

## Licence

PeakRun est un logiciel libre, distribué sous licence **GNU GPL version 3** (voir `LICENSE`) : tu peux l'utiliser, l'étudier, le modifier et le partager, à condition que les versions modifiées restent sous la même licence.

Le pilotage des appareils FitPro est adapté de [QZ (qdomyos-zwift)](https://github.com/cagnulein/qdomyos-zwift), sous licence GPL-3.0.
PeakRun n'est affilié à aucun fabricant d'équipement ni service d'abonnement, ni approuvé par eux. Les marques citées appartiennent à leurs propriétaires.
