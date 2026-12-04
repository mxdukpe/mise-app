import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { useOffline } from '../../features/sync/SyncProvider';
import { BODY_SCALE } from './TopAppBar';

// Bandeau « Hors ligne » des écrans de données : l'app marche, les changements partent au retour du réseau.
export function OfflineBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors, type, shape, spacing } = useTheme();
  const offline = useOffline();
  if (!offline) return null;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.row, style, { gap: spacing[2], paddingVertical: spacing[2], paddingHorizontal: spacing[3], borderRadius: shape.md, backgroundColor: colors.secondaryContainer }]}
    >
      <MaterialIcons name="cloud-off" size={20} color={colors.onSecondaryContainer} />
      <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, styles.text, { color: colors.onSecondaryContainer }]}>
        Hors ligne. Tes changements seront envoyés au retour du réseau.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
});
