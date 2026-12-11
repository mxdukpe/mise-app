import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { budgetMessage, budgetTier } from '../../features/budget/budget';
import { euro, euroSpoken } from '../../features/format';
import { useCountUp } from './motion';
import { Receipt } from './Receipt';
import { BODY_SCALE, TITLE_SCALE } from './TopAppBar';
import { WavyProgress } from './WavyProgress';

type Props = {
  spent: number;
  budget: number;
  meals?: number; // repas prévus, pour la ligne du ticket
  label?: string; // « BUDGET SEMAINE », « BUDGET DÉCEMBRE »
  from?: number; // valeur de départ du chiffre animé (0 à l'ouverture, ancien coût après un ajout)
};

// Mot écrit à la main sur le ticket, selon le palier.
const NOTE = { primary: 'pas mal du tout !', warning: 'ça commence à monter…', error: 'oups, on a dépassé' } as const;

// Budget de la semaine en ticket de caisse : budget, coût des repas prévus (chiffre animé), trait pointillé, puis ce
// qu'il reste en gros (ou le message du palier). Vague de progression et petite note manuscrite.
export function BudgetGauge({ spent, budget, meals, label = 'BUDGET SEMAINE', from = 0 }: Props) {
  const { colors, type, spacing } = useTheme();
  const shown = useCountUp(spent, from);
  const ratio = budget > 0 ? spent / budget : 0;
  const tier = budgetTier(spent, budget);
  const color = { primary: colors.onSurface, warning: colors.warning, error: colors.error }[tier];
  const msg = budgetMessage(spent, budget);
  const mono = [type.mono, styles.num, { color: colors.onSurface }];

  return (
    <View>
      <Receipt>
        <View accessible accessibilityLabel={`${euroSpoken(spent)} sur ${euroSpoken(budget)}`} style={{ gap: spacing[1] }}>
          <View style={styles.line}>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={mono}>{label}</Text>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={mono}>{euro(budget)}</Text>
          </View>
          <View style={styles.line}>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.mono, { color: colors.onSurfaceVariant }]}>
              {meals !== undefined ? `${meals} repas prévus` : 'Repas prévus'}
            </Text>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.mono, styles.num, { color: colors.onSurfaceVariant }]}>−{euro(shown)}</Text>
          </View>
        </View>
        <View style={[styles.dash, { borderColor: colors.outline, marginVertical: spacing[1] }]} />
        <View style={[styles.line, styles.baseline]}>
          <View style={[styles.msg, { gap: spacing[1] }]}>
            {tier !== 'primary' ? <MaterialIcons name={tier === 'error' ? 'error' : 'warning'} size={18} color={color} /> : null}
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.msgText, { color }]}>
              {tier === 'primary' ? 'IL TE RESTE' : msg}
            </Text>
          </View>
          {tier === 'primary' ? (
            <Text accessibilityLabel={msg} maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineMedium, styles.num, { color: colors.onSurface }]}>
              {euro(budget - spent)}
            </Text>
          ) : null}
        </View>
        <WavyProgress value={ratio} tone={tier} label={label === 'BUDGET SEMAINE' ? 'Budget de la semaine' : `Budget de ${label.replace('BUDGET ', '').toLowerCase()}`} />
      </Receipt>
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        maxFontSizeMultiplier={1.3}
        style={[type.hand, styles.note, { color: colors.tertiary }]}
      >
        {NOTE[tier]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', columnGap: 8 },
  baseline: { alignItems: 'baseline' },
  dash: { borderTopWidth: 1.5, borderStyle: 'dashed', height: 0 },
  num: { fontVariant: ['tabular-nums'] },
  msg: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  msgText: { flexShrink: 1 },
  note: { position: 'absolute', right: 12, top: -14, transform: [{ rotate: '-5deg' }] },
});
