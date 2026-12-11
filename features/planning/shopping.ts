// Liste de courses calculée à partir du planning de la semaine, comme dans le prototype :
// autant de portions par créneau que dans les réglages, quantités additionnées puis arrondies au conditionnement, rayons dans l'ordre du magasin.
// La liste n'est jamais enregistrée : seules les cases cochées le sont.

import { AISLES, AISLE_ORDER, Aisle, IngredientId, Recipe, SHOPS, Shop, StoreId, shopFor } from '../../data/model';
import { listQty } from '../format';
import { PriceScope, Prices, overrideScope, packPrice } from '../prices/prices';
import { WeekPlan, plannedMeals } from './week';

export type ShoppingEntry = {
  ingredientId: IngredientId;
  name: string;
  aisle: Aisle;
  shop: Shop; // où l'acheter : l'enseigne de la liste, ou l'épicerie africaine
  packs: number;
  qty: string; // « 2 × 400 g »
  price: number; // prix de la ligne
  edited?: PriceScope; // prix corrigé : gardé, ou pour cette liste seulement
};

// Un rayon du magasin, ou « Épicerie africaine » en dernier pour ce que le magasin ne vend pas.
export type AisleGroup = { aisle: Aisle | 'afrique'; label: string; items: ShoppingEntry[] };

export type ShoppingList = { groups: AisleGroup[]; items: ShoppingEntry[]; total: number };

export function shoppingList(
  plan: WeekPlan,
  findRecipe: (id: string) => Recipe | undefined,
  prices: Prices,
  store: StoreId,
  portions = 1,
): ShoppingList {
  const need: Record<IngredientId, number> = {};
  for (const meal of plannedMeals(plan)) {
    const recipe = findRecipe(meal.recipeId!);
    if (!recipe) continue;
    for (const { id, qty } of recipe.ingredients) need[id] = (need[id] ?? 0) + (qty / recipe.servings) * portions;
  }

  const items: ShoppingEntry[] = Object.entries(need).map(([id, qty]) => {
    const ing = prices.ingredients[id];
    // La petite marge évite d'acheter un conditionnement de plus à cause d'un arrondi (ex. 2,0000001).
    const packs = Math.max(1, Math.ceil(qty / ing.pack - 1e-6));
    const shop = shopFor(ing, store);
    return {
      ingredientId: id,
      name: ing.name,
      aisle: ing.aisle,
      shop,
      packs,
      qty: listQty(ing, packs),
      price: packs * packPrice(prices, id, store),
      edited: overrideScope(prices.overrides, id, shop),
    };
  });

  const byName = (a: ShoppingEntry, b: ShoppingEntry) => a.name.localeCompare(b.name, 'fr');
  const groups: AisleGroup[] = [
    ...AISLE_ORDER[store].map((aisle) => ({
      aisle,
      label: AISLES[aisle],
      items: items.filter((e) => e.shop === store && e.aisle === aisle).sort(byName),
    })),
    { aisle: 'afrique' as const, label: SHOPS.afrique, items: items.filter((e) => e.shop === 'afrique').sort(byName) },
  ].filter((g) => g.items.length > 0);

  return { groups, items, total: items.reduce((t, i) => t + i.price, 0) };
}

// Total de la même liste dans chaque magasin choisi, pour comparer Aldi et Auchan.
export function compareStores(plan: WeekPlan, findRecipe: (id: string) => Recipe | undefined, prices: Prices, stores: StoreId[], portions = 1) {
  return stores.map((store) => ({ store, total: shoppingList(plan, findRecipe, prices, store, portions).total }));
}

// Articles pas encore dans le panier (pastille de l'onglet Courses).
export const remainingCount = (list: ShoppingList, checked: Record<IngredientId, boolean>) =>
  list.items.filter((i) => !checked[i.ingredientId]).length;

// Texte de la liste pour la feuille de partage d'iOS.
export function shoppingText(list: ShoppingList, storeName: string, euro: (n: number) => string) {
  const groups = list.groups.map((g) => `${g.label}\n${g.items.map((i) => `- ${i.name} (${i.qty}) : ${euro(i.price)}`).join('\n')}`);
  return `Ma liste de courses (${storeName})\n\n${groups.join('\n\n')}\n\nTotal estimé : ${euro(list.total)}`;
}
