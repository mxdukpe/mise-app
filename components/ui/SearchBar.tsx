import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { CONTROL_SCALE } from './TopAppBar';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  label: string; // lu par VoiceOver (le placeholder disparaît à la saisie)
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
};

// Recherche en pilule, feuille blanche bordée d'encre, texte en mono.
export function SearchBar({ value, onChangeText, placeholder, label, onSubmitEditing, autoFocus }: Props) {
  const { colors, type, shape, spacing, size } = useTheme();
  return (
    <View
      style={[
        styles.bar,
        {
          minHeight: size.tapMin + 2,
          gap: spacing[2],
          paddingHorizontal: spacing[4],
          borderRadius: shape.full,
          backgroundColor: colors.surfaceContainerLowest,
          borderWidth: 1.5,
          borderColor: colors.outline,
        },
      ]}
    >
      <MaterialIcons name="search" size={22} color={colors.onSurface} />
      <TextInput maxFontSizeMultiplier={CONTROL_SCALE}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.onSurfaceVariant}
        accessibilityLabel={label}
        returnKeyType="search"
        clearButtonMode="while-editing"
        autoCorrect={false}
        autoFocus={autoFocus}
        onSubmitEditing={onSubmitEditing}
        selectionColor={colors.primary}
        style={[type.mono, styles.input, { color: colors.onSurface, fontSize: 15 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, paddingVertical: 0 },
});
