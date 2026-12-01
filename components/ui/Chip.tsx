import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { AnimatedPressable, IconName, usePressShape } from './motion';
import { CONTROL_SCALE } from './TopAppBar';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName; // icône de tête quand la chip n'est pas sélectionnée
  accessibilityLabel?: string;
};

const HEIGHT = 32;

// Chip de filtre (mi-chip) : shape.sm, contour outline ; sélectionnée en secondaryContainer avec une coche.
export function Chip({ label, selected, onPress, icon, accessibilityLabel }: Props) {
  const { colors, type, shape, size, spacing } = useTheme();
  const press = usePressShape(shape.sm, shape.md, 1);
  const lead = selected ? 'check' : icon;
  const fg = selected ? colors.onSecondaryContainer : colors.onSurfaceVariant;
  return (
    <AnimatedPressable
      accessibilityRole="togglebutton"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked: selected }}
      hitSlop={{ top: (size.tapMin - HEIGHT) / 2, bottom: (size.tapMin - HEIGHT) / 2 }}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[
        styles.chip,
        {
          minHeight: HEIGHT,
          gap: spacing[2],
          paddingLeft: lead ? spacing[2] : spacing[4],
          paddingRight: spacing[4],
          backgroundColor: selected ? colors.secondaryContainer : 'transparent',
          borderColor: selected ? 'transparent' : colors.outline,
        },
        press.style,
      ]}
    >
      {lead ? <MaterialIcons name={lead} size={18} color={fg} /> : null}
      <Text maxFontSizeMultiplier={CONTROL_SCALE} numberOfLines={1} style={[type.labelLarge, { color: fg }]}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', borderWidth: 1, alignItems: 'center', flexShrink: 0 },
});
