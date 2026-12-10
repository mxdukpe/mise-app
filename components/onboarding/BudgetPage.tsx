import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { BUDGET, OnboardingAnswers, PREFERENCES, Preference, clampBudget, stepBudget, toggleSlot } from '../../features/settings/settings';
import { SLOTS, SLOT_LABELS } from '../../features/planning/week';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { IconButton } from '../ui/IconButton';
import { PageDots } from '../ui/PageDots';
import { useReduceMotion } from '../ui/motion';
import { TITLE_SCALE } from '../ui/TopAppBar';

// Montant en Fraunces 57/64 (display-large M3) : pas de token à cette taille dans theme.ts.
const FIGURE = { fontSize: 57, lineHeight: 64 };
const DIGIT_WIDTH = 34; // largeur d'un chiffre en Fraunces 57 (chiffres tabulaires)

type Props = {
  index: number;
  answers: OnboardingAnswers;
  onChange: (answers: OnboardingAnswers) => void;
  onGoTo: (index: number) => void;
  onSkip: () => void;
};

// Le chiffre rebondit à chaque changement de budget ; rien en mouvement réduit.
function useBump(value: number, reduced: boolean) {
  const { springs } = useTheme();
  const scale = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    scale.value = 0.86;
    scale.value = withSpring(1, springs.spatialFast);
  }, [value, reduced, scale, springs]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}

export function BudgetPage({ index, answers, onChange, onGoTo, onSkip }: Props) {
  const { colors, type, fonts, shape, spacing, size } = useTheme();
  const reduced = useReduceMotion();
  const bump = useBump(answers.weeklyBudget, reduced);

  const setBudget = (weeklyBudget: number) => {
    onChange({ ...answers, weeklyBudget });
    setDraft(null);
    AccessibilityInfo.announceForAccessibility(`${weeklyBudget} euros par semaine`);
  };
  // Montant tapé au clavier : gardé tel quel pendant la saisie, ramené entre le minimum et le maximum en sortant du champ.
  const [draft, setDraft] = useState<string | null>(null);
  const shownBudget = draft ?? String(answers.weeklyBudget);
  const commitDraft = () => {
    if (draft === null) return;
    const n = parseInt(draft, 10);
    setBudget(Number.isFinite(n) ? clampBudget(n) : answers.weeklyBudget);
  };
  const togglePreference = (p: Preference) =>
    onChange({
      ...answers,
      preferences: answers.preferences.includes(p) ? answers.preferences.filter((x) => x !== p) : [...answers.preferences, p],
    });

  return (
    <ScrollView contentContainerStyle={[styles.page, { gap: spacing[5], paddingTop: spacing[4], paddingHorizontal: spacing[6], paddingBottom: spacing[8] }]}>
      <View style={[styles.header, { height: size.tapMin }]}>
        <IconButton icon="arrow-back" label="Retour" onPress={() => onGoTo(0)} />
        <Button label="Passer" variant="text" hint="Garde les réglages proposés et ouvre l’app" onPress={onSkip} />
      </View>

      <View style={{ gap: spacing[2] }}>
        <Text style={[type.labelMedium, styles.eyebrow, { color: colors.onSurfaceVariant }]}>Étape 2 sur 3</Text>
        <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineLarge, { color: colors.onSurface }]}>
          Combien veux-tu dépenser par semaine ?
        </Text>
        <Text style={[type.bodyLarge, { color: colors.onSurfaceVariant }]}>On te prévient quand tu t’en approches.</Text>
      </View>

      <View style={{ gap: spacing[4], paddingVertical: spacing[5], paddingHorizontal: spacing[4], borderRadius: shape.lgPlus, backgroundColor: colors.surfaceContainerLow }}>
        <View style={styles.between}>
          <IconButton
            icon="remove"
            label="Diminuer de 5 euros"
            variant="tonal"
            disabled={answers.weeklyBudget <= BUDGET.min}
            onPress={() => setBudget(stepBudget(answers.weeklyBudget, -1))}
          />
          <View style={styles.center} accessible accessibilityLabel={`Budget : ${answers.weeklyBudget} euros par semaine`}>
            <Animated.View style={[styles.figureRow, bump]}>
              <TextInput
                value={shownBudget}
                onChangeText={(t) => setDraft(t.replace(/[^0-9]/g, '').slice(0, 4))}
                onFocus={() => setDraft(String(answers.weeklyBudget))}
                onBlur={commitDraft}
                onSubmitEditing={commitDraft}
                keyboardType="number-pad"
                inputMode="numeric"
                returnKeyType="done"
                selectTextOnFocus
                maxFontSizeMultiplier={1.4}
                accessibilityLabel="Budget par semaine, en euros"
                accessibilityHint="Tape le montant de ton choix"
                // Largeur selon le nombre de chiffres : sans elle, le champ du navigateur prend sa largeur par défaut
                // (20 caractères) et pousse le bouton « + » hors de l'écran.
                style={[
                  type.displaySmall,
                  FIGURE,
                  styles.num,
                  styles.input,
                  { width: Math.max(2, shownBudget.length) * DIGIT_WIDTH + 8, height: FIGURE.lineHeight, fontFamily: fonts.display, color: colors.onSurface, borderBottomColor: colors.outlineVariant },
                ]}
              />
              <Text maxFontSizeMultiplier={1.4} style={[type.displaySmall, FIGURE, { fontFamily: fonts.display, color: colors.onSurface }]}> €</Text>
            </Animated.View>
            <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>par semaine</Text>
          </View>
          <IconButton
            icon="add"
            label="Augmenter de 5 euros"
            variant="filled"
            disabled={answers.weeklyBudget >= BUDGET.max}
            onPress={() => setBudget(stepBudget(answers.weeklyBudget, 1))}
          />
        </View>
        <View style={[styles.chips, { gap: spacing[2] }]}>
          {BUDGET.presets.map((b) => (
            <Chip key={b} label={`${b} €`} accessibilityLabel={`${b} euros`} selected={answers.weeklyBudget === b} onPress={() => setBudget(b)} />
          ))}
        </View>
      </View>

      <View style={{ gap: spacing[2] }}>
        <Text style={[type.labelLarge, { color: colors.onSurface }]}>Repas à planifier</Text>
        <View style={[styles.wrap, { gap: spacing[2] }]}>
          {SLOTS.map((slot) => (
            <Chip
              key={slot}
              label={SLOT_LABELS[slot]}
              accessibilityLabel={SLOT_LABELS[slot]}
              selected={answers.slots.includes(slot)}
              onPress={() => onChange({ ...answers, slots: toggleSlot(answers.slots, slot) })}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: spacing[2] }}>
        <Text style={[type.labelLarge, { color: colors.onSurface }]}>
          Des préférences ? <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>(facultatif)</Text>
        </Text>
        <View style={[styles.wrap, { gap: spacing[2] }]}>
          {PREFERENCES.map((p) => (
            <Chip key={p} label={p} accessibilityLabel={p} selected={answers.preferences.includes(p)} onPress={() => togglePreference(p)} />
          ))}
        </View>
        <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>Il manque la tienne ? Tu pourras écrire tes propres préférences dans Réglages.</Text>
      </View>

      <View style={styles.spacer} />
      <View style={styles.between}>
        <PageDots count={3} index={index} onSelect={onGoTo} />
        <Button
          label="Continuer"
          size="m"
          icon="arrow-forward"
          onPress={() => onGoTo(2)}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { textTransform: 'uppercase' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  center: { alignItems: 'center' },
  num: { fontVariant: ['tabular-nums'] },
  figureRow: { flexDirection: 'row', alignItems: 'baseline' },
  input: { textAlign: 'center', borderBottomWidth: 2, paddingVertical: 0, paddingHorizontal: 0 },
  chips: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  spacer: { flexGrow: 1 },
});
