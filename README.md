<p align="center">
  <img src=".github/banner.png" alt="Mise — app mobile de planification de repas pour étudiant·e·s" width="100%">
</p>

# Mise

Application mobile de planification de repas pour étudiant·e·s : planning de la semaine, liste de courses générée et rangée par rayon, suivi du budget, prix par magasin.

## Stack

Expo (React Native) · TypeScript · Expo Router · Reanimated · expo-sqlite · Supabase

## Lancer le projet

```bash
npm install
npx expo start
```

Puis scanner le QR code avec Expo Go, ou lancer un simulateur.

## Scripts

```bash
npx tsc --noEmit        # vérification des types
npm run lint            # lint
npm test                # tests
npx expo export -p web  # version web
```

## Version web (PWA)

```bash
npm run build:web       # dist/ : l'app web, installable et utilisable hors ligne
```

`dist/` se publie sur n'importe quel hébergement statique. SQLite sur le web demande deux en-têtes HTTP
(`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: credentialless`) : ils sont déjà réglés
dans `vercel.json` (Vercel) et `public/_headers` (Netlify, Cloudflare Pages).

## Structure

```
app/          écrans (Expo Router)
components/   composants d'interface
features/     logique par domaine (planning, courses, magasins, budget)
db/           schéma et accès SQLite
supabase/     backend : migrations et fonctions
theme.ts      tokens du thème clair et sombre
```
