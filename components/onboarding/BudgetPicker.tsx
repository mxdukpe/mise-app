import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { BUDGET, clampBudget, stepBudget } from '../../features/settings/settings';
import { BUDGET_PRESETS, PER_PERIOD, Period } from '../../features/planning/period';
import { Chip } from '../ui/Chip';
import { IconButton } from '../ui/IconButton';
import { useReduceMotion } from '../ui/motion';

// Montant en grand : pas de token à cette taille dans theme.ts.
const FIGURE = { fontSize: 57, lineHeight: 64 };
const DIGIT_WIDTH = 34; // largeur d'un chiffre à cette taille (chiffres tabulaires)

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

// Budget de la période (semaine ou mois) : − et + par 5 €, montant tapé au clavier, ou montants proposés.
export function BudgetPicker({ value, period, onChange }: { value: number; period: Period; onChange: (budget: number) => void }) {
  const { colors, type, fonts, shape, spacing } = useTheme();
  const reduced = useReduceMotion();
  const bump = useBump(value, reduced);

  const setBudget = (budget: number) => {
    onChange(budget);
    setDraft(null);
    AccessibilityInfo.announceForAccessibility(`${budget} euros ${PER_PERIOD[period]}`);
  };
  // Montant tapé au clavier : gardé tel quel pendant la saisie, ramené entre le minimum et le maximum en sortant du champ.
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(value);
  const commitDraft = () => {
    if (draft === null) return;
    const n = parseInt(draft, 10);
    setBudget(Number.isFinite(n) ? clampBudget(n) : value);
  };

  return (
    <View style={{ gap: spacing[4], paddingVertical: spacing[5], paddingHorizontal: spacing[4], borderRadius: shape.lgPlus, backgroundColor: colors.surfaceContainerLow }}>
      <View style={styles.between}>
        <IconButton icon="remove" label="Diminuer de 5 euros" variant="tonal" disabled={value <= BUDGET.min} onPress={() => setBudget(stepBudget(value, -1))} />
        <View style={styles.center} accessible accessibilityLabel={`Budget : ${value} euros ${PER_PERIOD[period]}`}>
          <Animated.View style={[styles.figureRow, bump]}>
            <TextInput
              value={shown}
              onChangeText={(t) => setDraft(t.replace(/[^0-9]/g, '').slice(0, 4))}
              onFocus={() => setDraft(String(value))}
              onBlur={commitDraft}
              onSubmitEditing={commitDraft}
              keyboardType="number-pad"
              inputMode="numeric"
              returnKeyType="done"
              selectTextOnFocus
              maxFontSizeMultiplier={1.4}
              accessibilityLabel={`Budget ${PER_PERIOD[period]}, en euros`}
              accessibilityHint="Tape le montant de ton choix"
              // Largeur selon le nombre de chiffres : sans elle, le champ du navigateur prend sa largeur par défaut
              // (20 caractères) et pousse le bouton « + » hors de l'écran.
              style={[
                type.displaySmall,
                FIGURE,
                styles.num,
                styles.input,
                { width: Math.max(2, shown.length) * DIGIT_WIDTH + 8, height: FIGURE.lineHeight, fontFamily: fonts.display, color: colors.onSurface, borderBottomColor: colors.outlineVariant },
              ]}
            />
            <Text maxFontSizeMultiplier={1.4} style={[type.displaySmall, FIGURE, { fontFamily: fonts.display, color: colors.onSurface }]}> €</Text>
          </Animated.View>
          <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>{PER_PERIOD[period]}</Text>
        </View>
        <IconButton icon="add" label="Augmenter de 5 euros" variant="filled" disabled={value >= BUDGET.max} onPress={() => setBudget(stepBudget(value, 1))} />
      </View>
      <View style={[styles.chips, { gap: spacing[2] }]}>
        {BUDGET_PRESETS[period].map((b) => (
          <Chip key={b} label={`${b} €`} accessibilityLabel={`${b} euros`} selected={value === b} onPress={() => setBudget(b)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  center: { alignItems: 'center' },
  num: { fontVariant: ['tabular-nums'] },
  figureRow: { flexDirection: 'row', alignItems: 'baseline' },
  input: { textAlign: 'center', borderBottomWidth: 2, paddingVertical: 0, paddingHorizontal: 0 },
  chips: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
});
