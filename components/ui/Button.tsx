import React from 'react';
import { StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { AnimatedPressable, IconName, usePressShape } from './motion';
import { CONTROL_SCALE } from './TopAppBar';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: 'filled' | 'tonal' | 'tertiary' | 'outlined' | 'text' | 'error'; // error : action destructive (supprimer le compte)
  size?: 's' | 'm';
  icon?: IconName;
  hint?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  block?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string; // pour le test de bout en bout (Maestro), quand le texte ne suffit pas
};

// Bouton en pilule (mi-btn) : à la pression il rétrécit à 96 % et passe en shape.md.
export function Button({
  label,
  onPress,
  variant = 'filled',
  size: btnSize = 's',
  icon,
  hint,
  accessibilityLabel,
  disabled,
  block,
  style,
  testID,
}: ButtonProps) {
  const { colors, type, shape, size, spacing } = useTheme();
  const press = usePressShape(shape.full, shape.md);
  const m = btnSize === 'm';
  const bg = {
    filled: colors.primary,
    tonal: colors.secondaryContainer,
    tertiary: colors.tertiary,
    outlined: 'transparent',
    text: 'transparent',
    error: colors.error,
  }[variant];
  const fg = {
    filled: colors.onPrimary,
    tonal: colors.onSecondaryContainer,
    tertiary: colors.onTertiary,
    outlined: colors.onSurfaceVariant,
    text: colors.primary,
    error: colors.onError,
  }[variant];
  const height = m ? size.buttonM : size.buttonS;
  // Un bouton de 40 garde une zone tactile de 48.
  const slop = Math.max(0, (size.tapMin - height) / 2);
  return (
    <AnimatedPressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={slop}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[
        styles.btn,
        {
          minHeight: height,
          gap: spacing[2],
          paddingHorizontal: variant === 'text' ? spacing[3] : m ? spacing[6] : spacing[4],
          backgroundColor: bg,
          borderColor: variant === 'outlined' ? colors.outline : 'transparent',
          opacity: disabled ? 0.38 : 1,
        },
        block ? styles.block : styles.inline,
        press.style,
        style,
      ]}
    >
      {icon ? <MaterialIcons name={icon} size={m ? 24 : 20} color={fg} /> : null}
      <Text maxFontSizeMultiplier={CONTROL_SCALE} style={[m ? type.titleMedium : type.labelLarge, styles.label, { color: fg }]}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  block: { alignSelf: 'stretch' },
  inline: { alignSelf: 'flex-start' },
  label: { flexShrink: 1, textAlign: 'center' },
});
