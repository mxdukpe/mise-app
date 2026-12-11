import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { useReduceMotion } from './motion';

const INK = '#1A1714';

// Petit collage décoratif du carnet (accueil, connexion) : un polaroïd « à table ! », un bout de ticket de caisse et
// une pastille pêche qui flotte doucement (immobile en mouvement réduit). Caché à VoiceOver.
export function StickerCollage({ compact = false }: { compact?: boolean }) {
  const { colors, fonts, elevation } = useTheme();
  const reduced = useReduceMotion();
  const bob = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    bob.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [bob, reduced]);
  const float = useAnimatedStyle(() => ({ transform: [{ translateY: -5 * bob.value }, { rotate: `${8 - 4 * bob.value}deg` }] }));
  const k = compact ? 0.72 : 1;

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: 220 * k, width: '100%' }}>
      <View
        style={[
          styles.polaroid,
          elevation.level2,
          { left: 6 * k, top: 18 * k, padding: 7 * k, paddingBottom: 26 * k, backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outline },
        ]}
      >
        <View style={{ width: 128 * k, height: 112 * k, backgroundColor: colors.matcha, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.hand, fontSize: 28 * k, color: INK }}>à table !</Text>
        </View>
        <View style={[styles.tape, { width: 56 * k, height: 18 * k, backgroundColor: colors.peche }]} />
      </View>
      <View style={[styles.ticket, { right: 18 * k, top: 6 * k, width: 150 * k, padding: 10 * k, backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outlineVariant }]}>
        <Text style={{ fontFamily: fonts.mono, fontSize: 10 * k, color: colors.onSurfaceVariant }}>MISE · SEMAINE 50</Text>
        <View style={[styles.dash, { borderColor: colors.outline, marginVertical: 6 * k }]} />
        <Text style={{ fontFamily: fonts.mono, fontSize: 11 * k, color: colors.onSurface }}>13 repas ..... 18,52 €</Text>
        <Text style={{ fontFamily: fonts.display, fontSize: 22 * k, color: colors.onSurface, marginTop: 4 * k }}>21,48 €</Text>
        <Text style={{ fontFamily: fonts.mono, fontSize: 9 * k, color: colors.onSurfaceVariant }}>IL TE RESTE</Text>
      </View>
      <Animated.View
        style={[
          styles.badge,
          elevation.level2,
          { right: 40 * k, bottom: 8 * k, width: 84 * k, height: 84 * k, borderRadius: 42 * k, backgroundColor: colors.peche, borderColor: colors.outline },
          float,
        ]}
      >
        <Text style={{ fontFamily: fonts.monoBold, fontSize: 10 * k, color: INK }}>FAIT</Text>
        <Text style={{ fontFamily: fonts.serifItalic, fontSize: 24 * k, lineHeight: 26 * k, color: INK }}>maison</Text>
        <Text style={{ fontFamily: fonts.monoBold, fontSize: 10 * k, color: INK }}>✦ 2026</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  polaroid: { position: 'absolute', borderWidth: 1.5, borderRadius: 4, transform: [{ rotate: '-6deg' }] },
  tape: { position: 'absolute', top: -8, alignSelf: 'center', opacity: 0.9, transform: [{ rotate: '4deg' }] },
  ticket: { position: 'absolute', borderWidth: 1, transform: [{ rotate: '4deg' }] },
  dash: { borderTopWidth: 1, borderStyle: 'dashed', height: 0 },
  badge: { position: 'absolute', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
