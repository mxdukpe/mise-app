import React, { useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeProvider';
import { Recipe, Slot } from '../../data/model';
import { useCatalog } from '../../features/catalog/CatalogProvider';
import { suggestTarget } from '../../features/planning/addToPlan';
import { usePlanning } from '../../features/planning/planningStore';
import { DAYS, SLOT_IN_SENTENCE, SLOT_LABELS, dayIndex, dayNumber, findMeal, fromWeekKey, shortDate } from '../../features/planning/week';
import { Button } from '../ui/Button';
import { ButtonGroup } from '../ui/ButtonGroup';
import { Chip } from '../ui/Chip';
import { Sheet } from '../ui/Sheet';
import { BODY_SCALE } from '../ui/TopAppBar';

type Props = {
  recipe: Recipe | null; // null : feuille fermée
  onClose: () => void;
  onAdded: (message: string) => void; // une fois la feuille sortie
};

// Feuille « Ajouter au planning » : la personne choisit le jour et le repas. Le prochain créneau libre est proposé ;
// un créneau déjà pris est remplacé, et la feuille le dit avant de valider.
export function AddToPlanSheet({ recipe, onClose, onAdded }: Props) {
  const { colors, type, spacing } = useTheme();
  const { plan, slots, assign, weekStart, currentWeek } = usePlanning();
  const { findRecipe } = useCatalog();
  const monday = fromWeekKey(weekStart);
  // Dans une semaine à venir, tous les jours sont libres : on part du lundi.
  const today = weekStart === currentWeek ? dayIndex(new Date()) : 0;
  const [shown, setShown] = useState<Recipe | null>(recipe);
  const [target, setTarget] = useState(() => suggestTarget(plan, slots, today, recipe ?? undefined));
  const done = useRef<string | null>(null);

  // Chaque ouverture repart du prochain créneau libre ; la feuille garde sa recette pendant qu'elle se referme.
  if (recipe && recipe !== shown) {
    setShown(recipe);
    setTarget(suggestTarget(plan, slots, today, recipe));
  }

  const taken = findMeal(plan, target.day, target.slot)?.recipeId;
  const takenRecipe = taken && taken !== shown?.id ? findRecipe(taken) : undefined;
  const when = `${DAYS[target.day].lower} ${SLOT_IN_SENTENCE[target.slot]}`;

  const confirm = () => {
    if (!shown) return;
    assign(target.day, target.slot, shown.id);
    done.current = takenRecipe ? `${shown.name} remplace ${takenRecipe.name}, ${when}` : `Ajouté au planning : ${when}`;
    onClose();
  };
  const dismissed = () => {
    const message = done.current;
    done.current = null;
    if (!message) return;
    onAdded(message);
    AccessibilityInfo.announceForAccessibility(message);
  };

  return (
    <Sheet visible={!!recipe} onClose={onClose} onDismissed={dismissed} eyebrow={shown?.name} title="Ajouter au planning">
      <View style={{ gap: spacing[2] }}>
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelLarge, { color: colors.onSurface }]}>
          Jour{' '}
          <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
            · {weekStart === currentWeek ? 'cette semaine' : `semaine du ${shortDate(monday)}`}
          </Text>
        </Text>
        <View accessibilityLabel="Jour" style={[styles.days, { gap: spacing[2] }]}>
          {DAYS.map((d, day) => (
            <Chip
              key={d.short}
              label={`${d.short.charAt(0)}${d.short.slice(1).toLowerCase()} ${dayNumber(monday, day)}`}
              accessibilityLabel={`${d.long} ${dayNumber(monday, day)}${day === today ? ', aujourd’hui' : ''}`}
              selected={target.day === day}
              onPress={() => setTarget({ ...target, day })}
            />
          ))}
        </View>
      </View>
      <View style={{ gap: spacing[2] }}>
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelLarge, { color: colors.onSurface }]}>Repas</Text>
        <ButtonGroup<Slot>
          label="Repas"
          options={slots.map((slot) => ({ value: slot, label: SLOT_LABELS[slot] }))}
          value={slots.includes(target.slot) ? target.slot : slots[0]}
          onChange={(slot) => setTarget({ ...target, slot })}
        />
      </View>
      <Text
        maxFontSizeMultiplier={BODY_SCALE}
        accessibilityLiveRegion="polite"
        style={[type.bodyMedium, styles.note, { color: colors.onSurfaceVariant }]}
      >
        {takenRecipe
          ? `${capitalize(when)}, ${takenRecipe.name} est déjà prévu : il sera remplacé.`
          : taken
            ? `Cette recette est déjà prévue ${when}.`
            : `${capitalize(when)} est libre.`}
      </Text>
      <Button label={takenRecipe ? `Remplacer ${when}` : `Ajouter ${when}`} size="m" block icon="edit-calendar" onPress={confirm} />
    </Sheet>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const styles = StyleSheet.create({
  note: { minHeight: 40 },
  days: { flexDirection: 'row', flexWrap: 'wrap' },
});
