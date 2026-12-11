import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { AnimatedPressable, springFor, useReduceMotion } from '../ui/motion';

// Tuile d'enseigne (store-tile du prototype) : choisie, elle passe en primaryContainer et s'arrondit en shape.xl.
export function StoreTile({ name, support, selected, onPress }: { name: string; support: string; selected: boolean; onPress: () => void }) {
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
  tile: { flexBasis: '48%', flexGrow: 1, alignItems: 'flex-start' },
  badge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  support: { opacity: 0.8 },
});
