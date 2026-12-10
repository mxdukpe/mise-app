-- Quatre repas par jour : petit-déj (matin), midi, goûter, dîner (soir). « midi » et « soir » gardent leur nom
-- pour les plannings déjà enregistrés.
alter table public.meal_slot drop constraint if exists meal_slot_slot_check;
alter table public.meal_slot add constraint meal_slot_slot_check check (slot in ('matin', 'midi', 'gouter', 'soir'));

-- Lidl et Carrefour : prix estimés d'après Aldi et Auchan dans l'app, corrigeables en rayon comme les autres.
alter table public.ingredient_price drop constraint if exists ingredient_price_store_check;
alter table public.ingredient_price add constraint ingredient_price_store_check check (store in ('aldi', 'auchan', 'lidl', 'carrefour', 'afrique'));
alter table public.price_override drop constraint if exists price_override_store_check;
alter table public.price_override add constraint price_override_store_check check (store in ('aldi', 'auchan', 'lidl', 'carrefour', 'afrique'));
