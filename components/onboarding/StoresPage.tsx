import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { STORES, StoreId } from '../../data/model';
import { OnboardingAnswers } from '../../features/settings/settings';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { PageDots } from '../ui/PageDots';
import { useSnackbar } from '../ui/Snackbar';
import { SwitchRow } from '../ui/SwitchRow';
import { AnimatedPressable, springFor, useReduceMotion } from '../ui/motion';
import { TITLE_SCALE } from '../ui/TopAppBar';

// Enseignes proposées. Lidl et Carrefour n'ont pas encore leurs propres prix : ils sont estimés d'après Aldi et Auchan,
// et chacun les corrige en rayon.
const TILES: { id: string; name: string; support: string }[] = [
  { id: 'aldi', name: 'Aldi', support: 'Prix de base' },
  { id: 'auchan', name: 'Auchan', support: 'Prix de base' },
  { id: 'lidl', name: 'Lidl', support: 'Prix estimés' },
  { id: 'carrefour', name: 'Carrefour', support: 'Prix estimés' },
];

type Props = {
  index: number;
  answers: OnboardingAnswers;
  onChange: (answers: OnboardingAnswers) => void;
  onGoTo: (index: number) => void;
  onFinish: () => void;
};

// Page 3 de l'onboarding (03) : magasins habituels en tuiles, et option « magasins proches ».
export function StoresPage({ index, answers, onChange, onGoTo, onFinish }: Props) {
  const { colors, type, spacing, size, shape } = useTheme();
  const { show } = useSnackbar();

  const toggle = (id: string, name: string) => {
    if (!(id in STORES)) {
      show(`${name} arrive bientôt : ses prix ne sont pas encore dans Mise`);
      return;
    }
    const store = id as StoreId;
    onChange({ ...answers, stores: answers.stores.includes(store) ? answers.stores.filter((s) => s !== store) : [...answers.stores, store] });
  };

  return (
    <ScrollView contentContainerStyle={[styles.page, { gap: spacing[6], paddingTop: spacing[4], paddingHorizontal: spacing[6], paddingBottom: spacing[8] }]}>
      <View style={[styles.header, { height: size.tapMin }]}>
        <IconButton icon="arrow-back" label="Retour" onPress={() => onGoTo(1)} />
      </View>

      <View style={{ gap: spacing[2] }}>
        <Text style={[type.labelMedium, styles.eyebrow, { color: colors.onSurfaceVariant }]}>Étape 3 sur 3</Text>
        <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineLarge, { color: colors.onSurface }]}>
          Où fais-tu tes courses ?
        </Text>
        <Text style={[type.bodyLarge, { color: colors.onSurfaceVariant }]}>
          Les prix de ta liste viennent de ces magasins. Tu pourras les corriger en rayon.
        </Text>
      </View>

      <View accessibilityLabel="Magasins" style={[styles.grid, { gap: spacing[2] }]}>
        {TILES.map((t) => (
          <StoreTile key={t.id} name={t.name} support={t.support} selected={answers.stores.includes(t.id as StoreId)} onPress={() => toggle(t.id, t.name)} />
        ))}
      </View>

      <View style={{ paddingVertical: spacing[2], paddingHorizontal: spacing[4], borderRadius: shape.lgPlus, backgroundColor: colors.surfaceContainerLow }}>
        <SwitchRow
          label="Trouver les magasins proches"
          support="Utilise ta position, seulement quand l’app est ouverte."
          value={answers.nearbyStores}
          onChange={(nearbyStores) => onChange({ ...answers, nearbyStores })}
        />
      </View>

      <View style={styles.spacer} />
      <View style={styles.between}>
        <PageDots count={3} index={index} onSelect={onGoTo} />
        <Button label="C’est parti" size="m" icon="check" disabled={!answers.stores.length} onPress={onFinish} />
      </View>
    </ScrollView>
  );
}

// Tuile d'enseigne (store-tile du prototype) : choisie, elle passe en primaryContainer et s'arrondit en shape.xl.
function StoreTile({ name, support, selected, onPress }: { name: string; support: string; selected: boolean; onPress: () => void }) {
  const { colors, type, shape, spacing, fonts } = useTheme();
  const reduced = useReduceMotion();
  const on = useSharedValue(selected ? 1 : 0);
  const pressed = useSharedValue(0);
  useEffect(() => {
    on.value = withSpring(selected ? 1 : 0, springFor(reduced, 'spatialFast'));
  }, [selected, reduced, on]);
  const style = useAnimatedStyle(() => ({
    borderRadius: shape.lg + (shape.xl - shape.lg) * on.value,
    transform: reduced ? [] : [{ scale: 1 - 0.03 * pressed.value }],
  }));
  const fg = selected ? colors.onPrimaryContainer : colors.onSurface;
  return (
    <AnimatedPressable
      accessibilityRole="togglebutton"
      accessibilityLabel={`${name}, ${support}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      onPressIn={() => (pressed.value = withSpring(1, springFor(reduced, 'spatialFast')))}
      onPressOut={() => (pressed.value = withSpring(0, springFor(reduced, 'spatialFast')))}
      style={[
        styles.tile,
        { minHeight: 120, padding: spacing[4], gap: spacing[1], backgroundColor: selected ? colors.primaryContainer : colors.surfaceContainerHigh },
        style,
      ]}
    >
      <View
        style={[
          styles.badge,
          { marginBottom: spacing[1], borderRadius: shape.md, backgroundColor: selected ? colors.primary : colors.surfaceContainerHighest },
        ]}
      >
        <Text style={[type.titleMedium, { fontFamily: fonts.bodyBold, color: selected ? colors.onPrimary : colors.onSurfaceVariant }]}>{name.charAt(0)}</Text>
      </View>
      <Text style={[type.titleMedium, { color: fg }]}>{name}</Text>
      <Text style={[type.bodySmall, styles.support, { color: fg }]}>{support}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center' },
  eyebrow: { textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { flexBasis: '48%', flexGrow: 1, alignItems: 'flex-start' },
  badge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  support: { opacity: 0.8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spacer: { flexGrow: 1 },
});
