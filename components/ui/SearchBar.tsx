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

// Recherche en pilule (mi-search), surfaceContainerHigh.
export function SearchBar({ value, onChangeText, placeholder, label, onSubmitEditing, autoFocus }: Props) {
  const { colors, type, shape, spacing, size } = useTheme();
  return (
    <View
      style={[
        styles.bar,
        { minHeight: size.buttonM, gap: spacing[3], paddingHorizontal: spacing[4], borderRadius: shape.full, backgroundColor: colors.surfaceContainerHigh },
      ]}
    >
      <MaterialIcons name="search" size={24} color={colors.onSurfaceVariant} />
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
        style={[type.bodyLarge, styles.input, { color: colors.onSurface }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, paddingVertical: 0 },
});
