-- Test des règles d'accès avec 2 comptes, directement dans Postgres (éditeur SQL de Supabase).
-- Crée deux comptes fictifs A et B, joue chaque cas avec le rôle et l'identité de l'app, puis annule tout :
-- le bloc se termine volontairement par une erreur qui affiche les résultats, donc rien ne reste en base.
-- Résultat attendu : 1 / 0 / 0 / 0 / refusé / refusé / 1.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  n int;
  r text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (a, 'rls-a@test.local', 'authenticated', 'authenticated'),
    (b, 'rls-b@test.local', 'authenticated', 'authenticated');

  -- A crée une recette
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  insert into public.recipe (id, name, time, servings, shape, tone, source) values ('test', 'Recette de A', 10, 2, 'flower', 'primary', 'perso');
  select count(*) into n from public.recipe; r := r || '1. A relit sa recette : ' || n || E'\n';

  -- B essaie de lire, modifier, supprimer, écrire au nom de A
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.recipe; r := r || '2. B voit ' || n || ' recette' || E'\n';
  update public.recipe set name = 'piraté' where id = 'test'; get diagnostics n = row_count; r := r || '3. B modifie : ' || n || ' ligne' || E'\n';
  delete from public.recipe where id = 'test'; get diagnostics n = row_count; r := r || '4. B supprime : ' || n || ' ligne' || E'\n';
  begin
    insert into public.recipe (user_id, id, name, time, servings, shape, tone, source) values (a, 'intrus', 'Faux', 10, 2, 'flower', 'primary', 'perso');
    r := r || '5. B insère pour A : ACCEPTÉ (problème)' || E'\n';
  exception when others then r := r || '5. B insère pour A : refusé (' || sqlerrm || ')' || E'\n';
  end;

  -- Sans connexion
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    select count(*) into n from public.recipe; r := r || '6. Sans connexion : ' || n || ' ligne' || E'\n';
  exception when others then r := r || '6. Sans connexion : refusé (' || sqlerrm || ')' || E'\n';
  end;

  -- A retrouve sa recette intacte
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select count(*) into n from public.recipe where name = 'Recette de A'; r := r || '7. Recette de A intacte : ' || n || E'\n';

  raise exception E'RÉSULTATS (tout est annulé)\n%', r;
end $$;
