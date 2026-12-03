-- Cache des supermarchés d'OpenStreetMap par zone (~1 km), rempli par l'Edge Function nearby-stores.
-- Overpass, le service public d'OpenStreetMap, met parfois 40 s à répondre : une zone déjà cherchée répond tout de suite.
-- Données publiques (OpenStreetMap), aucune donnée personnelle ; seule la fonction (clé secrète) y accède.
create table public.store_cache (
  area text primary key,           -- « 49.04,2.08 » : latitude et longitude arrondies à 2 décimales
  elements jsonb not null,         -- magasins tels que renvoyés par Overpass (position, tags)
  fetched_at timestamptz not null default now()
);

alter table public.store_cache enable row level security;
revoke all on public.store_cache from anon, authenticated;
