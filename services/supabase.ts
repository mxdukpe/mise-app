import { AppState, Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import Storage from 'expo-sqlite/kv-store';

// Client Supabase de l'app : URL et clé PUBLIQUE seulement (`.env`). Les données restent protégées par les règles
// d'accès (RLS) côté serveur ; la clé secrète ne quitte jamais Supabase.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const isSupabaseConfigured = Boolean(url && key);

// La session est gardée dans le stockage clé-valeur d'expo-sqlite (un fichier à part de mise.db) :
// vider les données de l'app à la déconnexion ne touche pas à la session, et inversement.
export const supabase = createClient(url ?? 'http://localhost', key ?? 'cle-manquante', {
  auth: {
    storage: Storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Recommandation de Supabase pour React Native : rafraîchir la session seulement quand l'app est au premier plan.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
