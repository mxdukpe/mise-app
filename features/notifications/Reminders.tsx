import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useCatalog } from '../catalog/CatalogProvider';
import { usePlanning } from '../planning/planningStore';
import { fromWeekKey, plannedMeals } from '../planning/week';
import { useSettings } from '../settings/SettingsProvider';
import { notificationsAllowed, onReminderOpened, reschedule } from './notifications';
import { reminders } from './schedule';

// Garde les rappels programmés à jour : à chaque changement des interrupteurs ou du planning, tout est
// reprogrammé (seulement si les notifications sont autorisées). Ne s'affiche pas.
export function Reminders() {
  const router = useRouter();
  const { settings } = useSettings();
  const { findRecipe } = useCatalog();
  // Les rappels portent sur la semaine en cours, même quand Semaine affiche une semaine à venir.
  const { currentPlan: plan, currentWeek: weekStart, status } = usePlanning();
  const sunday = !!settings?.notifications.sunday;
  const cooking = !!settings?.notifications.cooking;

  useEffect(() => {
    if (status !== 'ready') return;
    const meals = plannedMeals(plan).map((m) => ({
      day: m.day,
      slot: m.slot,
      prepared: m.prepared,
      recipeName: (m.recipeId && findRecipe(m.recipeId)?.name) || 'ton repas',
    }));
    const timer = setTimeout(async () => {
      if (!(await notificationsAllowed())) return;
      await reschedule(reminders({ sunday, cooking }, meals, fromWeekKey(weekStart), new Date()));
    }, 500);
    return () => clearTimeout(timer);
  }, [sunday, cooking, plan, weekStart, status, findRecipe]);

  useEffect(() => onReminderOpened((url) => router.navigate(url as '/semaine')), [router]);

  return null;
}
