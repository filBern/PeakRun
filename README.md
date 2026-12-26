# PeakRun

**Turn your Bluetooth treadmill or exercise bike into a 3D trail-running game, right in your browser.** Free, open source, no account, no subscription.

**▶ Try it now: https://filbern.github.io/PeakRun/** (the demo mode works without any equipment)

- **3D trail routes and races** against virtual runners, with energy, attacks and highlights.
- **Automatic speed and incline**: PeakRun drives the treadmill or bike for you during guided workouts.
- **Career mode**: seasons on a branching map, from regional races to the pro division.
- **Projector / TV screen**: show the run on a big screen while your tablet or phone acts as the remote.
- **Remote or game controller**: change speed without touching the screen.
- **Private by design**: your workouts stay on your device. No account, no ads.
- English and French.

## Where it works

| Device | Browser | Pair equipment |
| --- | --- | --- |
| Windows, Mac, ChromeOS | Chrome or Edge | Yes, nothing to install |
| Android phone, tablet, TV or projector | Chrome | Yes, nothing to install |
| iPhone, iPad | [Bluefy](https://apps.apple.com/app/id1492822055) (free) | Yes. Safari does not support Web Bluetooth |
| Firefox, Safari (any device) | — | Demo mode only |
| Linux | Chrome with *Experimental Web Platform features* enabled | Yes |

## Compatible equipment

- **Tested**: ProForm, NordicTrack and other iFit-compatible treadmills with Bluetooth (FitPro protocol, often named `I_TL…`).
- **Experimental**: most recent "Zwift-compatible" treadmills using the standard Bluetooth FTMS protocol (Horizon, Sole, Xterra, Echelon, Domyos, WalkingPad…), FitShow, older Domyos, Echelon Stride, Zipro, and iFit Bluetooth bikes.
- **Any treadmill**: a running footpod (Stryd, Zwift RunPod, Garmin…) lets PeakRun follow your speed.

Full list in the app: https://filbern.github.io/PeakRun/?compat

**Does your treadmill or bike work?** [Tell us here](https://github.com/filBern/PeakRun/issues/new?template=appareil.yml): it helps everyone.

**Safety**: PeakRun controls moving equipment. Always clip on the safety key and keep the treadmill's STOP button within reach. A short safety confirmation appears before the first pairing.

## Feedback

- [Report a problem](https://github.com/filBern/PeakRun/issues/new?template=probleme.yml)
- [Suggest an idea](https://github.com/filBern/PeakRun/issues/new?template=idee.yml)
- [Report a device](https://github.com/filBern/PeakRun/issues/new?template=appareil.yml)

## Privacy

No account, no server, no cookies, no ads. Workouts, career and settings stay in your browser's local storage.
Anonymous counts (visits, finished workouts, device type) are sent to [GoatCounter](https://www.goatcounter.com/), an open-source analytics service that does not track individuals; you can turn them off in Settings › Your data.
Details and terms: https://filbern.github.io/PeakRun/confidentialite.html
Privacy questions (Québec Law 25): peakrun.contact@gmail.com

## Links

- Stable version: https://filbern.github.io/PeakRun/
- Beta: https://filbern.github.io/PeakRun/beta/
- Projector screen: https://filbern.github.io/PeakRun/ecran

## How it's built

- **Static site** served by GitHub Pages, no build step: `index.html`, `css/app.css` and the `js/00-…` to `js/36-…` modules, loaded in order.
- **Web Bluetooth** for treadmills, bikes, heart-rate straps and footpods (`js/06-ble.js`, `js/19-bike.js`, FitPro protocol in `js/01-fitpro.js`).
- **Extension points** (`js/00-extend.js`): modules add behaviour to base functions without rewriting them. In the console: `console.table(EXTENSIONS)`.
- **3D**: three.js r170 bundled (`three.module.min.js`), world in `world3d.js`, effects and terrain in `world-fx.js`, three.js add-ons in `fx/`.
- **Languages**: the app is written in French; in English (the default), `js/00-i18n.js` translates every displayed string with the `i18n/en.js` dictionary (numbers are written `#` in keys). `python .github/peakrun/i18n.py beta` measures coverage.
- **Offline**: `sw.js` keeps a copy of the app. Bump the version `V` on every change.
- **Projector screen** (`js/26-cast.js`): direct WebRTC video between devices; signalling goes through public MQTT relays, encrypted (AES-GCM) with a key derived from the pairing code.

## Development and deployment

- `beta/`: the test version and pre-production environment (https://filbern.github.io/PeakRun/beta/).
- Repository root: the stable version, copied from `beta/` only when every check passes.

On every change to `beta/`, GitHub Actions (`.github/workflows/verifier-publier.yml`) runs:

1. `scan.py`: no secret keys or private words in files and commit messages. Private words come from the `PRIVATE_WORDS` secret, never written in the repository.
2. `verifier.py`: smoke tests (app, demo, 3D race, workout, bike, season map, projector screen).
3. `tests.py`: unit and regression tests, backup restore, 5 screen sizes, slow network, offline, WCAG 2 AA accessibility (axe-core), size and load budget.

Run the tests locally: `pip install playwright && python -m playwright install chromium`, then `python .github/peakrun/verifier.py beta` and `python .github/peakrun/tests.py beta`.

**Publish**: Actions › "PeakRun · vérifier et publier" › Run workflow › **publier**, or put `[publier]` in the commit message.
**Roll back**: same workflow, **restaurer** box.
**Monitoring** (`.github/workflows/surveillance.yml`): the live site is opened twice a day; GitHub emails the owner if it fails.

**Dependencies**: only three.js r170 (MIT), bundled in the repository.

## En français

PeakRun transforme ton tapis roulant ou ton vélo Bluetooth en jeu de trail en 3D, directement dans le navigateur : gratuit, libre, sans compte ni abonnement. Essaie la démo sur https://filbern.github.io/PeakRun/ ; la langue se change dans Réglages › Langue ou au bas de la page. Sur iPhone et iPad, ouvre l'app dans Bluefy ; ailleurs, Chrome ou Edge suffit.

## License

PeakRun is free software under the **GNU GPL version 3** (see `LICENSE`).

FitPro device control is adapted from [QZ (qdomyos-zwift)](https://github.com/cagnulein/qdomyos-zwift) and OpenFit, under GPL-3.0.
PeakRun is not affiliated with or endorsed by any equipment maker or subscription service. Trademarks belong to their owners.
