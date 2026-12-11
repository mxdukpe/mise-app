import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../ThemeProvider';
import { SAMPLE_WEEK } from '../../data/demo';
import { Slot } from '../../data/model';
import { useCatalog } from '../../features/catalog/CatalogProvider';
import { usePlanning } from '../../features/planning/planningStore';
import {
  LEFTOVER_MINUTES,
  dayIndex,
  dayNumber,
  dayTitle,
  findMeal,
  fromWeekKey,
  isLeftover,
  mealsOfDay,
  plannedMeals,
  preparedCount,
  sampleWeek,
  weekKey,
  weekRange,
  addDays,
  startOfWeek,
  SLOT_LABELS,
  SLOT_TINT,
} from '../../features/planning/week';
import { BudgetGauge } from '../../components/ui/BudgetGauge';
import { IconButton } from '../../components/ui/IconButton';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { MealSlot } from '../../components/ui/MealSlot';
import { useSnackbar, useSnackbarAnchor } from '../../components/ui/Snackbar';
import { BODY_SCALE, TopAppBar } from '../../components/ui/TopAppBar';
import { DaySelector } from '../../components/DaySelector';
import { MealChoice, MealSheet } from '../../components/sheets/MealSheet';
import { PickRecipeSheet, SlotTarget } from '../../components/sheets/PickRecipeSheet';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { applyForced, retry, useForcedState } from '../../features/dev/forcedState';
import { GridPaper } from '../../components/ui/GridPaper';

// Semaine (04 vide, 05 remplie) : budget, barre des jours, jour choisi et lendemain, « Générer ma liste » en bas.
// Appui long sur un repas : feuille 05b pour le remplacer ou le retirer.
export default function SemaineScreen() {
  const { colors, type, shape, spacing, size } = useTheme();
  const router = useRouter();
  const { show } = useSnackbar();
  const { findRecipe, portionCost } = useCatalog();
  const {
    status, reload, weekStart, currentWeek, showWeek, canGoBack, canGoForward, plan, slots, period, periodLabel, budget, spent, periodMeals,
    portions, selectedDay, setSelectedDay, togglePrepared, loadSample, isEmpty, weekCost, remove, restore,
  } = usePlanning();
  const [pick, setPick] = useState<SlotTarget | null>(null);
  const [mealMenu, setMealMenu] = useState<(SlotTarget & { name: string }) | null>(null);

  // « Annuler » peut arriver quelques secondes après le retrait : il doit rétablir le planning d'alors, pas celui du retrait.
  const restoreRef = useRef(restore);
  useEffect(() => {
    restoreRef.current = restore;
  }, [restore]);

  // Contenu, chargement, vide ou erreur (l'état peut être forcé en développement, pour les captures).
  const view = applyForced(status === 'ready' ? (isEmpty ? 'empty' : 'ready') : status, useForcedState());
  // Plus de bouton « Générer ma liste » qui changeait d'onglet tout seul : la liste se fait d'elle-même, et la pastille
  // de l'onglet Courses compte ses articles.
  useSnackbarAnchor(size.navBar);

  const monday = fromWeekKey(weekStart);
  const today = weekKey(startOfWeek(new Date())) === weekStart ? dayIndex(new Date()) : -1;
  // Comme dans le prototype : le jour choisi et le lendemain.
  const shownDays = selectedDay < 6 ? [selectedDay, selectedDay + 1] : [selectedDay];
  const sampleCount = plannedMeals(sampleWeek(SAMPLE_WEEK, slots)).length;

  const removeWithUndo = (day: number, slot: Slot) => {
    const removed = remove(day, slot);
    const recipe = removed?.recipeId ? findRecipe(removed.recipeId) : undefined;
    if (!removed || !recipe) return;
    show(`Repas retiré : ${recipe.name}`, { label: 'Annuler', onPress: () => restoreRef.current(removed) });
  };

  const onMealChoice = (choice: MealChoice, target: SlotTarget) => {
    if (choice === 'replace') setPick(target);
    else removeWithUndo(target.day, target.slot);
  };

  let body: React.ReactNode;
  if (view === 'loading') {
    body = (
      <View style={[styles.center, { paddingVertical: spacing[12] }]}>
        <LoadingIndicator label="Chargement de ta semaine" />
      </View>
    );
  } else if (view === 'error') {
    body = (
      <EmptyState
        tone="error"
        title="Impossible d’afficher ta semaine"
        text="Tes repas sont toujours enregistrés sur ton téléphone. Réessaie."
        action={{ label: 'Réessayer', icon: 'refresh', onPress: retry(reload) }}
      />
    );
  } else if (view === 'empty') {
    body = (
      <View style={[styles.flex, styles.centerY]}>
        <EmptyState
          title={today >= 0 ? 'Ta semaine est vide' : 'Rien de prévu pour l’instant'}
          text={`Laisse Mise proposer ${sampleCount} repas dans ton budget, ou choisis-les toi-même créneau par créneau.`}
          action={{ label: 'Planifier pour moi', icon: 'auto-awesome', onPress: loadSample }}
          secondary={{ label: 'Choisir moi-même', onPress: () => setPick({ day: selectedDay, slot: slots[slots.length - 1] }) }}
        />
      </View>
    );
  } else {
    body = (
      <>
        <DaySelector
          selected={selectedDay}
          onSelect={setSelectedDay}
          today={today}
          dayNumber={(day) => dayNumber(monday, day)}
          meals={(day) => mealsOfDay(plan, day, slots)}
          slots={slots.length}
        />
        {shownDays.map((day) => (
          <View key={day} style={{ gap: spacing[2] }}>
            <View style={[styles.dayHeader, { gap: spacing[2], paddingHorizontal: spacing[1] }]}>
              {day === today ? (
                <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, { color: colors.tertiary }]}>AUJOURD’HUI</Text>
              ) : day === today + 1 && today >= 0 ? (
                <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, { color: colors.onSurfaceVariant }]}>DEMAIN</Text>
              ) : null}
              <Text maxFontSizeMultiplier={BODY_SCALE} accessibilityRole="header" style={[type.titleMedium, { color: colors.onSurface }]}>
                {dayTitle(monday, day)}
              </Text>
            </View>
            {slots.map((slot) => {
              const meal = findMeal(plan, day, slot);
              const recipe = meal?.recipeId ? findRecipe(meal.recipeId) : undefined;
              const leftover = !!recipe && isLeftover(plan, day, slot, findRecipe);
              const name = recipe ? recipe.name + (leftover ? ' (reste)' : '') : '';
              return (
                <MealSlot
                  key={slot}
                  label={SLOT_LABELS[slot]}
                  color={colors[SLOT_TINT[slot]]}
                  meal={recipe ? { name, minutes: leftover ? LEFTOVER_MINUTES : recipe.time, cost: portionCost(recipe) * portions, portions, recipe } : undefined}
                  done={!!meal?.prepared}
                  onAdd={() => setPick({ day, slot })}
                  onOpen={() => recipe && router.push(`/recipe/${recipe.id}`)}
                  onToggleDone={() => togglePrepared(day, slot)}
                  onMore={() => setMealMenu({ day, slot, name })}
                  onReplace={() => setPick({ day, slot })}
                  onRemove={() => removeWithUndo(day, slot)}
                />
              );
            })}
          </View>
        ))}
      </>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.surface }]}>
      <GridPaper />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing[3], paddingBottom: spacing[4], gap: spacing[4] }}>
        <TopAppBar title="Ta semaine," accent="à table." />
        <WeekSwitcher
          label={weeksFrom(currentWeek, weekStart)}
          range={weekRange(monday)}
          onPrev={canGoBack ? () => showWeek(weekKey(addDays(monday, -7))) : undefined}
          onNext={canGoForward ? () => showWeek(weekKey(addDays(monday, 7))) : undefined}
        />
        <OfflineBanner />
        {/* À la semaine : le budget de la semaine affichée. Au mois : celui du mois, toutes semaines comprises. */}
        {view === 'ready' || view === 'empty' ? (
          period === 'month' ? (
            <BudgetGauge spent={spent} budget={budget} meals={periodMeals} label={`BUDGET ${periodLabel.toUpperCase()}`} />
          ) : (
            <BudgetGauge spent={weekCost} budget={budget} meals={plannedMeals(plan).length} />
          )
        ) : null}
        {body}
        {view === 'ready' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ta semaine en chiffres : ${preparedCount(plan)} sur ${plannedMeals(plan).length} repas préparés. Voir le bilan`}
            onPress={() => router.push('/bilan')}
            style={({ pressed }) => [
              styles.between,
              styles.centerRow,
              {
                borderRadius: shape.lgPlus,
                padding: spacing[4],
                backgroundColor: pressed ? colors.surfaceContainerHigh : colors.surfaceContainerLow,
              },
            ]}
          >
            <View style={styles.flex}>
              <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.titleMedium, { color: colors.onSurface }]}>Ta semaine en chiffres</Text>
              <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
                {preparedCount(plan)} repas {preparedCount(plan) > 1 ? 'préparés' : 'préparé'} sur {plannedMeals(plan).length}
              </Text>
            </View>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelLarge, { color: colors.primary }]}>Voir le bilan</Text>
            <MaterialIcons name="chevron-right" size={24} color={colors.primary} />
          </Pressable>
        ) : null}
      </ScrollView>
      <MealSheet target={mealMenu} onClose={() => setMealMenu(null)} onChoice={onMealChoice} />
      <PickRecipeSheet target={pick} onClose={() => setPick(null)} onChosen={({ day }) => setSelectedDay(day)} />
    </SafeAreaView>
  );
}

// « Cette semaine », « Semaine prochaine », « Dans 3 semaines »
function weeksFrom(current: string, shown: string) {
  const n = Math.round((fromWeekKey(shown).getTime() - fromWeekKey(current).getTime()) / (7 * 86_400_000));
  return n === 0 ? 'Cette semaine' : n === 1 ? 'Semaine prochaine' : `Dans ${n} semaines`;
}

// Bandeau pour passer d'une semaine à l'autre : on peut planifier jusqu'à 5 semaines à l'avance (un mois entier).
function WeekSwitcher({ label, range, onPrev, onNext }: { label: string; range: string; onPrev?: () => void; onNext?: () => void }) {
  const { colors, type, spacing } = useTheme();
  return (
    <View style={[styles.switcher, { gap: spacing[2] }]}>
      <IconButton icon="chevron-left" label="Semaine précédente" variant="tonal" disabled={!onPrev} onPress={() => onPrev?.()} />
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${label}, ${range}`} style={styles.switcherText}>
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.titleMedium, { color: colors.onSurface }]}>{label}</Text>
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.upper, { color: colors.onSurfaceVariant }]}>{range}</Text>
      </View>
      <IconButton icon="chevron-right" label="Semaine suivante" variant="tonal" disabled={!onNext} onPress={() => onNext?.()} />
    </View>
  );
}

const styles = StyleSheet.create({
  switcher: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switcherText: { flex: 1, alignItems: 'center' },
  upper: { textTransform: 'uppercase' },
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  centerY: { justifyContent: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 8 },
  centerRow: { alignItems: 'center', flexWrap: 'nowrap' },
  dayHeader: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
});
