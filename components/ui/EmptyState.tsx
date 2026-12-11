import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeProvider';
import { Button } from './Button';
import { IconName } from './motion';
import { BODY_SCALE, TITLE_SCALE } from './TopAppBar';

type Action = { label: string; onPress: () => void; icon?: IconName };

type Props = {
  title: string;
  text?: string;
  action?: Action; // bouton plein
  secondary?: Action; // bouton texte en dessous
  tone?: 'neutral' | 'error'; // erreur : le polaroïd passe en bonbon, « oups »
};

// État vide du carnet : un polaroïd vide penché, scotché, avec un mot écrit à la main ; un titre, une phrase qui
// explique, une action.
export function EmptyState({ title, text, action, secondary, tone = 'neutral' }: Props) {
  const { colors, type, spacing, elevation, fonts } = useTheme();
  return (
    <View style={[styles.wrap, { gap: spacing[3], paddingVertical: spacing[8], paddingHorizontal: spacing[4] }]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.art, { marginBottom: spacing[3] }]}>
        <View style={[styles.polaroid, elevation.level2, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outline }]}>
          <View style={[styles.photo, { backgroundColor: tone === 'error' ? colors.bonbon : colors.peche }]}>
            <Text maxFontSizeMultiplier={1} style={[styles.hand, { fontFamily: fonts.hand, color: INK }]}>{tone === 'error' ? 'oups…' : 'à remplir !'}</Text>
          </View>
        </View>
        <View style={[styles.tape, { backgroundColor: colors.matcha }]} />
      </View>
      <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineSmall, styles.center, { color: colors.onSurface }]}>
        {title}
      </Text>
      {text ? <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, styles.text, { color: colors.onSurfaceVariant, marginBottom: spacing[2] }]}>{text}</Text> : null}
      {action ? <Button label={action.label} icon={action.icon ?? 'add'} onPress={action.onPress} style={styles.self} /> : null}
      {secondary ? <Button label={secondary.label} variant="text" icon={secondary.icon} onPress={secondary.onPress} style={styles.self} /> : null}
    </View>
  );
}

const INK = '#1A1714';

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  art: { width: 130, height: 140, alignItems: 'center', justifyContent: 'center' },
  polaroid: { padding: 7, paddingBottom: 22, borderWidth: 1.5, borderRadius: 4, transform: [{ rotate: '-4deg' }] },
  photo: { width: 100, height: 90, alignItems: 'center', justifyContent: 'center', borderRadius: 2 },
  hand: { fontSize: 24, lineHeight: 26, textAlign: 'center' },
  tape: { position: 'absolute', top: 4, width: 54, height: 18, opacity: 0.85, transform: [{ rotate: '6deg' }] },
  center: { textAlign: 'center' },
  text: { textAlign: 'center', maxWidth: 300 },
  self: { alignSelf: 'center' },
});
