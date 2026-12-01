// Test des règles d'accès avec 2 comptes, par l'API, exactement comme l'app : URL et clé publique, connexion par
// e-mail et mot de passe. Lancer avec `npm run test:rls` (identifiants dans `.env.test`, jamais commité).
// Les deux comptes de test sont créés au premier lancement s'ils n'existent pas.
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

function client() {
  if (!url || !key) throw new Error('EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_KEY manquent dans .env.test');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function signedIn(email: string | undefined, password: string | undefined) {
  if (!email || !password) throw new Error('Identifiants des comptes de test manquants dans .env.test');
  const c = client();
  let res = await c.auth.signInWithPassword({ email, password });
  if (res.error) {
    const up = await c.auth.signUp({ email, password });
    if (up.error) throw up.error;
    res = await c.auth.signInWithPassword({ email, password });
    if (res.error) throw new Error(`Connexion impossible pour ${email} : ${res.error.message} (confirmation d'e-mail activée ?)`);
  }
  return { c, id: res.data.user!.id };
}

const RECIPE = { id: 'test-rls', name: 'Recette de A', time: 10, servings: 2, shape: 'flower', tone: 'primary', source: 'perso' };

describe('Règles d’accès (RLS) avec 2 comptes', () => {
  let A: { c: SupabaseClient; id: string };
  let B: { c: SupabaseClient; id: string };

  beforeAll(async () => {
    A = await signedIn(process.env.TEST_A_EMAIL, process.env.TEST_A_PASSWORD);
    B = await signedIn(process.env.TEST_B_EMAIL, process.env.TEST_B_PASSWORD);
    await A.c.from('recipe').delete().eq('id', RECIPE.id);
  });

  afterAll(async () => {
    await A.c.from('recipe').delete().eq('id', RECIPE.id);
  });

  it('A crée une recette et la relit', async () => {
    const ins = await A.c.from('recipe').insert(RECIPE);
    expect(ins.error).toBeNull();
    const { data } = await A.c.from('recipe').select('id, user_id').eq('id', RECIPE.id);
    expect(data).toEqual([{ id: RECIPE.id, user_id: A.id }]);
  });

  it('B ne voit pas la recette de A', async () => {
    const { data, error } = await B.c.from('recipe').select('id').eq('user_id', A.id);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it('B ne peut ni modifier ni supprimer la recette de A', async () => {
    const upd = await B.c.from('recipe').update({ name: 'piraté' }).eq('user_id', A.id).select();
    expect(upd.data ?? []).toEqual([]);
    const del = await B.c.from('recipe').delete().eq('user_id', A.id).select();
    expect(del.data ?? []).toEqual([]);
    const { data } = await A.c.from('recipe').select('name').eq('id', RECIPE.id).single();
    expect(data?.name).toBe('Recette de A');
  });

  it('B ne peut pas écrire au nom de A', async () => {
    const { error } = await B.c.from('recipe').insert({ ...RECIPE, id: 'intrus', user_id: A.id });
    expect(error).not.toBeNull();
  });

  it('Sans connexion, rien n’est lisible', async () => {
    const { data } = await client().from('recipe').select('id');
    expect(data ?? []).toEqual([]);
  });
});
