// Supprime le compte de la personne connectée, et toutes ses lignes avec lui (on delete cascade).
// Seule cette fonction utilise la clé secrète (SUPABASE_SERVICE_ROLE_KEY, fournie par Supabase, jamais dans l'app).
// La personne est identifiée par son jeton de session : on ne peut supprimer que son propre compte.
import { createClient } from 'jsr:@supabase/supabase-js@2';

// Appel depuis un navigateur (version web de l'app) : le navigateur demande d'abord l'autorisation (requête OPTIONS),
// il faut lui répondre avec ces en-têtes. L'origine reste ouverte : l'accès se joue sur le jeton de session, pas sur un cookie.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  const authorization = req.headers.get('Authorization');
  if (!authorization) return json({ error: 'Non connecté' }, 401);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  // Le jeton est vérifié par Supabase Auth : il donne l'identité de la personne connectée.
  const { data, error } = await admin.auth.getUser(authorization.replace(/^Bearer\s+/i, ''));
  if (error || !data.user) return json({ error: 'Session invalide' }, 401);

  const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
  if (deleteError) return json({ error: 'Suppression impossible' }, 500);

  return json({ deleted: true });
});
