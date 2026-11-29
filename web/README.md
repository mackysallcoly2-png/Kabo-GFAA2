# Kabo GFAA – version web

Application web du générateur de fiches pédagogiques (portage de l'application Android du dossier `app/`).

- Données : `src/fiches.json` (même contenu que `app/.../Database.kt`)
- Recherche tolérante : accents, casse, 4e/4ème, alias (maths, english), pluriels
- Fiche affichée avec tableau de déroulement, copie du texte, impression / PDF
- Lien direct vers une fiche : `#/fiche/<identifiant>`

## Commandes

```bash
cd web
npm install
npm run dev      # développement
npm test         # tests unitaires (Vitest)
npm run build    # production -> web/dist
```

## Déploiement

- **Vercel** : Root Directory = `web` (framework Vite, sortie `dist`, voir `vercel.json`)
- **Netlify** : `netlify.toml` à la racine (base `web`, publish `dist`)

## Ajouter une fiche

Ajouter un objet dans `src/fiches.json` en respectant la structure `FichePedagogique` de `src/fiches.ts`.
