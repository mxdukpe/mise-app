// Version de transition (lot 0) branchée sur SQLite : la mise en page fidèle à 04, 05 et 05b arrive au lot 1.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../ThemeProvider';
import { SAMPLE_WEEK } from '../../data/demo';
import { useCatalog } from '../../features/catalog/CatalogProvider';
import { usePlanning } from '../../features/planning/planningStore';
import { LEFTOVER_MINUTES, dayIndex, dayTitle, findMeal, fromWeekKey, isLeftover, mealsOfDay, plannedMeals, sampleWeek, weekRange } from '../../features/planning/week';
import { BudgetGauge } from '../../components/ui/BudgetGauge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { MealSlot } from '../../components/ui/MealSlot';
import { TopAppBar } from '../../components/ui/TopAppBar';
import { DaySelector } from '../../components/DaySelector';
import { PickRecipeSheet, SlotTarget } from '../../components/sheets/PickRecipeSheet';

export default function SemaineScreen() {
  const { colors, type, shape, spacing, elevation } = useTheme();
  const router = useRouter();
  const { findRecipe, portionCost } = useCatalog();
  const { status, reload, weekStart, plan, slots, weeklyBudget, selectedDay, setSelectedDay, togglePrepared, loadSample, isEmpty, weekCost } = usePlanning();
  const [pick, setPick] = useState<SlotTarget | null>(null);

  const monday = fromWeekKey(weekStart);
  const today = dayIndex(new Date());
  // Comme dans le prototype : le jour choisi et le lendemain.
  const shownDays = selectedDay < 6 ? [selectedDay, selectedDay + 1] : [selectedDay];
  const sampleCount = plannedMeals(sampleWeek(SAMPLE_WEEK, slots)).length;

  let body: React.ReactNode;
  if (status === 'loading') {
    body = (
      <View style={[styles.center, { paddingVertical: spacing[12] }]}>
        <LoadingIndicator label="Chargement de ta semaine" />
      </View>
    );
  } else if (status === 'error') {
    body = (
      <EmptyState
        tone="error"
        title="Impossible d’afficher ta semaine"
        text="Tes repas sont toujours enregistrés sur ton téléphone. Réessaie."
        action={{ label: 'Réessayer', icon: 'refresh', onPress: reload }}
      />
    );
  } else if (isEmpty) {
    body = (
      <EmptyState
        title="Ta semaine est vide"
        text={`Laisse Mise proposer ${sampleCount} repas dans ton budget, ou choisis-les toi-même créneau par créneau.`}
        action={{ label: 'Planifier pour moi', icon: 'auto-awesome', onPress: loadSample }}
        secondary={{ label: 'Choisir moi-même', onPress: () => setPick({ day: today, slot: slots[slots.length - 1] }) }}
      />
    );
  } else {
    body = (
      <View style={{ gap: spacing[4] }}>
        <DaySelector selected={selectedDay} onSelect={setSelectedDay} hasMeals={(day) => mealsOfDay(plan, day, slots) > 0} />
        {shownDays.map((day) => (
          <View key={day} style={{ gap: spacing[2] }}>
            <View style={[styles.dayHeader, { gap: spacing[2], paddingHorizontal: spacing[1] }]}>
              {day === today ? (
                <Text style={[type.labelMedium, { color: colors.tertiary }]}>AUJOURD’HUI</Text>
              ) : day === today + 1 ? (
                <Text style={[type.labelMedium, { color: colors.onSurfaceVariant }]}>DEMAIN</Text>
              ) : null}
              <Text accessibilityRole="header" style={[type.titleMedium, { color: colors.onSurface }]}>
                {dayTitle(monday, day)}
              </Text>
            </View>
            {slots.map((slot) => {
              const meal = findMeal(plan, day, slot);
              const recipe = meal?.recipeId ? findRecipe(meal.recipeId) : undefined;
              const leftover = !!recipe && isLeftover(plan, day, slot, findRecipe);
              return (
                <MealSlot
                  key={slot}
                  label={slot === 'midi' ? 'Midi' : 'Soir'}
                  meal={
                    recipe
                      ? { name: recipe.name + (leftover ? ' (reste)' : ''), minutes: leftover ? LEFTOVER_MINUTES : recipe.time, cost: portionCost(recipe) }
                      : undefined
                  }
                  done={!!meal?.prepared}
                  onAdd={() => setPick({ day, slot })}
                  onOpen={() => recipe && router.push(`/recipe/${recipe.id}`)}
                  onToggleDone={() => togglePrepared(day, slot)}
                />
              );
            })}
          </View>
        ))}
        <Button label="Générer ma liste de courses" size="m" block icon="shopping-basket" onPress={() => router.push('/courses')} />
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.surface }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing[3], paddingBottom: spacing[8], gap: spacing[4] }}>
        <TopAppBar overline={weekRange(monday)} title="Ta semaine" />
        {status === 'ready' ? (
          <View style={[elevation.level1, { backgroundColor: colors.surfaceContainerLow, borderRadius: shape.lgPlus, padding: spacing[4], gap: spacing[1] }]}>
            <View style={styles.between}>
              <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>Coût prévu · {plannedMeals(plan).length} repas</Text>
              <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>Budget hebdo</Text>
            </View>
            <BudgetGauge spent={weekCost} budget={weeklyBudget} />
          </View>
        ) : null}
        {body}
      </ScrollView>
      <PickRecipeSheet target={pick} onClose={() => setPick(null)} onChosen={({ day }) => setSelectedDay(day)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 8 },
  dayHeader: { flexDirection: 'row', alignItems: 'baseline' },
});
