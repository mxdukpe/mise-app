-- Phase 2 : l'épicerie africaine, où s'achète ce qu'Aldi et Auchan ne vendent pas (farine de télibo, gari, gombo…).
alter table public.ingredient_price drop constraint ingredient_price_store_check;
alter table public.ingredient_price add constraint ingredient_price_store_check check (store in ('aldi', 'auchan', 'afrique'));
alter table public.price_override drop constraint price_override_store_check;
alter table public.price_override add constraint price_override_store_check check (store in ('aldi', 'auchan', 'afrique'));
