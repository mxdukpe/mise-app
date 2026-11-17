import { Recipe, RecipeIngredient, StoreId } from '../../data/model';
import { Prices, packPrice } from '../prices/prices';

// Coût d'une liste d'ingrédients : pour chacun, quantité ÷ taille du conditionnement × prix du conditionnement.
export function ingredientsCost(items: RecipeIngredient[], prices: Prices, store: StoreId) {
  return items.reduce((total, { id, qty }) => total + (qty / prices.ingredients[id].pack) * packPrice(prices, id, store), 0);
}

// Coût d'une recette entière dans un magasin, prix corrigés compris.
export const recipeCost = (recipe: Recipe, prices: Prices, store: StoreId) => ingredientsCost(recipe.ingredients, prices, store);

export const portionCost = (recipe: Recipe, prices: Prices, store: StoreId) => recipeCost(recipe, prices, store) / recipe.servings;
