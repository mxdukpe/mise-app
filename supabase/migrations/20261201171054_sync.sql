-- Synchro : la dernière modification gagne, aussi côté serveur.
-- Un envoi plus ancien que la ligne déjà en ligne (autre téléphone, envoi en retard) est ignoré.
create or replace function public.keep_newest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.updated_at < old.updated_at then
    return null;
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['settings', 'ingredient', 'ingredient_price', 'recipe', 'recipe_ingredient',
                           'meal_slot', 'shopping_check', 'price_override', 'week_history'] loop
    execute format('create trigger keep_newest before update on public.%I for each row execute function public.keep_newest()', t);
  end loop;
end $$;

-- created_at des recettes : la date d'enregistrement, ou « 0 » pour les recettes de démarrage, comme sur le téléphone.
alter table public.recipe alter column created_at drop default;
alter table public.recipe alter column created_at type text using created_at::text;
alter table public.recipe alter column created_at set default '0';
