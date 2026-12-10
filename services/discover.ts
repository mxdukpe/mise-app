import { DISCOVER_RECIPES, INGREDIENTS } from '../data/demo';
import { Ingredient, IngredientId, Recipe } from '../data/model';
import { supabase } from './supabase';

// Recettes à découvrir, à ajouter à ses recettes. Depuis la phase 2 : le catalogue Mise dans Supabase (tables
// recipe_catalog et ingredient_catalog, en lecture seule). Les ingrédients qu'il apporte en plus sont ajoutés au
// catalogue du téléphone par l'écran Découvrir, pour que coûts et liste de courses marchent tout de suite.
export type DiscoverResult = { recipes: Recipe[]; ingredients: Record<IngredientId, Ingredient> };

export type DiscoverService = {
  // Idées dont le nom ou un ingrédient contient `query` (toutes si la recherche est vide).
  search(query: string): Promise<DiscoverResult>;
};

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Recherche dans le nom ou les ingrédients, sans tenir compte des accents ni des majuscules.
export function filterIdeas(recipes: Recipe[], query: string, ingredients: Record<IngredientId, Ingredient>): Recipe[] {
  const q = plain(query.trim());
  if (!q) return recipes;
  return recipes.filter(
    (r) => plain(r.name).includes(q) || r.ingredients.some((i) => ingredients[i.id] && plain(ingredients[i.id].name).includes(q)),
  );
}

// Exemples enregistrés dans l'app (tests, démo sans réseau).
export const demoDiscover: DiscoverService = {
  search: async (query) => ({ recipes: filterIdeas(DISCOVER_RECIPES, query, INGREDIENTS), ingredients: {} }),
};

type IngredientRow = { id: string; name: string; recipe_name: string | null; aisle: Ingredient['aisle']; unit: Ingredient['unit']; pack: number; show: Ingredient['show'] | null; price: Ingredient['price'] };
type RecipeRow = { id: string; name: string; time: number; servings: number; shape: Recipe['shape']; tone: Recipe['tone']; tags: string[]; ingredients: Recipe['ingredients']; steps: string[]; image: string | null };

export const toIngredient = (r: IngredientRow): Ingredient => ({
  name: r.name,
  ...(r.recipe_name ? { recipeName: r.recipe_name } : {}),
  aisle: r.aisle,
  unit: r.unit,
  pack: Number(r.pack),
  ...(r.show ? { show: r.show } : {}),
  price: r.price ?? {},
});

export const toRecipe = (r: RecipeRow): Recipe => ({
  id: r.id,
  name: r.name,
  time: r.time,
  servings: r.servings,
  shape: r.shape,
  tone: r.tone,
  tags: r.tags,
  ingredients: r.ingredients,
  steps: r.steps,
  source: 'decouvrir',
  ...(r.image ? { image: r.image } : {}),
});

// Le catalogue est petit (une trentaine de recettes) : il est lu en entier une fois, puis filtré sur le téléphone.
let loaded: Promise<DiscoverResult> | null = null;

async function loadCatalog(): Promise<DiscoverResult> {
  const [recipes, ingredients] = await Promise.all([
    supabase.from('recipe_catalog').select('id, name, time, servings, shape, tone, tags, ingredients, steps, image').order('name'),
    supabase.from('ingredient_catalog').select('id, name, recipe_name, aisle, unit, pack, show, price'),
  ]);
  if (recipes.error) throw recipes.error;
  if (ingredients.error) throw ingredients.error;
  return {
    recipes: (recipes.data as RecipeRow[]).map(toRecipe),
    ingredients: Object.fromEntries((ingredients.data as IngredientRow[]).map((r) => [r.id, toIngredient(r)])),
  };
}

export const catalogDiscover: DiscoverService = {
  search: async (query) => {
    loaded = loaded ?? loadCatalog();
    let all: DiscoverResult;
    try {
      all = await loaded;
    } catch (e) {
      loaded = null; // « Réessayer » relira le catalogue
      throw e;
    }
    return { recipes: filterIdeas(all.recipes, query, { ...INGREDIENTS, ...all.ingredients }), ingredients: all.ingredients };
  },
};

export const discoverService: DiscoverService = catalogDiscover;
