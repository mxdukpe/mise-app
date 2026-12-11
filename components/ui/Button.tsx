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

// Bouton en pilule, style carnet : trait à l'encre ; le bouton plein (encre) porte une ombre « sticker » orange.
// À la pression il rétrécit à 96 % et passe en shape.md.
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
  const { colors, type, shape, size, spacing, fonts } = useTheme();
  const press = usePressShape(shape.full, shape.md);
  const m = btnSize === 'm';
  const bg = {
    filled: colors.primary,
    tonal: colors.secondaryContainer,
    tertiary: colors.tertiaryContainer,
    outlined: colors.surfaceContainerLowest,
    text: 'transparent',
    error: colors.error,
  }[variant];
  const fg = {
    filled: colors.onPrimary,
    tonal: colors.onSecondaryContainer,
    tertiary: colors.onTertiaryContainer,
    outlined: colors.onSurface,
    text: colors.onSurface,
    error: colors.onError,
  }[variant];
  const bordered = variant === 'outlined' || variant === 'tonal' || variant === 'tertiary';
  // Ombre « sticker » : orange sous le bouton principal, encre sous les autres boutons pleins.
  const shadow =
    disabled || variant === 'text' || variant === 'error'
      ? null
      : { shadowColor: variant === 'filled' ? colors.orange : colors.outline, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: m ? 3 : 2, height: m ? 3 : 2 } };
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
          borderColor: bordered ? colors.outline : 'transparent',
          opacity: disabled ? 0.38 : 1,
        },
        shadow,
        block ? styles.block : styles.inline,
        press.style,
        style,
      ]}
    >
      {icon ? <MaterialIcons name={icon} size={m ? 24 : 20} color={fg} /> : null}
      <Text
        maxFontSizeMultiplier={CONTROL_SCALE}
        style={[m ? type.titleMedium : type.labelLarge, styles.label, { color: fg, fontFamily: fonts.bodyBold }, variant === 'text' && styles.underline]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  underline: { textDecorationLine: 'underline' },
  block: { alignSelf: 'stretch' },
  inline: { alignSelf: 'flex-start' },
  label: { flexShrink: 1, textAlign: 'center' },
});
