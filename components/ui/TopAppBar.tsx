import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeProvider';
import { IconButton } from './IconButton';
import { IconName } from './motion';

// Les grands titres grossissent avec le réglage de taille de texte, jusqu'à ×1,5 : au-delà,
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
  accent?: string; // seconde moitié du titre, en serif italique : « Ta semaine, » + « à table. »
  overline?: string; // surtitre en mono capitales (dates de la semaine)
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  actions?: TopAppBarAction[];
};

// En-tête du carnet : retour et actions en boutons ronds, puis surtitre mono, titre coupé en deux (Sora très gras,
// puis serif italique) et sous-titre. Le titre entier est le titre de l'écran pour VoiceOver.
export function TopAppBar({ title, accent, overline, subtitle, onBack, backLabel = 'Retour', actions = [] }: Props) {
  const { colors, type, spacing, size } = useTheme();
  const hasBar = !!onBack || actions.length > 0;
  return (
    <View style={{ gap: spacing[2], paddingTop: spacing[2], paddingBottom: spacing[3], paddingHorizontal: spacing[1] }}>
      {hasBar ? (
        <View style={[styles.row, { minHeight: size.tapMin }]}>
          {onBack ? <IconButton icon="arrow-back" label={backLabel} variant="tonal" onPress={onBack} /> : <View style={{ minWidth: size.tapMin }} />}
          <View style={[styles.row, { gap: spacing[2] }]}>
            {actions.map((a) => (
              <IconButton key={a.label} icon={a.icon} label={a.label} variant="tonal" onPress={a.onPress} />
            ))}
          </View>
        </View>
      ) : null}
      <View style={{ paddingHorizontal: spacing[2], gap: 2 }}>
        {overline ? <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.overline, { color: colors.onSurfaceVariant }]}>{overline}</Text> : null}
        <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.displaySmall, { color: colors.onSurface }]}>
          {title}
          {accent ? (
            <Text style={[type.accent, { color: colors.onSurface }]}>
              {'\n'}
              {accent}
            </Text>
          ) : null}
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
