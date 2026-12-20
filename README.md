# Kabo GFAA – Générateur de fiches pédagogiques (élémentaire CEB, Sénégal)

Deux applications qui partagent les mêmes données et le même générateur :

| Dossier | Contenu |
|---|---|
| `web/` | Application web (Vite + React + TypeScript) et fonction serveur `web/api/generer.ts` (Netlify ou Vercel) |
| `app/` | Application Android (Kotlin, Jetpack Compose) |
| `web/src/data/fiches.json` | Bibliothèque de fiches (copie identique dans `app/src/main/assets/fiches.json`) |
| `scripts/fiches_ceb.py` | Source des 32 fiches élémentaires rédigées ; régénère les deux `fiches.json` |
| `web/public/data/referentiel-ceb.json` | Référentiel CEB + MOHEBS : 1 957 fiches complètes (copie identique dans `app/src/main/assets/`) |
| `scripts/referentiel_ceb.py` | Construit ce référentiel à partir de KABO FICHES (version locale CEB + MOHEBS) |

## Fonctionnalités

- **Génération par IA** (Google Gemini ou Claude) d'une fiche complète au format APC du CEB : CB, palier, OA, OS, contenus, déroulement en phases (mise en situation, analyse/échanges, synthèse, évaluation), remédiation, prolongement, bilan.
- **Bibliothèque de 1 992 fiches chargée par défaut** : les 1 957 objectifs du référentiel des guides CEB 2026 (dont 169 MOHEBS en wolof, pulaar et seereer), chacun avec situation de départ, déroulement, synthèse, exercices et corrigés, plus 35 fiches rédigées. Aucune IA ni connexion n'est nécessaire pour les consulter.
- **Hors connexion** : après une première visite, le site (service worker) et l'application Android fonctionnent sans internet ; seule la génération par IA demande une connexion.
- **Mes fiches** : les fiches générées ou adaptées sont enregistrées sur l'appareil (navigateur ou téléphone).
- **Web** : modification complète d'une fiche, export **Word (.doc)**, impression / **PDF** au format A4, copie du texte.
- **Android** : génération, bibliothèque, Mes fiches, partage (WhatsApp, e-mail…).
- **Arabe** affiché de droite à gauche ; fiches d'anglais pour le CE et le CM.
- **Sécurité** : les clés d'IA restent sur le serveur (Netlify ou Vercel) ; ni le navigateur ni l'APK ne les contiennent. Un code d'accès facultatif limite l'usage aux enseignants de l'école.

## 1. Tester en local (Windows PowerShell)

```powershell
cd "C:\chemin\vers\Kabo-GFAA2\web"
npm install
Copy-Item .env.example .env.local
notepad .env.local      # collez GEMINI_API_KEY=... et/ou ANTHROPIC_API_KEY=...
npm run dev             # ouvrez http://localhost:5173
```

Après toute modification de `.env.local`, arrêtez (`Ctrl+C`) puis relancez `npm run dev`.

Autres commandes :

```powershell
npm test          # tests automatiques
npm run build     # version de production dans web\dist
```

## 2. Déployer sur Netlify (site actuel : https://kabo-gfaa.netlify.app)

Le site est déjà relié au dépôt : chaque fusion sur `master` le redéploie. `netlify.toml` déclare la fonction `web/netlify/functions/generer.ts`, servie à l'adresse `/api/generer`.

1. Sur <https://app.netlify.com/projects/kabo-gfaa>, ouvrez **Project configuration → Environment variables → Add a variable**.
2. Ajoutez au moins une clé (cochez « Contains secret values ») : `GEMINI_API_KEY` et/ou `ANTHROPIC_API_KEY`. Les variables facultatives sont les mêmes que pour Vercel (tableau ci-dessous).
3. **Deploys → Trigger deploy → Deploy site** pour que la fonction lise les nouvelles variables.
4. Vérification : <https://kabo-gfaa.netlify.app/api/generer> doit afficher `"gemini":true` ou `"claude":true`.

## 2 bis. Ou déployer sur Vercel

1. Sur <https://vercel.com>, **Add New… → Project**, importez le dépôt GitHub `Kabo-GFAA2`.
2. **Root Directory** : `web` (le framework Vite est détecté ; `vercel.json` fait le reste).
3. **Settings → Environment Variables** : ajoutez au moins une clé.

   | Variable | Rôle |
   |---|---|
   | `GEMINI_API_KEY` | clé Google AI Studio (<https://aistudio.google.com/apikey>) |
   | `ANTHROPIC_API_KEY` | clé Claude (<https://console.anthropic.com>) |
   | `GEMINI_MODEL` | facultatif, défaut `gemini-3.8-flash` |
   | `ANTHROPIC_MODEL` | facultatif, défaut `claude-haiku-5-5` (rapide ; un modèle plus lent peut dépasser la limite de 30 s de Netlify) |
   | `KABO_CODE_ACCES` | facultatif : code à saisir dans l'application pour pouvoir générer (non utilisé actuellement) |

4. **Deploy**. Après un changement de variable, relancez un déploiement (**Deployments → Redeploy**).

Sans `KABO_CODE_ACCES`, toute personne qui connaît l'adresse du site peut générer des fiches avec vos clés : définissez un code si le lien circule largement.

## 3. Application Android

1. Ouvrez le dossier racine du dépôt dans **Android Studio** et laissez Gradle se synchroniser.
2. L'adresse du serveur par défaut est `https://kabo-gfaa.netlify.app` (`app/build.gradle.kts`, champ `API_BASE_URL`). Si vous utilisez une autre adresse, modifiez-la là ou dans l'écran **Paramètres** de l'application.
3. **Run ▶** ou **Build → Build APK(s)**. Tests unitaires : `.\gradlew.bat test`.

## Mettre à jour le référentiel CEB

Le référentiel vient du fichier `KABO_FICHES_local_CEB_MOHEBS_modifié.html` (version locale de KABO FICHES). Après une modification de ce fichier :

```powershell
pip install playwright
python -m playwright install chromium
python scripts\referentiel_ceb.py "C:\chemin\vers\KABO_FICHES_local_CEB_MOHEBS_modifié.html"
```

Le script exécute le générateur local du fichier pour chaque objectif et réécrit les deux copies du référentiel (web et Android).

## Ajouter ou corriger une fiche rédigée

- Fiches élémentaires : modifiez `scripts/fiches_ceb.py`, puis `python scripts\fiches_ceb.py` (met à jour le web et Android).
- Autres fiches : modifiez `web/src/data/fiches.json` puis copiez-le :

  ```powershell
  Copy-Item web\src\data\fiches.json app\src\main\assets\fiches.json
  ```

  Un test (`web/tests/synchro-android.test.ts`) échoue si les deux fichiers diffèrent.

Les fiches produites par l'IA sont des propositions : l'enseignant les relit et les adapte à sa classe avant usage.
