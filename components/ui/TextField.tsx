import React, { useEffect, useState } from 'react';
import { KeyboardTypeOptions, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { springs } from '../../theme';
import { useReduceMotion } from './motion';
import { IconButton } from './IconButton';

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  suffix?: string; // « € », « min », unité
  support?: string; // texte d'aide sous le champ
  error?: string | null; // remplace l'aide, en error, avec une icône
  large?: boolean; // grand chiffre (prix en rayon)
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
  // Connexion : mot de passe masqué, remplissage par le trousseau iOS, pas de majuscule automatique.
  secureTextEntry?: boolean; // mot de passe : masqué, avec un bouton Afficher / Masquer
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  returnKeyType?: TextInputProps['returnKeyType'];
  ref?: React.Ref<React.ComponentRef<typeof TextInput>>;
  testID?: string; // pour le test de bout en bout (Maestro)
};

// Champ rempli (mi-field) : libellé au-dessus, fond surfaceContainerHigh, trait du bas outline → primary au focus,
// error en cas d'erreur avec un tremblement en ressort (aucun tremblement en mouvement réduit).
export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  suffix,
  support,
  error,
  large,
  multiline,
  keyboardType,
  autoFocus,
  onSubmitEditing,
  secureTextEntry,
  autoComplete,
  textContentType,
  autoCapitalize,
  returnKeyType,
  ref,
  testID,
}: Props) {
  const { colors, type, shape, spacing, fonts } = useTheme();
  const reduced = useReduceMotion();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const shake = useSharedValue(0);

  useEffect(() => {
    if (!error || reduced) return;
    shake.value = withSequence(withSpring(-4, springs.spatialFast), withSpring(4, springs.spatialFast), withSpring(0, springs.spatialFast));
  }, [error, reduced, shake]);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const line = error ? colors.error : focused ? colors.primary : colors.outline;
  return (
    <View style={{ gap: spacing[1] }}>
      <Text style={[type.labelMedium, styles.upper, { color: colors.onSurfaceVariant }]}>{label}</Text>
      <Animated.View
        style={[
          styles.box,
          {
            minHeight: 52,
            gap: spacing[2],
            paddingHorizontal: spacing[4],
            paddingVertical: multiline ? spacing[3] : 0,
            borderRadius: shape.lg,
            backgroundColor: colors.surfaceContainerLowest,
            borderColor: line,
            borderWidth: focused || error ? 2 : 1.5,
          },
          shakeStyle,
        ]}
      >
        <TextInput
          ref={ref}
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.onSurfaceVariant}
          accessibilityLabel={label}
          accessibilityHint={error ?? support}
          keyboardType={keyboardType}
          multiline={multiline}
          autoFocus={autoFocus}
          onSubmitEditing={onSubmitEditing}
          secureTextEntry={secureTextEntry && !revealed}
          autoComplete={autoComplete}
          textContentType={textContentType}
          autoCapitalize={autoCapitalize}
          autoCorrect={secureTextEntry || keyboardType === 'email-address' ? false : undefined}
          returnKeyType={returnKeyType}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          selectionColor={colors.primary}
          maxFontSizeMultiplier={large ? 1.5 : undefined}
          style={[large ? type.headlineLarge : type.bodyLarge, styles.input, multiline && styles.multiline, { color: colors.onSurface }]}
        />
        {secureTextEntry ? (
          <IconButton
            icon={revealed ? 'visibility-off' : 'visibility'}
            label={revealed ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            onPress={() => setRevealed((v) => !v)}
          />
        ) : null}
        {suffix ? <Text style={[type.mono, { color: colors.onSurfaceVariant }]}>{suffix}</Text> : null}
      </Animated.View>
      {error ? (
        <View style={[styles.support, { gap: spacing[1] }]} accessibilityLiveRegion="polite">
          <MaterialIcons name="error" size={16} color={colors.error} />
          <Text style={[type.bodySmall, styles.errorText, { fontFamily: fonts.bodySemi, color: colors.error }]}>{error}</Text>
        </View>
      ) : support ? (
        <Text style={[type.bodySmall, { color: colors.onSurfaceVariant }]}>{support}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center' },
  upper: { textTransform: 'uppercase' },
  input: { flex: 1, minWidth: 0, paddingVertical: 0 },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  support: { flexDirection: 'row', alignItems: 'center' },
  errorText: { flexShrink: 1 },
});
