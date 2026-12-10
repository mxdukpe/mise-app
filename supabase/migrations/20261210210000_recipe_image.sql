-- Phase 2 : photo et page d'origine des recettes, et recettes importées depuis un lien (source « lien »).
-- Une photo est une adresse (https ou app:<clé>), jamais une image entière en data: dans la base.
alter table public.recipe
  add column image text check (image is null or (length(image) <= 2048 and image !~ '^data:')),
  add column source_url text check (source_url is null or (length(source_url) <= 2048 and source_url ~ '^https?://'));

alter table public.recipe drop constraint recipe_source_check;
alter table public.recipe add constraint recipe_source_check check (source in ('demarrage', 'perso', 'decouvrir', 'lien'));
