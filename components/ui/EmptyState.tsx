import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeProvider';
import { Button } from './Button';
import { ExpressiveShape } from './ExpressiveShape';
import { IconName } from './motion';
import { BODY_SCALE, TITLE_SCALE } from './TopAppBar';

type Action = { label: string; onPress: () => void; icon?: IconName };

type Props = {
  title: string;
  text?: string;
  action?: Action; // bouton plein
  secondary?: Action; // bouton texte en dessous
  tone?: 'neutral' | 'error'; // erreur : la fleur passe en errorContainer (composition, absente des maquettes)
};

// État vide (mi-empty) : trois formes Expressive (la fleur tourne lentement), un titre, une phrase qui explique, une action.
export function EmptyState({ title, text, action, secondary, tone = 'neutral' }: Props) {
  const { colors, type, spacing } = useTheme();
  return (
    <View style={[styles.wrap, { gap: spacing[3], paddingVertical: spacing[8], paddingHorizontal: spacing[4] }]}>
      <View style={[styles.art, { marginBottom: spacing[2] }]}>
        <View style={styles.a}>
          <ExpressiveShape name="flower" size={112} tone={tone === 'error' ? 'error' : 'primary'} spin={24} />
        </View>
        <View style={styles.b}>
          <ExpressiveShape name="cookie" size={64} tone="tertiary" />
        </View>
        <View style={styles.c}>
          <ExpressiveShape name="circle" size={36} tone="warning" />
        </View>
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

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  art: { width: 150, height: 120 },
  a: { position: 'absolute', left: 10, top: 4 },
  b: { position: 'absolute', right: 4, top: 0 },
  c: { position: 'absolute', right: 22, bottom: 6 },
  center: { textAlign: 'center' },
  text: { textAlign: 'center', maxWidth: 300 },
  self: { alignSelf: 'center' },
});
