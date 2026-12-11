import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../ThemeProvider';
import { euro } from '../features/format';
import { usePlanning } from '../features/planning/planningStore';
import { currentStreak, dayIndex, fromWeekKey, plannedMeals, preparedCount, shortDate, weekRange } from '../features/planning/week';
import { EmptyState } from '../components/ui/EmptyState';
import { ExpressiveShape } from '../components/ui/ExpressiveShape';
import { useSnackbarAnchor } from '../components/ui/Snackbar';
import { BODY_SCALE, TITLE_SCALE, TopAppBar } from '../components/ui/TopAppBar';
import { WavyProgress } from '../components/ui/WavyProgress';
import { useReduceMotion } from '../components/ui/motion';
import { WeekChart } from '../components/WeekChart';
import { OfflineBanner } from '../components/ui/OfflineBanner';
import { LoadingIndicator } from '../components/ui/LoadingIndicator';
import { applyForced, retry, useForcedState } from '../features/dev/forcedState';
import { GridPaper } from '../components/ui/GridPaper';

const SUN = 150;
const MEAL_BLOCK = 12;
const MEAL_GAP = 4;

// Bilan de la semaine en cours, calculé à partir du planning. L'historique arrivera avec SQLite (phases 1 et 4).
export default function BilanScreen() {
  const { colors, type, shape, spacing, elevation, springs } = useTheme();
  // En très grande taille de texte, Série et Budget passent l'un sous l'autre, en pleine largeur.
  const stacked = useWindowDimensions().fontScale >= 1.5;
  // Écran ouvert depuis la carte « Ta semaine en chiffres » de Semaine : pas de barre de navigation dessous.
  useSnackbarAnchor(0);
  const router = useRouter();
  const reduced = useReduceMotion();
  const { status, reload, plan, weekCost, weeklyBudget, weekStart } = usePlanning();

  const monday = fromWeekKey(weekStart);
  const planned = plannedMeals(plan).length;
  const prepared = preparedCount(plan);
  const streak = currentStreak(plan, dayIndex(new Date()));
  const margin = weeklyBudget - weekCost;

  // Rebond du chiffre des repas à l'ouverture ; fondu seul si le mouvement est réduit.
  const numScale = useSharedValue(reduced ? 1 : 0.8);
  useEffect(() => {
    numScale.value = reduced ? 1 : withSpring(1, springs.spatialFast);
  }, [reduced, numScale, springs]);
  const numAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: numScale.value }] }));

  // Contenu, chargement, vide ou erreur (l'état peut être forcé en développement, pour les captures).
  const view = applyForced(status === 'ready' ? (planned ? 'ready' : 'empty') : status, useForcedState());

  if (view !== 'ready') {
    return (
      <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.surface }]}>
        <GridPaper />
        <TopAppBar title="Ta semaine" accent="en chiffres." subtitle={`Semaine du ${weekRange(monday)}`} onBack={() => router.back()} />
        <OfflineBanner style={{ marginHorizontal: spacing[4] }} />
        <View style={styles.emptyWrap}>
          {view === 'loading' ? (
            <LoadingIndicator label="Chargement du bilan" />
          ) : view === 'error' ? (
            <EmptyState
              tone="error"
              title="Impossible d’afficher ton bilan"
              text="Ton planning est toujours enregistré sur ton téléphone. Réessaie."
              action={{ label: 'Réessayer', icon: 'refresh', onPress: retry(reload) }}
            />
          ) : (
            <EmptyState
              title="Pas encore de bilan"
              text="Planifie des repas cette semaine : tu verras ici ce que tu as préparé et ton budget."
              action={{ label: 'Planifier ma semaine', icon: 'calendar-month', onPress: () => router.navigate('/semaine') }}
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.surface }]}>
      <GridPaper />
      <TopAppBar title="Ta semaine" accent="en chiffres." subtitle={`Semaine du ${weekRange(monday)}`} onBack={() => router.back()} />
      <OfflineBanner style={{ marginHorizontal: spacing[4] }} />

      <ScrollView contentContainerStyle={[styles.scroll, { padding: spacing[4], gap: spacing[4], paddingBottom: spacing[8] }]}>
        <View
          accessible
          accessibilityLabel={`Repas préparés : ${prepared} sur ${planned} prévus`}
          style={[styles.hero, elevation.level2, { backgroundColor: colors.primary, borderRadius: shape.xl, padding: spacing[5], gap: spacing[3] }]}
        >
          <View style={styles.sun} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <ExpressiveShape name="sunny" size={SUN} tone="primary" />
          </View>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, { color: colors.onPrimary, textTransform: 'uppercase' }]}>Repas préparés</Text>
          <View style={[styles.heroRow, { gap: spacing[2] }]}>
            <Animated.Text maxFontSizeMultiplier={TITLE_SCALE} style={[type.displayLarge, { color: colors.onPrimary, fontVariant: ['tabular-nums'] }, numAnimStyle]}>
              {prepared}
            </Animated.Text>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.titleMedium, { color: colors.onPrimary }]}>sur {planned} prévus</Text>
          </View>
          <View style={[styles.blocks, { gap: MEAL_GAP }]}>
            {Array.from({ length: planned }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.block,
                  { borderRadius: shape.xs, backgroundColor: i < prepared ? colors.primaryContainer : colors.onPrimary, opacity: i < prepared ? 1 : 0.25 },
                ]}
              />
            ))}
          </View>
        </View>

        <View style={[!stacked && styles.twoCols, { gap: spacing[2] }]}>
          <View
            accessible
            accessibilityLabel={`Série : ${streak} ${streak > 1 ? 'jours' : 'jour'} d’affilée à suivre ton plan`}
            style={[!stacked && styles.col, { backgroundColor: colors.tertiaryContainer, borderRadius: shape.lgPlus, padding: spacing[4], gap: spacing[1] }]}
          >
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, { color: colors.onTertiaryContainer, textTransform: 'uppercase' }]}>Série</Text>
            <Text maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineMedium, { color: colors.onTertiaryContainer }]}>
              {streak} {streak > 1 ? 'jours' : 'jour'}
            </Text>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onTertiaryContainer }]}>d’affilée à suivre ton plan</Text>
          </View>

          <View style={[!stacked && styles.col, { backgroundColor: colors.surfaceContainerLow, borderRadius: shape.lgPlus, padding: spacing[4], gap: spacing[1] }]}>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, { color: colors.onSurfaceVariant, textTransform: 'uppercase' }]}>Budget</Text>
            <Text maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineMedium, { color: colors.onSurface, fontVariant: ['tabular-nums'] }]}>{euro(weekCost)}</Text>
            <WavyProgress value={weekCost / weeklyBudget} tone={weekCost > weeklyBudget ? 'error' : weekCost >= 0.85 * weeklyBudget ? 'warning' : 'primary'} label="Budget utilisé" />
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
              sur {euro(weeklyBudget)} · {margin >= 0 ? `${euro(margin)} de marge` : `${euro(-margin)} de dépassement`}
            </Text>
          </View>
        </View>

        <View style={[elevation.level1, { backgroundColor: colors.surfaceContainerLow, borderRadius: shape.lgPlus, padding: spacing[4], gap: spacing[3] }]}>
          <View style={styles.chartHeader}>
            <Text maxFontSizeMultiplier={BODY_SCALE} accessibilityRole="header" style={[type.titleMedium, { color: colors.onSurface }]}>Tes semaines</Text>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodySmall, { color: colors.onSurfaceVariant }]}>repas préparés</Text>
          </View>
          <WeekChart data={[{ label: shortDate(monday), value: prepared, max: planned, isCurrent: true }]} />
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodySmall, { color: colors.onSurfaceVariant }]}>Tes semaines précédentes s’ajouteront ici.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1 },
  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { overflow: 'hidden' },
  sun: { position: 'absolute', right: -36, top: -36 },
  heroRow: { flexDirection: 'row', alignItems: 'baseline' },
  blocks: { flexDirection: 'row', height: MEAL_BLOCK },
  block: { flex: 1 },
  twoCols: { flexDirection: 'row' },
  col: { flex: 1 },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
});
