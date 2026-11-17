import { Ingredient, IngredientId, StoreId } from '../../data/model';

// Prix corrigés en magasin, par conditionnement, sous la clé « magasin:ingrédient ».
// `kept` : « Garder ce prix pour les prochaines listes ». `list` : valable pour la liste de la semaine seulement.
// Les prix de base restent ceux des ingrédients ; retirer une correction ramène au prix d'origine.
export type PriceOverrides = { kept: Record<string, number>; list: Record<string, number> };
export type PriceScope = keyof PriceOverrides;

// Tout ce qu'il faut pour connaître un prix : les ingrédients (prix de base) et les corrections.
export type Prices = { ingredients: Record<IngredientId, Ingredient>; overrides: PriceOverrides };

export const NO_OVERRIDES: PriceOverrides = { kept: {}, list: {} };

export const priceKey = (store: StoreId, id: IngredientId) => `${store}:${id}`;

// Ordre de priorité du prototype : prix pour cette liste, puis prix gardé, puis prix de base.
export function packPrice({ ingredients, overrides }: Prices, id: IngredientId, store: StoreId) {
  const k = priceKey(store, id);
  return overrides.list[k] ?? overrides.kept[k] ?? ingredients[id].price[store];
}

export function overrideScope(overrides: PriceOverrides, id: IngredientId, store: StoreId): PriceScope | undefined {
  const k = priceKey(store, id);
  if (k in overrides.list) return 'list';
  if (k in overrides.kept) return 'kept';
  return undefined;
}

// Prix saisi pour toute la ligne (ex. 1,30 € pour 2 boîtes) → prix d'un conditionnement, arrondi au centime.
// Une nouvelle correction remplace l'ancienne, quelle que soit sa portée.
export function withLinePrice(overrides: PriceOverrides, id: IngredientId, store: StoreId, linePrice: number, packs: number, scope: PriceScope) {
  const next = withoutOverride(overrides, id, store);
  next[scope] = { ...next[scope], [priceKey(store, id)]: Math.round((linePrice / packs) * 100) / 100 };
  return next;
}

export function withoutOverride(overrides: PriceOverrides, id: IngredientId, store: StoreId): PriceOverrides {
  const k = priceKey(store, id);
  const kept = { ...overrides.kept };
  const list = { ...overrides.list };
  delete kept[k];
  delete list[k];
  return { kept, list };
}

// « Prix que j'ai corrigés » des réglages : les prix gardés, magasin et ingrédient séparés.
export const keptPrices = (overrides: PriceOverrides) =>
  Object.entries(overrides.kept).map(([k, price]) => {
    const [store, id] = k.split(':') as [StoreId, IngredientId];
    return { store, id, price };
  });
