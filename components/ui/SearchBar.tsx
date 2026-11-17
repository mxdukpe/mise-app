import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { IconName } from './motion';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  label: string; // lu par VoiceOver (le placeholder disparaît à la saisie)
  trailing?: IconName; // icône décorative, comme dans le design system
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
};

// Recherche en pilule (mi-search), surfaceContainerHigh.
export function SearchBar({ value, onChangeText, placeholder, label, trailing, onSubmitEditing, autoFocus }: Props) {
  const { colors, type, shape, spacing, size } = useTheme();
  return (
    <View
      style={[
        styles.bar,
        { minHeight: size.buttonM, gap: spacing[3], paddingHorizontal: spacing[4], borderRadius: shape.full, backgroundColor: colors.surfaceContainerHigh },
      ]}
    >
      <MaterialIcons name="search" size={24} color={colors.onSurfaceVariant} />
      <TextInput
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
      {trailing ? (
        <MaterialIcons name={trailing} size={24} color={colors.onSurfaceVariant} accessibilityElementsHidden importantForAccessibility="no" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, paddingVertical: 0 },
});
