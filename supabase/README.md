# Backend Supabase

Comptes, sauvegarde et synchro des données de l'app. L'app reste local-first : les écrans lisent SQLite, la synchro envoie et récupère les données du compte.

```
supabase/
├── migrations/   schéma Postgres (miroir du schéma SQLite) et règles d'accès (RLS)
└── tests/        test des règles d'accès avec 2 comptes : rls.sql (dans Postgres) et rls.test.ts (par l'API)
```

## Règles d'accès

Chaque table a une colonne `user_id` et une seule politique, « chacun ses lignes » :

```sql
create policy "chacun ses lignes" on public.recipe for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
```

Le rôle `anon` (sans connexion) n'a aucun droit. La suppression d'un compte efface ses lignes (`on delete cascade`).

## Vérifier les règles d'accès

- **Par l'API, comme l'app :** `npm run test:rls` (identifiants dans `.env.test`, voir `.env.example`). Un compte A crée une recette ; un compte B ne peut ni la lire, ni la modifier, ni la supprimer, ni écrire au nom de A ; sans connexion, rien n'est lisible.
- **Dans Postgres :** coller `tests/rls.sql` dans l'éditeur SQL de Supabase. Les mêmes cas sont joués avec deux comptes fictifs, puis tout est annulé. Résultat attendu : 1 / 0 / 0 / 0 / refusé / refusé / 1.

## Clés

Seules l'URL du projet et la clé publique (`sb_publishable_…`) vont dans l'app, par `.env`. La clé secrète ne quitte jamais Supabase : seules les Edge Functions s'en servent.

## Supermarchés importés (`osm_store`)

OpenStreetMap bloque les serveurs cloud (overpass-api.de répond 406 et Nominatim 403 depuis Supabase) : `nearby-stores`
répond donc d'abord depuis la table `osm_store`, remplie avec les supermarchés de toute la France, DOM compris
(16 290 le 2026-12-11 ; l'Île-de-France seule le 2026-12-04). Pour la remettre à jour, depuis un ordinateur perso, dans
`mise-app/` :

```sh
mkdir -p ../import && curl -A 'Mise/1.0 (student meal-planning app; https://github.com/mxdukpe/mise-app)' --get \
  --data-urlencode 'data=[out:json][timeout:600];area["ISO3166-1"="FR"]["admin_level"="2"]->.fr;nwr["shop"="supermarket"](area.fr);out center tags;' \
  https://overpass-api.de/api/interpreter -o ../import/supermarches-france.json
node scripts/osm-vers-sql.mjs ../import/supermarches-france.json > ../import/import.sql
```

Le SQL de toute la France (environ 3 Mo) est trop gros pour l'éditeur SQL : le plus simple est d'importer un CSV
(`id,lat,lon,tags`) dans une table temporaire depuis le Table Editor (Insert › Import data from CSV), puis
`insert into osm_store select … from osm_import on conflict (id) do update …` et de supprimer la table temporaire.

Données © contributeurs OpenStreetMap, licence ODbL (mention affichée sous la liste des magasins).
