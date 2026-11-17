import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { weekKey } from './week';

// Clé de la semaine en cours. Recalculée quand l'app revient au premier plan : ouverte un dimanche soir,
// elle passe à la nouvelle semaine le lundi.
export function useWeekStart() {
  const [week, setWeek] = useState(() => weekKey(new Date()));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setWeek(weekKey(new Date()));
    });
    return () => sub.remove();
  }, []);
  return week;
}
