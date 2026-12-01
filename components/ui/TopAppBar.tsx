import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeProvider';
import { IconButton } from './IconButton';
import { IconName } from './motion';

// Les grands titres en Fraunces grossissent avec le réglage de taille de texte, jusqu'à ×1,5 : au-delà,
// un mot comme « semaine » ne tient plus sur une ligne et iOS le coupe en deux.
export const TITLE_SCALE = 1.5;

// Plafonds pour le reste du texte, au réglage de taille le plus grand d'iOS (jusqu'à ×3 environ) :
// - BODY_SCALE : lignes de liste, cartes, feuilles. ×2, ce que demande le WCAG (texte agrandi à 200 %) ;
// - CONTROL_SCALE : boutons, groupes, puces, souvent dans une barre fixée en bas : sans plafond, le bouton
//   « Générer ma liste de courses » couvrait la moitié de l'écran ;
// - COMPACT_SCALE : barre des 7 jours, dont les colonnes ne peuvent pas s'élargir.
export const BODY_SCALE = 2;
export const CONTROL_SCALE = 1.5;
export const COMPACT_SCALE = 1.3;

export type TopAppBarAction = { icon: IconName; label: string; onPress: () => void };

type Props = {
  title: string;
  overline?: string; // surtitre tertiary en capitales (dates de la semaine)
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  actions?: TopAppBarAction[];
};

// Barre d'application large (mi-appbar) : retour et actions en icônes, puis surtitre, titre headlineLarge et sous-titre.
// Le titre est le titre de l'écran pour VoiceOver.
export function TopAppBar({ title, overline, subtitle, onBack, backLabel = 'Retour', actions = [] }: Props) {
  const { colors, type, spacing, size } = useTheme();
  return (
    <View style={{ gap: spacing[2], paddingTop: spacing[2], paddingBottom: spacing[3], paddingHorizontal: spacing[1] }}>
      <View style={[styles.row, { minHeight: size.tapMin }]}>
        {onBack ? <IconButton icon="arrow-back" label={backLabel} onPress={onBack} /> : <View style={{ minWidth: size.tapMin }} />}
        <View style={[styles.row, { gap: spacing[1] }]}>
          {actions.map((a) => (
            <IconButton key={a.label} icon={a.icon} label={a.label} onPress={a.onPress} />
          ))}
        </View>
      </View>
      <View style={{ paddingHorizontal: spacing[3], gap: 2 }}>
        {overline ? <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.overline, { color: colors.tertiary }]}>{overline}</Text> : null}
        <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineLarge, { color: colors.onSurface }]}>
          {title}
        </Text>
        {subtitle ? <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  overline: { textTransform: 'uppercase' },
});
