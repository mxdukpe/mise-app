-- Supermarchés d'OpenStreetMap importés une fois (Île-de-France) : nearby-stores répond depuis cette table, sans
-- dépendre des serveurs publics d'OpenStreetMap, qui bloquent les serveurs cloud. Données © contributeurs OSM (ODbL).
create table public.osm_store (
  id text primary key,            -- 'node/123', 'way/456' : type et identifiant OpenStreetMap
  lat double precision not null,
  lon double precision not null,
  tags jsonb not null default '{}'::jsonb, -- name, brand, opening_hours, adresse
  imported_at timestamptz not null default now()
);
create index osm_store_position on public.osm_store (lat, lon);

-- Lue seulement par l'Edge Function (clé secrète) : aucun droit pour l'app.
alter table public.osm_store enable row level security;
revoke all on public.osm_store from anon, authenticated;
