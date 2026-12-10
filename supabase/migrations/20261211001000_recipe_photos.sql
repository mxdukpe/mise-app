-- Photos de recettes : prises ou choisies par la personne, ou reprises de la page d'une recette importée.
-- Seau public en lecture (les photos s'affichent dans l'app par leur adresse), écriture limitée à son propre dossier
-- « <id du compte>/… ». Taille et formats limités.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recipe-photos', 'recipe-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "recipe photos: ajouter dans son dossier" on storage.objects for insert to authenticated
  with check (bucket_id = 'recipe-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "recipe photos: remplacer dans son dossier" on storage.objects for update to authenticated
  using (bucket_id = 'recipe-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "recipe photos: supprimer dans son dossier" on storage.objects for delete to authenticated
  using (bucket_id = 'recipe-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
