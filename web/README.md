# Kabo GFAA – version web

Voir le [README principal](../README.md) pour l'installation, le déploiement Vercel et l'application Android.

- `src/` : interface (React) — générateur, bibliothèque, Mes fiches, éditeur, export Word/PDF
- `api/generer.ts` : fonction serveur Vercel (Gemini / Claude), autonome
- `src/data/fiches.json` : bibliothèque de fiches partagée avec Android
- `tests/` : tests de l'API et de la synchronisation avec Android (Vitest)

```powershell
npm install
npm run dev
npm test
npm run build
```
