import type { ImageSourcePropType } from 'react-native';

// Photos livrées avec l'app (recettes de départ), désignées dans la base par `app:<clé>` : elles s'affichent hors
// ligne et ne pèsent rien dans Supabase. Une recette importée garde l'adresse https de sa photo.
const BUNDLED: Record<string, ImageSourcePropType> = {};

// Source d'image d'une recette, ou null sans photo (la fiche garde alors sa forme Expressive).
export function recipeImage(image: string | undefined): ImageSourcePropType | null {
  if (!image) return null;
  if (image.startsWith('app:')) return BUNDLED[image.slice(4)] ?? null;
  if (image.startsWith('https://')) return { uri: image };
  return null;
}
