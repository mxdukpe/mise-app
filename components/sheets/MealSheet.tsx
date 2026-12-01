import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../ThemeProvider';
import { usePlanning } from '../../features/planning/planningStore';
import { dayTitle, fromWeekKey } from '../../features/planning/week';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';
import { SlotTarget } from './PickRecipeSheet';

export type MealChoice = 'replace' | 'remove';

type Props = {
  target: (SlotTarget & { name: string }) | null;
  onClose: () => void;
  onChoice: (choice: MealChoice, target: SlotTarget) => void; // une fois la feuille fermée
};

// Feuille « Remplacer ou retirer un repas » (05b, sans maquette) : ouverte par un appui long sur un repas.
// Le choix s'applique une fois la feuille sortie, comme les autres feuilles : enchaîner sur « Choisir une recette »
// ou retirer le repas avec « Annuler » dans la snackbar.
export function MealSheet({ target, onClose, onChoice }: Props) {
  const { spacing } = useTheme();
  const { weekStart } = usePlanning();
  const [shown, setShown] = useState(target);
  const choice = useRef<MealChoice | null>(null);

  // La feuille garde son repas pendant qu'elle se referme.
  if (target && target !== shown) setShown(target);

  const choose = (c: MealChoice) => {
    choice.current = c;
    onClose();
  };

  const dismissed = () => {
    const c = choice.current;
    choice.current = null;
    if (c && shown) onChoice(c, { day: shown.day, slot: shown.slot });
  };

  return (
    <Sheet
      visible={!!target}
      onClose={onClose}
      onDismissed={dismissed}
      eyebrow={shown ? `${dayTitle(fromWeekKey(weekStart), shown.day)} · ${shown.slot}` : undefined}
      title={shown?.name ?? 'Repas'}
    >
      <View style={{ gap: spacing[2] }}>
        <Button label="Remplacer" variant="tonal" size="m" icon="swap-horiz" block hint="Choisis une autre recette pour ce créneau" onPress={() => choose('replace')} />
        <Button label="Retirer du planning" variant="outlined" size="m" icon="remove-circle-outline" block onPress={() => choose('remove')} />
      </View>
    </Sheet>
  );
}
