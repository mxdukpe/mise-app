-- Mise : schéma Postgres, miroir des tables SQLite de l'app (db/schema.ts).
-- Chaque ligne appartient à un compte (user_id) ; la suppression du compte efface ses lignes (on delete cascade).
-- updated_at et deleted servent à la synchro : la dernière modification gagne, une suppression est « douce ».
-- Règle d'accès unique, sur toutes les tables : chacun ses lignes (RLS), rien sans connexion.

-- Réglages : une ligne par compte, en JSON comme dans l'app.
create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create table public.ingredient (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  name text not null,
  recipe_name text,
  aisle text not null check (aisle in ('fruits', 'epicerie', 'frais', 'boulangerie')),
  unit text not null check (unit in ('g', 'ml', 'pc')),
  pack numeric not null check (pack > 0),
  show text check (show in ('boite', 'cas')),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, id)
);

-- Prix de base d'un conditionnement, par enseigne.
create table public.ingredient_price (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ingredient_id text not null,
  store text not null check (store in ('aldi', 'auchan')),
  pack_price numeric not null check (pack_price >= 0),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, ingredient_id, store),
  foreign key (user_id, ingredient_id) references public.ingredient (user_id, id) on delete cascade
);

create table public.recipe (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  name text not null,
  time integer not null check (time > 0),
  servings integer not null check (servings > 0),
  shape text not null,
  tone text not null,
  tags jsonb not null default '[]',
  steps jsonb not null default '[]',
  source text not null check (source in ('demarrage', 'perso', 'decouvrir')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, id)
);

create table public.recipe_ingredient (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  recipe_id text not null,
  position integer not null,
  ingredient_id text not null,
  qty numeric not null check (qty > 0),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, recipe_id, position),
  foreign key (user_id, recipe_id) references public.recipe (user_id, id) on delete cascade,
  foreign key (user_id, ingredient_id) references public.ingredient (user_id, id)
);

-- Un repas planifié ; un créneau vide n'a pas de ligne (ou une ligne deleted).
create table public.meal_slot (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  week_start date not null,
  day smallint not null check (day between 0 and 6),
  slot text not null check (slot in ('midi', 'soir')),
  recipe_id text not null,
  prepared boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, week_start, day, slot),
  foreign key (user_id, recipe_id) references public.recipe (user_id, id)
);

-- Cases cochées de la liste de courses ; la liste elle-même est calculée, jamais enregistrée.
create table public.shopping_check (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  week_start date not null,
  ingredient_id text not null,
  checked boolean not null,
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, week_start, ingredient_id)
);

-- Prix corrigé en magasin, par conditionnement : « keep » pour les prochaines listes, « list » pour une semaine.
create table public.price_override (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  store text not null check (store in ('aldi', 'auchan')),
  ingredient_id text not null,
  pack_price numeric not null check (pack_price > 0),
  scope text not null check (scope in ('keep', 'list')),
  week_start date,
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, store, ingredient_id),
  foreign key (user_id, ingredient_id) references public.ingredient (user_id, id)
);

-- Bilan des semaines terminées.
create table public.week_history (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  week_start date not null,
  planned integer not null,
  prepared integer not null,
  spent numeric,
  budget numeric not null,
  streak integer,
  demo boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, week_start)
);

-- Règles d'accès : la RLS est activée partout, une seule politique par table pour les comptes connectés,
-- aucune pour « anon ». (select auth.uid()) est évalué une fois par requête, pas une fois par ligne.
do $$
declare t text;
begin
  foreach t in array array['settings', 'ingredient', 'ingredient_price', 'recipe', 'recipe_ingredient',
                           'meal_slot', 'shopping_check', 'price_override', 'week_history'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "chacun ses lignes" on public.%I for all to authenticated '
      'using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- Index pour la synchro : « ce qui a changé depuis la dernière récupération ».
create index ingredient_updated on public.ingredient (user_id, updated_at);
create index ingredient_price_updated on public.ingredient_price (user_id, updated_at);
create index recipe_updated on public.recipe (user_id, updated_at);
create index recipe_ingredient_updated on public.recipe_ingredient (user_id, updated_at);
create index meal_slot_updated on public.meal_slot (user_id, updated_at);
create index shopping_check_updated on public.shopping_check (user_id, updated_at);
create index price_override_updated on public.price_override (user_id, updated_at);
create index week_history_updated on public.week_history (user_id, updated_at);

-- Index des clés étrangères qui ne sont pas déjà en tête d'une clé primaire.
create index recipe_ingredient_ingredient on public.recipe_ingredient (user_id, ingredient_id);
create index meal_slot_recipe on public.meal_slot (user_id, recipe_id);
create index price_override_ingredient on public.price_override (user_id, ingredient_id);
