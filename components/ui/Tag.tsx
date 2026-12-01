import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { IconName } from './motion';
import { CONTROL_SCALE } from './TopAppBar';

export type TagTone = 'neutral' | 'primary' | 'tertiary' | 'warning';

// Ton par défaut des étiquettes de recette, comme dans le prototype.
const TAG_TONES: Record<string, TagTone> = { rapide: 'tertiary', 'pas cher': 'warning', batch: 'primary' };

type Props = {
  label: string;
  tone?: TagTone;
  large?: boolean; // mi-tag--lg : pilule de 40 (« Magasin de ta liste », « Dans tes recettes »)
  icon?: IconName;
};

// Étiquette non interactive (mi-tag).
export function Tag({ label, tone, large, icon }: Props) {
  const { colors, type, shape, spacing } = useTheme();
  const t = tone ?? TAG_TONES[label] ?? 'neutral';
  const [bg, fg] = {
    tertiary: [colors.tertiaryContainer, colors.onTertiaryContainer],
    warning: [colors.warningContainer, colors.onWarningContainer],
    primary: [colors.primaryContainer, colors.onPrimaryContainer],
    neutral: [colors.surfaceContainerHighest, colors.onSurfaceVariant],
  }[t];
  return (
    <View
      style={[
        styles.tag,
        {
          minHeight: large ? 40 : 24,
          gap: spacing[1],
          paddingHorizontal: large ? spacing[3] : spacing[2],
          borderRadius: large ? shape.full : shape.sm,
          backgroundColor: bg,
        },
      ]}
    >
      {icon ? <MaterialIcons name={icon} size={16} color={fg} /> : null}
      <Text maxFontSizeMultiplier={CONTROL_SCALE} style={[large ? type.labelLarge : type.labelMedium, styles.text, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  text: { letterSpacing: 0 },
});
