import { DISCOVER_RECIPES, INGREDIENTS } from '../data/demo';
import { Recipe } from '../data/model';

// Recettes venues d'ailleurs, à importer dans le carnet. Aujourd'hui : les idées d'exemple du prototype.
// Plus tard : l'API de recettes choisie (phase 8), sans changer l'écran Découvrir.
export type DiscoverService = {
  // Idées dont le nom ou un ingrédient contient `query` (toutes si la recherche est vide).
  search(query: string): Promise<Recipe[]>;
};

export const demoDiscover: DiscoverService = {
  search: async (query) => {
    const q = query.trim().toLowerCase();
    if (!q) return DISCOVER_RECIPES;
    return DISCOVER_RECIPES.filter(
      (r) => r.name.toLowerCase().includes(q) || r.ingredients.some((i) => INGREDIENTS[i.id].name.toLowerCase().includes(q)),
    );
  },
};

export const discoverService: DiscoverService = demoDiscover;
