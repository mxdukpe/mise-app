import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../ThemeProvider';
import { springs } from '../../theme';
import { IconButton } from './IconButton';
import { useReduceMotion } from './motion';
import { SnackbarOutlet, useSheetSnackbar } from './Snackbar';
import { BODY_SCALE, TITLE_SCALE } from './TopAppBar';

type Props = {
  visible: boolean;
  onClose: () => void; // fond, bouton Fermer, geste retour
  onDismissed?: () => void; // une fois la feuille sortie de l'écran (pour enchaîner : naviguer, afficher un message)
  eyebrow?: string;
  title: string;
  children: React.ReactNode;
};

const HIDDEN = 1000; // hors de l'écran, quelle que soit la hauteur de la feuille

// Feuille du bas (mi-sheet) : surfaceContainer, coins shape.xl en haut, poignée, surtitre, titre et bouton Fermer.
// Elle monte en ressort lent (spatialSlow) et redescend en `effects` ; en mouvement réduit, elle apparaît en fondu.
export function Sheet({ visible, onClose, onDismissed, eyebrow, title, children }: Props) {
  const { colors, type, shape, spacing, elevation } = useTheme();
  const reduced = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const shown = useSharedValue(0);
  useSheetSnackbar(mounted);

  // La feuille reste montée après `visible = false`, le temps de sa sortie.
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      shown.value = withSpring(1, reduced ? springs.effects : springs.spatialSlow);
      return;
    }
    const done = () => {
      setMounted(false);
      onDismissed?.();
    };
    shown.value = withSpring(0, { ...springs.effects, overshootClamping: true }, (finished) => {
      if (finished) scheduleOnRN(done);
    });
    // `onDismissed` change à chaque rendu du parent : seule la visibilité déclenche la sortie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, mounted, reduced, shown]);

  const scrim = useAnimatedStyle(() => ({ opacity: shown.value }));
  const panel = useAnimatedStyle(() =>
    reduced ? { opacity: shown.value } : { transform: [{ translateY: (1 - shown.value) * HIDDEN }] },
  );

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrim]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" style={styles.dock} pointerEvents="box-none">
        <Animated.View
          accessibilityViewIsModal
          style={[
            elevation.level3,
            {
              maxHeight: height * 0.9,
              paddingTop: spacing[2],
              paddingHorizontal: spacing[4],
              paddingBottom: spacing[6] + insets.bottom,
              borderTopLeftRadius: shape.xl,
              borderTopRightRadius: shape.xl,
              backgroundColor: colors.surface,
              borderWidth: 1.5,
              borderBottomWidth: 0,
              borderColor: colors.outline,
            },
            panel,
          ]}
        >
          <View style={[styles.handle, { marginTop: spacing[2], marginBottom: spacing[1], borderRadius: shape.full, backgroundColor: colors.onSurface }]} />
          <View style={[styles.head, { gap: spacing[3], marginBottom: spacing[4] }]}>
            <View style={styles.titles}>
              {eyebrow ? <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.eyebrow, { color: colors.onSurfaceVariant }]}>{eyebrow}</Text> : null}
              <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineMedium, { color: colors.onSurface }]}>
                {title}
              </Text>
            </View>
            <IconButton icon="close" label="Fermer" variant="tonal" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing[4] }}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
      <SnackbarOutlet inSheet />
    </Modal>
  );
}

const styles = StyleSheet.create({
  dock: { flex: 1, justifyContent: 'flex-end' },
  handle: { alignSelf: 'center', width: 40, height: 5, opacity: 0.3 },
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  titles: { flex: 1, minWidth: 0 },
  eyebrow: { textTransform: 'uppercase' },
});
