import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { weekKey } from './week';
import { Period, monthKey } from './period';

// Date du jour, relue quand l'app revient au premier plan : ouverte un dimanche soir, elle passe au lundi le lendemain.
function useToday() {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(new Date());
    });
    return () => sub.remove();
  }, []);
  return today;
}

// Clé de la semaine en cours (« 2026-12-07 »).
export function useWeekStart() {
  return weekKey(useToday());
}

// Clé de la liste de courses en cours : celle de la semaine, ou celle du mois pour qui fait ses courses au mois.
// Elle range les cases cochées et les prix corrigés « pour cette liste ».
export function useListKey(period: Period) {
  const today = useToday();
  return period === 'month' ? monthKey(today) : weekKey(today);
}

// Date du jour en clé stable (« 2026-12-11 ») : change une fois par jour, pas à chaque rendu.
export function useTodayKey() {
  const t = useToday();
  return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`;
}
