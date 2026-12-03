import { Slot } from '../../data/model';

// Rappels de Mise (Réglages, maquette 13), calculés sans toucher au téléphone : fonction pure, testée.
// - Rappel du dimanche : chaque dimanche à 18 h, planifier la semaine.
// - Rappel avant de cuisiner : 30 min avant le repas du soir (19 h 30), pour chaque soir planifié et pas encore préparé.

export const SUNDAY = { weekday: 1, hour: 18, minute: 0 }; // 1 = dimanche pour expo-notifications
export const DINNER = { hour: 19, minute: 30 };
export const LEAD_MINUTES = 30;

export type Reminder = {
  id: string;
  title: string;
  body: string;
  trigger: { kind: 'weekly'; weekday: number; hour: number; minute: number } | { kind: 'date'; date: Date };
};

export type PlannedMeal = { day: number; slot: Slot; recipeName: string; prepared: boolean };

export function reminders(
  settings: { sunday: boolean; cooking: boolean },
  meals: PlannedMeal[],
  monday: Date,
  now: Date,
): Reminder[] {
  const out: Reminder[] = [];
  if (settings.sunday) {
    out.push({
      id: 'dimanche',
      title: 'Ta semaine t’attend',
      body: 'Prends 10 minutes pour planifier tes repas. Ta liste de courses suivra.',
      trigger: { kind: 'weekly', ...SUNDAY },
    });
  }
  if (settings.cooking) {
    for (const meal of meals) {
      if (meal.slot !== 'soir' || meal.prepared) continue;
      const date = new Date(monday);
      date.setDate(monday.getDate() + meal.day);
      date.setHours(DINNER.hour, DINNER.minute - LEAD_MINUTES, 0, 0);
      if (date <= now) continue;
      out.push({
        id: `cuisine-${meal.day}`,
        title: `Dans ${LEAD_MINUTES} min : ${meal.recipeName}`,
        body: 'Ouvre ta semaine pour retrouver la recette.',
        trigger: { kind: 'date', date },
      });
    }
  }
  return out;
}
