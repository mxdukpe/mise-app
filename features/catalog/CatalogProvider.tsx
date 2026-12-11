import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { Ingredient, IngredientId, Recipe, StoreId, shopFor } from '../../data/model';
import { insertIngredient, loadIngredients, loadOverrides, loadRecipes, saveOverrides, saveRecipe } from '../../db/catalog';
import { useSnackbar } from '../../components/ui/Snackbar';
import { useListKey } from '../planning/useWeekStart';
import { LoadStatus, useSettings } from '../settings/SettingsProvider';
import { NO_OVERRIDES, PriceOverrides, PriceScope, Prices, withLinePrice, withoutOverride } from '../prices/prices';
import { portionCost, recipeCost } from '../recipes/cost';

type CatalogContextValue = {
  status: LoadStatus;
  reload: () => void;
  refresh: () => void; // relit la base sans écran de chargement (après une synchro)
  ingredients: Record<IngredientId, Ingredient>;
  recipes: Recipe[]; // carnet : recettes de démarrage, créées et importées
  findRecipe: (id: string) => Recipe | undefined; // carnet, ou idée de Découvrir déjà affichée
  inLibrary: (id: string) => boolean;
  saveRecipe: (recipe: Recipe) => Promise<void>; // créer, modifier ou importer
  addIngredients: (items: Record<IngredientId, Ingredient>) => Promise<void>; // nouveaux ingrédients d'une recette importée
  showIdeas: (ideas: Recipe[]) => void; // idées de Découvrir, pour pouvoir ouvrir leur fiche
  store: StoreId; // magasin de la liste, lu dans les réglages
  prices: Prices;
  setLinePrice: (id: IngredientId, linePrice: number, packs: number, scope: PriceScope) => void;
  resetPrice: (id: IngredientId) => void;
  setOverrides: (overrides: PriceOverrides) => void; // « Annuler » une correction, « Revenir aux prix de base »
  recipeCost: (recipe: Recipe) => number;
  portionCost: (recipe: Recipe) => number;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export const SAVE_ERROR = 'Ce changement n’a pas pu être enregistré. Réessaie.';

// Recettes, ingrédients et prix corrigés, lus dans SQLite au lancement puis enregistrés à chaque changement.
export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const { show } = useSnackbar();
  // Les prix corrigés « pour cette liste » suivent la liste en cours : de la semaine, ou du mois.
  const listKey = useListKey(settings?.period ?? 'week');
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const [ingredients, setIngredients] = useState<Record<IngredientId, Ingredient>>({});
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [ideas, setIdeas] = useState<Recipe[]>([]);
  const [overrides, setOverridesState] = useState<PriceOverrides>(NO_OVERRIDES);
  const store = settings?.currentStore ?? 'aldi';

  useEffect(() => {
    let active = true;
    Promise.all([loadIngredients(db), loadRecipes(db), loadOverrides(db, listKey)])
      .then(([i, r, o]) => {
        if (!active) return;
        setIngredients(i);
        setRecipes(r);
        setOverridesState(o);
        setStatus('ready');
      })
      .catch(() => active && setStatus('error'));
    return () => {
      active = false;
    };
  }, [db, listKey, attempt]);

  const persistOverrides = useCallback(
    (next: PriceOverrides) => {
      setOverridesState(next);
      saveOverrides(db, next, listKey).catch(() => show(SAVE_ERROR));
    },
    [db, listKey, show],
  );

  const value = useMemo<CatalogContextValue>(() => {
    const prices = { ingredients, overrides };
    return {
      status,
      reload: () => {
        setStatus('loading');
        setAttempt((n) => n + 1);
      },
      refresh: () => setAttempt((n) => n + 1),
      ingredients,
      recipes,
      findRecipe: (id) => recipes.find((r) => r.id === id) ?? ideas.find((r) => r.id === id),
      inLibrary: (id) => recipes.some((r) => r.id === id),
      saveRecipe: async (recipe) => {
        await saveRecipe(db, recipe);
        setRecipes((prev) => (prev.some((r) => r.id === recipe.id) ? prev.map((r) => (r.id === recipe.id ? recipe : r)) : [recipe, ...prev]));
      },
      addIngredients: async (items) => {
        for (const [id, ingredient] of Object.entries(items)) await insertIngredient(db, id, ingredient);
        setIngredients((prev) => ({ ...prev, ...items }));
      },
      showIdeas: setIdeas,
      store,
      prices,
      setLinePrice: (id, linePrice, packs, scope) =>
        persistOverrides(withLinePrice(overrides, id, shopFor(ingredients[id], store), linePrice, packs, scope)),
      resetPrice: (id) => persistOverrides(withoutOverride(overrides, id, shopFor(ingredients[id], store))),
      setOverrides: persistOverrides,
      recipeCost: (recipe) => recipeCost(recipe, prices, store),
      portionCost: (recipe) => portionCost(recipe, prices, store),
    };
  }, [status, ingredients, recipes, ideas, overrides, store, db, persistOverrides]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog doit être utilisé à l’intérieur de <CatalogProvider>.');
  return ctx;
}
