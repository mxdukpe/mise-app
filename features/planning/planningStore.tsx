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
import { useListKey, useTodayKey, useWeekStart } from './useWeekStart';
import { Period, mealsInMonth, monthName, monthWeeks, weeklyShare } from './period';
import {
  MealSlotData,
  WeekPlan,
  addDays,
  assignMeal,
  fromWeekKey,
  weekKey,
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
  currentWeek: string; // lundi de la semaine en cours, « 2026-11-09 »
  weekStart: string; // lundi de la semaine affichée dans Semaine (la semaine en cours, ou une semaine à venir)
  showWeek: (weekStart: string) => void;
  canGoBack: boolean; // pas avant la semaine en cours
  canGoForward: boolean; // au plus WEEKS_AHEAD semaines à l'avance
  plan: WeekPlan; // planning de la semaine affichée
  currentPlan: WeekPlan; // planning de la semaine en cours (rappels)
  slots: Slot[]; // créneaux choisis dans les réglages
  period: Period;
  periodLabel: string; // « semaine » ou « décembre »
  budget: number; // budget de la période
  spent: number; // coût des repas prévus sur la période
  periodMeals: number; // repas prévus sur la période
  weeklyBudget: number; // part d'une semaine dans le budget (Bilan)
  portions: number; // portions par repas, réglées dans Réglages
  selectedDay: number;
  setSelectedDay: (day: number) => void;
  assign: (day: number, slot: Slot, recipeId: string) => void; // choisir ou remplacer, dans la semaine affichée
  remove: (day: number, slot: Slot) => MealSlotData | undefined; // renvoie le repas retiré, pour « Annuler »
  restore: (meal: MealSlotData) => void;
  togglePrepared: (day: number, slot: Slot) => void;
  loadSample: () => void;
  isEmpty: boolean;
  weekCost: number; // coût de la semaine affichée
  history: WeekSummary[]; // semaines terminées, de la plus ancienne à la plus récente
  checked: Record<IngredientId, boolean>;
  toggleCheck: (id: IngredientId) => void;
  shopping: ShoppingList; // liste de la période dans le magasin courant
  remaining: number; // articles pas encore dans le panier
};

// Jusqu'où on peut planifier à l'avance : de quoi couvrir un mois entier, même en fin de mois.
export const WEEKS_AHEAD = 5;

const PlanningContext = createContext<PlanningContextValue | null>(null);

// Planning, cases cochées et historique, lus dans SQLite et enregistrés à chaque changement. Les plannings sont gardés
// par semaine : la semaine en cours, celle affichée, et en période au mois toutes les semaines du mois.
// Au lancement, les semaines passées qui ont des repas sont résumées dans l'historique du Bilan.
export function PlanningProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const catalog = useCatalog();
  const { show } = useSnackbar();
  const currentWeek = useWeekStart();
  const todayKey = useTodayKey();
  const period: Period = settings?.period ?? 'week';
  const listKey = useListKey(period);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const [plans, setPlans] = useState<Record<string, WeekPlan>>({});
  const [viewWeek, setViewWeek] = useState(currentWeek);
  const [checked, setChecked] = useState<Record<IngredientId, boolean>>({});
  const [history, setHistory] = useState<WeekSummary[]>([]);
  const [selectedDay, setSelectedDay] = useState(() => dayIndex(new Date()));
  const loadedOnce = useRef(false);
  // Toujours dans l'ordre de la journée (petit-déj, midi, goûter, dîner).
  const slots = orderSlots(settings?.slots ?? DEFAULT_ANSWERS.slots);
  const budget = settings?.weeklyBudget ?? DEFAULT_ANSWERS.weeklyBudget;
  const weeklyBudget = weeklyShare(budget, period);
  const portions = settings?.portions ?? DEFAULT_PORTIONS;
  const { status: catalogStatus, findRecipe, portionCost, prices, store } = catalog;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const today = useMemo(() => new Date(), [todayKey]);
  const weeksOfMonth = useMemo(() => monthWeeks(today), [today]);
  // Semaines à avoir en mémoire : en cours, affichée, et celles du mois quand on fait ses courses au mois.
  const needed = useMemo(
    () => [...new Set([currentWeek, viewWeek, ...(period === 'month' ? weeksOfMonth : [])])].sort(),
    [currentWeek, viewWeek, period, weeksOfMonth],
  );

  // Nouvelle semaine (l'app rouverte un lundi) : on revient sur la semaine en cours, ou plus tard si on regardait déjà
  // une semaine à venir.
  const [seenWeek, setSeenWeek] = useState(currentWeek);
  if (seenWeek !== currentWeek) {
    setSeenWeek(currentWeek);
    if (viewWeek < currentWeek) setViewWeek(currentWeek);
  }

  useEffect(() => {
    if (catalogStatus !== 'ready') return;
    let active = true;
    (async () => {
      // Le coût d'une semaine passée est recalculé avec les prix d'aujourd'hui : l'historique des prix n'est pas gardé.
      for (const past of await weeksToArchive(db, currentWeek)) {
        const pastPlan = await loadWeek(db, past);
        await saveSummary(db, summarizeWeek(past, pastPlan, weekCost(pastPlan, findRecipe, portionCost, portions), weeklyBudget));
      }
      const h = await loadHistory(db);
      if (!active) return;
      setHistory(h);
    })().catch(() => active && setStatus('error'));
    return () => {
      active = false;
    };
    // L'archivage ne se refait qu'au changement de semaine, pas à chaque changement de prix ou de budget.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, currentWeek, catalogStatus, attempt]);

  // Plannings des semaines utiles : tous relus après une synchro (attempt), sinon seulement ceux qui manquent.
  const loadedAttempt = useRef(-1);
  useEffect(() => {
    if (catalogStatus !== 'ready') return;
    let active = true;
    const fresh = loadedAttempt.current !== attempt;
    const missing = fresh ? needed : needed.filter((w) => !plans[w]);
    if (!missing.length) return;
    Promise.all(missing.map((w) => loadWeek(db, w)))
      .then((loaded) => {
        if (!active) return;
        loadedAttempt.current = attempt;
        setPlans((prev) => ({ ...(fresh ? {} : prev), ...Object.fromEntries(missing.map((w, i) => [w, loaded[i]])) }));
        // Le jour choisi revient à aujourd'hui au premier chargement seulement, pas après une synchro.
        if (!loadedOnce.current) setSelectedDay(dayIndex(new Date()));
        loadedOnce.current = true;
        setStatus('ready');
      })
      .catch(() => active && setStatus('error'));
    return () => {
      active = false;
    };
  }, [db, needed, catalogStatus, attempt, plans]);

  // Cases cochées de la liste en cours (de la semaine, ou du mois).
  useEffect(() => {
    let active = true;
    loadChecks(db, listKey)
      .then((c) => active && setChecked(c))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [db, listKey, attempt]);

  const plan = plans[viewWeek] ?? EMPTY;
  const currentPlan = plans[currentWeek] ?? EMPTY;

  // Le créneau change tout de suite à l'écran, puis il est enregistré.
  const change = useCallback(
    (next: WeekPlan, day: number, slot: Slot) => {
      setPlans((prev) => ({ ...prev, [viewWeek]: next }));
      const meal = findMeal(next, day, slot);
      if (meal) saveMeal(db, viewWeek, meal).catch(() => show(SAVE_ERROR));
    },
    [db, viewWeek, show],
  );

  const showWeek = useCallback(
    (week: string) => {
      setViewWeek(week);
      setSelectedDay(week === currentWeek ? dayIndex(new Date()) : 0);
    },
    [currentWeek],
  );

  const value = useMemo<PlanningContextValue>(() => {
    // La période : la semaine en cours, ou les jours du mois répartis sur ses semaines.
    const periodPlan = period === 'month' ? mealsInMonth(Object.fromEntries(weeksOfMonth.map((w) => [w, plans[w] ?? EMPTY])), today) : currentPlan;
    const list = shoppingList(periodPlan, findRecipe, prices, store, portions);
    const lastWeek = weekKey(addDays(fromWeekKey(currentWeek), 7 * WEEKS_AHEAD));
    return {
      status: catalogStatus === 'error' ? 'error' : status,
      reload: () => {
        setStatus('loading');
        setAttempt((n) => n + 1);
        if (catalogStatus === 'error') catalog.reload();
      },
      refresh: () => setAttempt((n) => n + 1),
      currentWeek,
      weekStart: viewWeek,
      showWeek,
      canGoBack: viewWeek > currentWeek,
      canGoForward: viewWeek < lastWeek,
      plan,
      currentPlan,
      slots,
      period,
      periodLabel: period === 'month' ? monthName(today) : 'semaine',
      budget,
      spent: weekCost(periodPlan, findRecipe, portionCost, portions),
      periodMeals: plannedMeals(periodPlan).length,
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
        setPlans((prev) => ({ ...prev, [viewWeek]: next }));
        saveWeek(db, viewWeek, next).catch(() => show(SAVE_ERROR));
      },
      isEmpty: plannedMeals(plan).length === 0,
      weekCost: weekCost(plan, findRecipe, portionCost, portions),
      history,
      checked,
      toggleCheck: (id) => {
        const on = !checked[id];
        setChecked({ ...checked, [id]: on });
        saveCheck(db, listKey, id, on).catch(() => show(SAVE_ERROR));
      },
      shopping: list,
      remaining: remainingCount(list, checked),
    };
  }, [
    plans, plan, currentPlan, viewWeek, currentWeek, showWeek, period, weeksOfMonth, today, findRecipe, prices, store, catalogStatus,
    status, slots, budget, weeklyBudget, portions, selectedDay, change, history, checked, db, show, portionCost, catalog,
    settings?.preferences, listKey,
  ]);

  return <PlanningContext.Provider value={value}>{children}</PlanningContext.Provider>;
}

const EMPTY = emptyWeek();

export function usePlanning() {
  const ctx = useContext(PlanningContext);
  if (!ctx) throw new Error('usePlanning doit être utilisé à l’intérieur de <PlanningProvider>.');
  return ctx;
}
