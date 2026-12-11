import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { IngredientId, Slot, WeekSummary } from '../../data/model';
import { SAMPLE_WEEK } from '../../data/demo';
import { loadChecks, loadHistory, loadWeek, saveCheck, saveMeal, saveSummary, saveWeek, weeksToArchive } from '../../db/planning';
import { useSnackbar } from '../../components/ui/Snackbar';
import { SAVE_ERROR, useCatalog } from '../catalog/CatalogProvider';
import { LoadStatus, useSettings } from '../settings/SettingsProvider';
import { DEFAULT_ANSWERS, DEFAULT_PORTIONS } from '../settings/settings';
import { planForMe } from '../settings/preferences';
import { ShoppingList, remainingCount, shoppingList } from './shopping';
import { useWeekStart } from './useWeekStart';
import {
  MealSlotData,
  WeekPlan,
  assignMeal,
  dayIndex,
  emptyWeek,
  findMeal,
  plannedMeals,
  removeMeal,
  restoreMeal,
  sampleWeek,
  summarizeWeek,
  togglePrepared,
  weekCost,
  orderSlots,
} from './week';

type PlanningContextValue = {
  status: LoadStatus;
  reload: () => void;
  refresh: () => void; // relit la base sans écran de chargement (après une synchro)
  weekStart: string; // lundi de la semaine en cours, « 2026-11-09 »
  plan: WeekPlan;
  slots: Slot[]; // créneaux choisis dans les réglages
  weeklyBudget: number;
  portions: number; // portions par repas, réglées dans Réglages
  selectedDay: number;
  setSelectedDay: (day: number) => void;
  assign: (day: number, slot: Slot, recipeId: string) => void; // choisir ou remplacer
  remove: (day: number, slot: Slot) => MealSlotData | undefined; // renvoie le repas retiré, pour « Annuler »
  restore: (meal: MealSlotData) => void;
  togglePrepared: (day: number, slot: Slot) => void;
  loadSample: () => void;
  isEmpty: boolean;
  weekCost: number;
  history: WeekSummary[]; // semaines terminées, de la plus ancienne à la plus récente
  checked: Record<IngredientId, boolean>;
  toggleCheck: (id: IngredientId) => void;
  shopping: ShoppingList; // liste de la semaine dans le magasin courant
  remaining: number; // articles pas encore dans le panier
};

const PlanningContext = createContext<PlanningContextValue | null>(null);

// Planning de la semaine en cours, cases cochées et historique, lus dans SQLite et enregistrés à chaque changement.
// Au lancement, les semaines passées qui ont des repas sont résumées dans l'historique du Bilan.
export function PlanningProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const catalog = useCatalog();
  const { show } = useSnackbar();
  const weekStart = useWeekStart();
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const [plan, setPlan] = useState<WeekPlan>(emptyWeek);
  const [checked, setChecked] = useState<Record<IngredientId, boolean>>({});
  const [history, setHistory] = useState<WeekSummary[]>([]);
  const [selectedDay, setSelectedDay] = useState(() => dayIndex(new Date()));
  const loadedOnce = useRef(false);
  // Toujours dans l'ordre de la journée (petit-déj, midi, goûter, dîner).
  const slots = orderSlots(settings?.slots ?? DEFAULT_ANSWERS.slots);
  const weeklyBudget = settings?.weeklyBudget ?? DEFAULT_ANSWERS.weeklyBudget;
  const portions = settings?.portions ?? DEFAULT_PORTIONS;
  const { status: catalogStatus, findRecipe, portionCost, prices, store } = catalog;

  useEffect(() => {
    if (catalogStatus !== 'ready') return;
    let active = true;
    (async () => {
      // Le coût d'une semaine passée est recalculé avec les prix d'aujourd'hui : l'historique des prix n'est pas gardé.
      for (const past of await weeksToArchive(db, weekStart)) {
        const pastPlan = await loadWeek(db, past);
        await saveSummary(db, summarizeWeek(past, pastPlan, weekCost(pastPlan, findRecipe, portionCost, portions), weeklyBudget));
      }
      const [p, c, h] = await Promise.all([loadWeek(db, weekStart), loadChecks(db, weekStart), loadHistory(db)]);
      if (!active) return;
      setPlan(p);
      setChecked(c);
      setHistory(h);
      // Le jour choisi revient à aujourd'hui au premier chargement seulement, pas après une synchro.
      if (!loadedOnce.current) setSelectedDay(dayIndex(new Date()));
      loadedOnce.current = true;
      setStatus('ready');
    })().catch(() => active && setStatus('error'));
    return () => {
      active = false;
    };
    // L'archivage ne se refait qu'au changement de semaine, pas à chaque changement de prix ou de budget.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, weekStart, catalogStatus, attempt]);

  // Le créneau change tout de suite à l'écran, puis il est enregistré.
  const change = useCallback(
    (next: WeekPlan, day: number, slot: Slot) => {
      setPlan(next);
      const meal = findMeal(next, day, slot);
      if (meal) saveMeal(db, weekStart, meal).catch(() => show(SAVE_ERROR));
    },
    [db, weekStart, show],
  );

  const value = useMemo<PlanningContextValue>(() => {
    const list = shoppingList(plan, findRecipe, prices, store, portions);
    return {
      status: catalogStatus === 'error' ? 'error' : status,
      reload: () => {
        setStatus('loading');
        setAttempt((n) => n + 1);
        if (catalogStatus === 'error') catalog.reload();
      },
      refresh: () => setAttempt((n) => n + 1),
      weekStart,
      plan,
      slots,
      weeklyBudget,
      portions,
      selectedDay,
      setSelectedDay,
      assign: (day, slot, recipeId) => change(assignMeal(plan, day, slot, recipeId), day, slot),
      remove: (day, slot) => {
        const { plan: next, removed } = removeMeal(plan, day, slot);
        change(next, day, slot);
        return removed;
      },
      restore: (meal) => change(restoreMeal(plan, meal), meal.day, meal.slot),
      togglePrepared: (day, slot) => change(togglePrepared(plan, day, slot), day, slot),
      loadSample: () => {
        const next = sampleWeek(planForMe(SAMPLE_WEEK, catalog.recipes, settings?.preferences ?? []), slots);
        setPlan(next);
        saveWeek(db, weekStart, next).catch(() => show(SAVE_ERROR));
      },
      isEmpty: plannedMeals(plan).length === 0,
      weekCost: weekCost(plan, findRecipe, portionCost, portions),
      history,
      checked,
      toggleCheck: (id) => {
        const on = !checked[id];
        setChecked({ ...checked, [id]: on });
        saveCheck(db, weekStart, id, on).catch(() => show(SAVE_ERROR));
      },
      shopping: list,
      remaining: remainingCount(list, checked),
    };
  }, [plan, findRecipe, prices, store, catalogStatus, status, weekStart, slots, weeklyBudget, portions, selectedDay, change, history, checked, db, show, portionCost, catalog, settings?.preferences]);

  return <PlanningContext.Provider value={value}>{children}</PlanningContext.Provider>;
}

export function usePlanning() {
  const ctx = useContext(PlanningContext);
  if (!ctx) throw new Error('usePlanning doit être utilisé à l’intérieur de <PlanningProvider>.');
  return ctx;
}
