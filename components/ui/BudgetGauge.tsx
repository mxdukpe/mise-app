import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { budgetMessage, budgetTier } from '../../features/budget/budget';
import { euro, euroSpoken } from '../../features/format';
import { useCountUp } from './motion';
import { BODY_SCALE, TITLE_SCALE } from './TopAppBar';
import { WavyProgress } from './WavyProgress';

type Props = {
  spent: number;
  budget: number;
  from?: number; // valeur de départ du chiffre animé (0 à l'ouverture, ancien coût après un ajout)
};

// Jauge budget (mi-gauge) : montant animé, « sur 40,00 € », vague au palier, message avec une icône hors du palier primary.
export function BudgetGauge({ spent, budget, from = 0 }: Props) {
  const { colors, type, spacing } = useTheme();
  const shown = useCountUp(spent, from);
  const ratio = budget > 0 ? spent / budget : 0;
  const tier = budgetTier(spent, budget);
  const color = { primary: colors.primary, warning: colors.warning, error: colors.error }[tier];
  const msg = budgetMessage(spent, budget);

  return (
    <View style={{ gap: spacing[2] }}>
      <View
        accessible
        accessibilityLabel={`${euroSpoken(spent)} sur ${euroSpoken(budget)}`}
        style={[styles.top, { gap: spacing[2] }]}
      >
        <Text maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineMedium, styles.num, { color: colors.onSurface, letterSpacing: -0.28 }]}>{euro(shown)}</Text>
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, styles.num, { color: colors.onSurfaceVariant }]}>sur {euro(budget)}</Text>
      </View>
      <WavyProgress value={ratio} tone={tier} label="Budget de la semaine" />
      <View style={[styles.msg, { gap: spacing[1] }]}>
        {tier !== 'primary' ? <MaterialIcons name={tier === 'error' ? 'error' : 'warning'} size={18} color={color} /> : null}
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.titleSmall, styles.msgText, { color }]}>{msg}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  num: { fontVariant: ['tabular-nums'] },
  msg: { flexDirection: 'row', alignItems: 'center' },
  msgText: { flexShrink: 1, letterSpacing: 0 },
});
