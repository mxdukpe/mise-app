import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { IconName } from './motion';
import { CONTROL_SCALE } from './TopAppBar';

export type TagTone = 'neutral' | 'primary' | 'tertiary' | 'warning' | 'peche' | 'bonbon' | 'alu' | 'wasabi' | 'matcha';

// Couleur de chaque étiquette de recette : un pastel du carnet ; une étiquette perso reste blanche.
const TAG_TONES: Record<string, TagTone> = {
  rapide: 'alu',
  'pas cher': 'peche',
  batch: 'wasabi',
  végé: 'matcha',
  protéiné: 'alu',
  léger: 'wasabi',
  béninois: 'matcha',
  'petit-déj': 'peche',
  goûter: 'bonbon',
};
export const tagTone = (label: string): TagTone => TAG_TONES[label] ?? 'neutral';

type Props = {
  label: string;
  tone?: TagTone;
  large?: boolean; // mi-tag--lg : pilule de 40 (« Magasin de ta liste », « Dans tes recettes »)
  icon?: IconName;
};

// Étiquette non interactive, en sticker : texte mono, fond pastel, trait à l'encre.
export function Tag({ label, tone, large, icon }: Props) {
  const { colors, type, shape, spacing, fonts } = useTheme();
  const t = tone ?? TAG_TONES[label] ?? 'neutral';
  const ink = '#1A1714'; // texte encre sur les pastels, en clair comme en sombre
  const [bg, fg] = {
    tertiary: [colors.tertiaryContainer, colors.onTertiaryContainer],
    warning: [colors.warningContainer, colors.onWarningContainer],
    primary: [colors.primaryContainer, colors.onPrimaryContainer],
    peche: [colors.peche, ink],
    bonbon: [colors.bonbon, ink],
    alu: [colors.alu, ink],
    wasabi: [colors.wasabi, ink],
    matcha: [colors.matcha, ink],
    neutral: [colors.surfaceContainerLowest, colors.onSurface],
  }[t];
  return (
    <View
      style={[
        styles.tag,
        {
          minHeight: large ? 36 : 24,
          gap: spacing[1],
          paddingHorizontal: large ? spacing[3] : spacing[2],
          borderRadius: shape.full,
          backgroundColor: bg,
          borderColor: colors.outline,
        },
      ]}
    >
      {icon ? <MaterialIcons name={icon} size={16} color={fg} /> : null}
      <Text maxFontSizeMultiplier={CONTROL_SCALE} style={[large ? type.mono : type.monoSmall, styles.text, { color: fg, fontFamily: fonts.monoBold }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', borderWidth: 1.5 },
  text: { letterSpacing: 0 },
});
