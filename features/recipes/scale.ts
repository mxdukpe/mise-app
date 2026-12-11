// Les recettes s'affichent pour le nombre de portions choisi dans les réglages : une recette écrite pour 4 et lue
// pour 2 voit ses quantités divisées par deux. La recette enregistrée garde ses propres portions (celles de la
// source), seule la lecture change.

import { Recipe, RecipeIngredient } from '../../data/model';

export const scaleFactor = (recipe: Pick<Recipe, 'servings'>, portions: number) =>
  recipe.servings > 0 ? portions / recipe.servings : 1;

export const scaledIngredients = (recipe: Pick<Recipe, 'servings' | 'ingredients'>, portions: number): RecipeIngredient[] => {
  const f = scaleFactor(recipe, portions);
  return recipe.ingredients.map((i) => ({ ...i, qty: i.qty * f }));
};
