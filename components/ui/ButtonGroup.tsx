import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { AnimatedPressable, springFor, useReduceMotion } from './motion';
import { CONTROL_SCALE } from './TopAppBar';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

// Groupe de choix (pleine largeur) dans une pilule bordée d'encre : le choix passe en pilule pêche avec une coche.
export function ButtonGroup<T extends string>({ label, options, value, onChange }: Props<T>) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.group, { borderColor: colors.outline, backgroundColor: colors.surfaceContainerLowest }]}>
      {options.map((o, i) => (
        <Segment
          key={o.value}
          label={o.label}
          selected={o.value === value}
          first={i === 0}
          last={i === options.length - 1}
          onPress={() => onChange(o.value)}
        />
      ))}
    </View>
  );
}

type SegmentProps = { label: string; selected: boolean; first: boolean; last: boolean; onPress: () => void };

function Segment({ label, selected, first, last, onPress }: SegmentProps) {
  const { colors, type, shape, size, spacing, fonts } = useTheme();
  const reduced = useReduceMotion();
  const height = size.buttonS;
  const pill = height / 2; // rayon d'une pilule à cette hauteur
  const progress = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    progress.value = withSpring(selected ? 1 : 0, springFor(reduced, 'spatialFast'));
  }, [selected, reduced, progress]);

  const radius = useAnimatedStyle(() => {
    const left = first ? pill : shape.sm + (pill - shape.sm) * progress.value;
    const right = last ? pill : shape.sm + (pill - shape.sm) * progress.value;
    return {
      borderTopLeftRadius: left,
      borderBottomLeftRadius: left,
      borderTopRightRadius: right,
      borderBottomRightRadius: right,
    };
  });

  return (
    <AnimatedPressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      hitSlop={{ top: (size.tapMin - height) / 2, bottom: (size.tapMin - height) / 2 }}
      onPress={onPress}
      style={[
        styles.segment,
        {
          minHeight: height,
          gap: 6,
          paddingHorizontal: spacing[4],
          backgroundColor: selected ? colors.peche : 'transparent',
        },
        radius,
      ]}
    >
      {selected ? <MaterialIcons name="check" size={18} color={INK} /> : null}
      <Text
        maxFontSizeMultiplier={CONTROL_SCALE}
        style={[type.labelLarge, styles.label, { color: selected ? INK : colors.onSurface, fontFamily: selected ? fonts.bodyBold : fonts.bodyMedium }]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const INK = '#1A1714'; // encre sur la pêche, en clair comme en sombre

const styles = StyleSheet.create({
  group: { flexDirection: 'row', gap: 2, borderWidth: 1.5, borderRadius: 999, padding: 3 },
  segment: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  // Le libellé passe à la ligne en très grande taille de texte plutôt que d'être coupé.
  label: { flexShrink: 1, textAlign: 'center' },
});
