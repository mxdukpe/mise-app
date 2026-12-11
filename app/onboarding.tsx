import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../ThemeProvider';
import { STORES, StoreId } from '../data/model';
import { useSettings } from '../features/settings/SettingsProvider';
import { DEFAULT_ANSWERS, DEFAULT_PORTIONS, OnboardingAnswers, PORTIONS, PREFERENCES, Preference, stepPortions, toggleSlot } from '../features/settings/settings';
import { SLOTS, SLOT_LABELS } from '../features/planning/week';
import { BudgetPicker } from '../components/onboarding/BudgetPicker';
import { ButtonGroup } from '../components/ui/ButtonGroup';
import { PERIOD_LABELS, Period, convertBudget } from '../features/planning/period';
import { StoreTile } from '../components/onboarding/StoreTile';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';
import { IconButton } from '../components/ui/IconButton';
import { StickerCollage } from '../components/ui/StickerCollage';
import { SwitchRow } from '../components/ui/SwitchRow';
import { useSnackbar } from '../components/ui/Snackbar';
import { BODY_SCALE, TITLE_SCALE } from '../components/ui/TopAppBar';
import { GridPaper } from '../components/ui/GridPaper';

// Enseignes proposées. Lidl et Carrefour n'ont pas encore leurs propres prix : ils sont estimés d'après Aldi et Auchan,
// et chacun les corrige en rayon.
const TILES: { id: StoreId; support: string }[] = [
  { id: 'aldi', support: 'Prix de base' },
  { id: 'auchan', support: 'Prix de base' },
  { id: 'lidl', support: 'Prix estimés' },
  { id: 'carrefour', support: 'Prix estimés' },
];

// Bienvenue en un seul écran (plus de pages à faire glisser) : budget, portions, repas et magasins, puis « C'est parti ».
// Tout se change ensuite dans Réglages ; « Passer » garde les valeurs proposées.
export default function OnboardingScreen() {
  const { colors, type, fonts, shape, spacing, size } = useTheme();
  const router = useRouter();
  const { finish, skip } = useSettings();
  const { show } = useSnackbar();
  const [answers, setAnswers] = useState<OnboardingAnswers>({ ...DEFAULT_ANSWERS, portions: DEFAULT_PORTIONS });
  const portions = answers.portions ?? DEFAULT_PORTIONS;
  const period: Period = answers.period ?? 'week';
  // Passer au mois garde le même rythme de dépense : 40 € par semaine deviennent 175 € par mois.
  const setPeriod = (next: Period) =>
    setAnswers((a) => ({ ...a, period: next, weeklyBudget: convertBudget(a.weeklyBudget, a.period ?? 'week', next) }));

  const handleSkip = async () => {
    await skip();
    router.replace('/semaine');
  };
  const handleFinish = async () => {
    await finish(answers);
    router.replace('/semaine');
  };

  const togglePreference = (p: Preference) =>
    setAnswers((a) => ({ ...a, preferences: a.preferences.includes(p) ? a.preferences.filter((x) => x !== p) : [...a.preferences, p] }));
  const toggleStore = (id: StoreId) => {
    if (answers.stores.includes(id) && answers.stores.length === 1) {
      show('Garde au moins un magasin : ses prix servent à ta liste');
      return;
    }
    setAnswers((a) => ({ ...a, stores: a.stores.includes(id) ? a.stores.filter((s) => s !== id) : [...a.stores, id] }));
  };

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.surface }]}>
      <GridPaper />
      <ScrollView contentContainerStyle={{ paddingTop: spacing[2], paddingHorizontal: spacing[6], paddingBottom: spacing[6], gap: spacing[6] }}>
        <View style={[styles.between, { height: size.tapMin }]}>
          <Text style={[type.titleLarge, { fontFamily: fonts.display, color: colors.onSurface }]}>mise.</Text>
          <Button label="Passer" variant="text" hint="Garde les réglages proposés et ouvre l’app" onPress={handleSkip} />
        </View>

        <StickerCollage compact />

        <View style={{ gap: spacing[3] }}>
          <Text accessibilityRole="header" accessibilityLabel="Ta semaine, planifiée en 5 minutes." maxFontSizeMultiplier={TITLE_SCALE} style={[type.displaySmall, { color: colors.onSurface }]}>
            Ta semaine,{'\n'}
            <Text style={[type.accent, { color: colors.onSurface }]}>planifiée en 5 minutes.</Text>
          </Text>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, { color: colors.onSurfaceVariant }]}>
            Quatre réglages et on y va. Tout se change ensuite dans Réglages.
          </Text>
        </View>

        <Section n={1} title="Ton budget" support="Tu fais tes courses chaque semaine, ou une fois par mois ? On te prévient quand tu approches du budget.">
          <ButtonGroup label="Période" options={(['week', 'month'] as const).map((p) => ({ value: p, label: PERIOD_LABELS[p] }))} value={period} onChange={setPeriod} />
          <BudgetPicker value={answers.weeklyBudget} period={period} onChange={(weeklyBudget) => setAnswers((a) => ({ ...a, weeklyBudget }))} />
        </Section>

        <Section n={2} title="Pour combien de personnes ?" support="Chaque recette, ta liste et ton budget suivent ce nombre.">
          <View style={[styles.between, { paddingVertical: spacing[3], paddingHorizontal: spacing[4], borderRadius: shape.lgPlus, backgroundColor: colors.surfaceContainerLow }]}>
            <IconButton
              icon="remove"
              label="Une personne de moins"
              variant="tonal"
              disabled={portions <= PORTIONS.min}
              onPress={() => setAnswers((a) => ({ ...a, portions: stepPortions(portions, -1) }))}
            />
            <Text
              accessibilityLabel={`${portions} ${portions > 1 ? 'portions' : 'portion'} par repas`}
              maxFontSizeMultiplier={1.4}
              style={[type.headlineLarge, styles.num, { color: colors.onSurface }]}
            >
              {portions} <Text style={[type.accentSmall, { color: colors.onSurfaceVariant }]}>{portions > 1 ? 'portions' : 'portion'}</Text>
            </Text>
            <IconButton
              icon="add"
              label="Une personne de plus"
              variant="filled"
              disabled={portions >= PORTIONS.max}
              onPress={() => setAnswers((a) => ({ ...a, portions: stepPortions(portions, 1) }))}
            />
          </View>
        </Section>

        <Section n={3} title="Les repas à planifier">
          <View style={[styles.wrap, { gap: spacing[2] }]}>
            {SLOTS.map((slot) => (
              <Chip
                key={slot}
                label={SLOT_LABELS[slot]}
                accessibilityLabel={SLOT_LABELS[slot]}
                selected={answers.slots.includes(slot)}
                onPress={() => setAnswers((a) => ({ ...a, slots: toggleSlot(a.slots, slot) }))}
              />
            ))}
          </View>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelLarge, { color: colors.onSurface, marginTop: spacing[2] }]}>
            Des préférences ? <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>(facultatif)</Text>
          </Text>
          <View style={[styles.wrap, { gap: spacing[2] }]}>
            {PREFERENCES.map((p) => (
              <Chip key={p} label={p} accessibilityLabel={p} selected={answers.preferences.includes(p)} onPress={() => togglePreference(p)} />
            ))}
          </View>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
            Il manque la tienne ? Tu pourras écrire tes propres préférences dans Réglages.
          </Text>
        </Section>

        <Section n={4} title="Où fais-tu tes courses ?" support="Les prix de ta liste viennent de ces magasins. Tu pourras les corriger en rayon.">
          <View accessibilityLabel="Magasins" style={[styles.wrap, { gap: spacing[2] }]}>
            {TILES.map((t) => (
              <StoreTile key={t.id} name={STORES[t.id]} support={t.support} selected={answers.stores.includes(t.id)} onPress={() => toggleStore(t.id)} />
            ))}
          </View>
          <View style={{ paddingVertical: spacing[2], paddingHorizontal: spacing[4], borderRadius: shape.lgPlus, backgroundColor: colors.surfaceContainerLow }}>
            <SwitchRow
              label="Trouver les magasins proches"
              support="Utilise ta position, seulement quand l’app est ouverte."
              value={answers.nearbyStores}
              onChange={(nearbyStores) => setAnswers((a) => ({ ...a, nearbyStores }))}
            />
          </View>
        </Section>
      </ScrollView>

      {/* Toujours visible : on peut valider sans descendre jusqu'en bas. */}
      <View style={{ paddingHorizontal: spacing[6], paddingTop: spacing[2], paddingBottom: spacing[4], backgroundColor: colors.surface }}>
        <Button label="C’est parti" size="m" icon="check" block onPress={handleFinish} />
      </View>
    </SafeAreaView>
  );
}

// Une rubrique numérotée du carnet : pastille « 1 », titre, phrase d'aide, puis le réglage.
function Section({ n, title, support, children }: { n: number; title: string; support?: string; children: React.ReactNode }) {
  const { colors, type, fonts, spacing } = useTheme();
  return (
    <View style={{ gap: spacing[3] }}>
      <View style={[styles.row, { gap: spacing[3] }]}>
        <View style={[styles.number, { borderColor: colors.outline, backgroundColor: colors.peche }]}>
          <Text style={[type.titleSmall, { fontFamily: fonts.monoBold, color: colors.onPrimaryContainer }]}>{n}</Text>
        </View>
        <View style={styles.flex}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.titleLarge, { color: colors.onSurface }]}>{title}</Text>
          {support ? <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>{support}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  num: { fontVariant: ['tabular-nums'] },
  number: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 1, transform: [{ rotate: '-6deg' }] },
});
