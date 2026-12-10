import { ImportedRecipe } from '../features/recipes/importParse';
import { supabase } from './supabase';

// Lire une recette à partir de son lien, par l'Edge Function import-recipe (le navigateur ou le téléphone ne peut pas
// lire Marmiton directement : la page n'est pas faite pour être lue par une autre app, et sur le web le CORS l'interdit).
export class ImportError extends Error {}

const MESSAGES: Record<number, string> = {
  400: 'Ce lien ne ressemble pas à l’adresse d’une page de recette.',
  401: 'Reconnecte-toi pour importer une recette.',
  422: 'Pas de recette lisible sur cette page. Ouvre la page de la recette elle-même, ou écris-la toi-même.',
  502: 'Le site ne répond pas. Réessaie dans un instant.',
};

export async function importRecipe(url: string): Promise<ImportedRecipe> {
  const { data, error } = await supabase.functions.invoke('import-recipe', { body: { url } });
  if (error) {
    const response = (error as { context?: Response }).context;
    const status = response?.status ?? 0;
    throw new ImportError(MESSAGES[status] ?? 'Import impossible. Vérifie ta connexion, puis réessaie.');
  }
  return data as ImportedRecipe;
}
