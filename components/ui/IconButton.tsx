import React from 'react';
import { StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { AnimatedPressable, IconName, usePressShape } from './motion';

type Props = {
  icon: IconName;
  label: string;
  onPress?: () => void;
  variant?: 'standard' | 'tonal' | 'filled';
  selected?: boolean; // bouton bascule : sélectionné en secondaryContainer
  hint?: string;
  disabled?: boolean;
};

// Bouton icône de 48 (mi-iconbtn) : la pilule passe en shape.md à la pression.
export function IconButton({ icon, label, onPress, variant = 'standard', selected, hint, disabled }: Props) {
  const { colors, shape, size } = useTheme();
  const press = usePressShape(shape.full, shape.md, 1);
  let bg = { standard: 'transparent', tonal: colors.surfaceContainerHigh, filled: colors.primary }[variant];
  let fg = { standard: colors.onSurfaceVariant, tonal: colors.onSurface, filled: colors.onPrimary }[variant];
  if (selected) {
    bg = colors.secondaryContainer;
    fg = colors.onSecondaryContainer;
  }
  return (
    <AnimatedPressable
      accessibilityRole={selected === undefined ? 'button' : 'togglebutton'}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled, ...(selected === undefined ? {} : { checked: selected }) }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[styles.center, { width: size.tapMin, height: size.tapMin, backgroundColor: bg, opacity: disabled ? 0.38 : 1 }, press.style]}
    >
      <MaterialIcons name={icon} size={24} color={fg} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
