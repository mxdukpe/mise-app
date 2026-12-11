import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { springs } from '../../theme';
import { euro, euroSpoken } from '../../features/format';
import { springFor, useReduceMotion } from './motion';
import { BODY_SCALE } from './TopAppBar';

type Props = {
  name: string;
  qty: string; // « 2 × 400 g »
  price: number; // prix de la ligne
  checked: boolean;
  edited?: 'kept' | 'list'; // prix gardé pour les prochaines listes, ou valable pour cette liste seulement
  flash?: number; // change à chaque correction : la ligne s'éclaire en primaryContainer puis revient
  onToggle: () => void;
  onEditPrice: () => void;
};

const BOX = 24;

// Article de la liste de courses (mi-item) : case à cocher animée, nom barré une fois dans le panier,
// prix touchable pour le corriger en rayon, en primary quand il a été corrigé.
export function ShoppingItem({ name, qty, price, checked, edited, flash, onToggle, onEditPrice }: Props) {
  const { colors, type, shape, size, spacing, fonts } = useTheme();
  const reduced = useReduceMotion();
  const c = useSharedValue(checked ? 1 : 0);
  const glow = useSharedValue(0);

  useEffect(() => {
    c.value = withSpring(checked ? 1 : 0, springFor(reduced, 'spatialFast'));
  }, [checked, reduced, c]);
  useEffect(() => {
    if (flash) glow.value = withSequence(withTiming(1, { duration: 0 }), withDelay(400, withSpring(0, { ...springs.spatialSlow, overshootClamping: true })));
  }, [flash, glow]);

  const row = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(glow.value, [0, 1], [colors.surfaceContainerLowest, colors.primaryContainer]),
  }));
  const box = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(c.value, [0, 1], ['transparent', colors.primary]),
    borderColor: interpolateColor(c.value, [0, 1], [colors.outline, colors.primary]),
    transform: reduced ? [] : [{ scale: 1 + 0.08 * c.value }],
  }));

  const support = edited === 'list' ? ' · prix pour cette liste' : edited === 'kept' ? ' · prix mis à jour' : '';
  const priceColor = edited ? colors.primary : colors.onSurface;
  return (
    <Animated.View style={[styles.row, { minHeight: 64, gap: spacing[2], paddingLeft: spacing[4], paddingRight: spacing[2] }, row]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`${name}, ${qty}${support}`}
        accessibilityState={{ checked }}
        onPress={onToggle}
        style={[styles.main, { minHeight: 64, gap: spacing[4] }]}
      >
        <Animated.View style={[styles.box, { borderRadius: shape.sm }, box]}>
          {checked ? <MaterialIcons name="check" size={18} color={colors.onPrimary} /> : null}
        </Animated.View>
        <View style={styles.text}>
          <Text maxFontSizeMultiplier={BODY_SCALE}
            style={[
              type.bodyLarge,
              { color: checked ? colors.onSurfaceVariant : colors.onSurface, textDecorationLine: checked ? 'line-through' : 'none' },
            ]}
          >
            {name}
          </Text>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.monoSmall, styles.num, { color: edited ? colors.tertiary : colors.onSurfaceVariant }]}>
            {qty}
            {support}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Modifier le prix de ${name}, actuellement ${euroSpoken(price)}`}
        onPress={onEditPrice}
        style={({ pressed }) => [
          styles.price,
          {
            minHeight: size.tapMin,
            gap: spacing[1],
            paddingHorizontal: spacing[3],
            borderRadius: shape.full,
            backgroundColor: pressed ? colors.surfaceContainerHigh : 'transparent',
          },
        ]}
      >
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.mono, styles.num, { color: priceColor, fontFamily: fonts.monoBold }]}>{euro(price)}</Text>
        <MaterialIcons name="edit" size={16} color={colors.onSurfaceVariant} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' },
  box: { width: BOX, height: BOX, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  num: { fontVariant: ['tabular-nums'] },
  price: { flexDirection: 'row', alignItems: 'center' },
});
