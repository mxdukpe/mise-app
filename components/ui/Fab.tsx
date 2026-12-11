import React, { useEffect, useState } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { IconName, springFor, useReduceMotion } from './motion';

type Props = {
  label: string;
  icon: IconName;
  onPress: () => void;
  // Rangé au défilement : le bouton glisse à droite, seul le « + » reste visible et touchable (07b).
  tucked?: boolean;
  style?: StyleProp<ViewStyle>; // position dans l'écran
};

// Bouton flottant étendu (mi-fab) : tertiary, shape.lg ; il arrive en tournant, rétrécit à la pression.
export function Fab({ label, icon, onPress, tucked = false, style }: Props) {
  const { colors, type, shape, size, spacing, elevation, fonts } = useTheme();
  const reduced = useReduceMotion();
  const [width, setWidth] = useState(0);
  const enter = useSharedValue(0);
  const tuck = useSharedValue(tucked ? 1 : 0);
  const pressed = useSharedValue(0);

  useEffect(() => {
    enter.value = withDelay(150, withSpring(1, springFor(reduced, 'spatialFast')));
  }, [enter, reduced]);
  useEffect(() => {
    tuck.value = withSpring(tucked ? 1 : 0, springFor(reduced, 'spatialDefault'));
  }, [tucked, reduced, tuck]);

  // Décalage qui laisse dépasser 56 − 16 = 40 px : l'icône reste entière à l'écran.
  const shift = Math.max(0, width - size.fab + spacing[4]);
  const host = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: reduced
      ? []
      : [{ translateX: tuck.value * shift }, { scale: (0.4 + 0.6 * enter.value) * (1 - 0.05 * pressed.value) }, { rotate: `${-30 * (1 - enter.value)}deg` }],
  }));
  const radius = useAnimatedStyle(() => {
    const r = shape.lg + (shape.xl - shape.lg) * pressed.value;
    const right = r * (1 - tuck.value);
    return { borderTopLeftRadius: r, borderBottomLeftRadius: r, borderTopRightRadius: right, borderBottomRightRadius: right };
  });
  const labelStyle = useAnimatedStyle(() => ({ opacity: 1 - tuck.value }));

  return (
    <Animated.View style={[styles.host, style, host]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        onPressIn={() => (pressed.value = withSpring(1, springFor(reduced, 'spatialFast')))}
        onPressOut={() => (pressed.value = withSpring(0, springFor(reduced, 'spatialFast')))}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        <Animated.View
          style={[
            styles.fab,
            elevation.level2,
            {
              gap: spacing[2],
              height: size.fab,
              minWidth: size.fab,
              paddingLeft: spacing[4],
              paddingRight: spacing[5],
              backgroundColor: colors.orange,
              borderWidth: 1.5,
              borderColor: colors.outline,
            },
            radius,
          ]}
        >
          <MaterialIcons name={icon} size={24} color={INK} />
          <Animated.View style={labelStyle}>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type.titleMedium, { color: INK, fontFamily: fonts.bodyBold }]}>
              {label}
            </Text>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const INK = '#1A1714'; // encre sur l'orange, en clair comme en sombre

const styles = StyleSheet.create({
  host: { position: 'absolute' },
  fab: { flexDirection: 'row', alignItems: 'center' },
});
