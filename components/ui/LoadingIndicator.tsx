import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { springs } from '../../theme';
import { useReduceMotion } from './motion';

const BOX = 48;
const SHAPE = 30;
const STEPS = [0, 1, 2, 3, 4];
// Rayons des 4 coins à chaque étape, repris des images clés `mi-morph` du prototype (cercle, galet, carré arrondi, galet).
const TL = [15, 9, 6.6, 18, 15];
const TR = [15, 21, 6.6, 12, 15];
const BR = [15, 21, 6.6, 9, 15];
const BL = [15, 9, 6.6, 21, 15];
const SCALE = [1, 0.86, 1, 0.9, 1];

type Props = { label: string; contained?: boolean };

// Indicateur de chargement à forme qui se transforme (mi-loading) : chaque quart de tour est un ressort.
// En mouvement réduit, la forme reste fixe et pulse en fondu.
export function LoadingIndicator({ label, contained }: Props) {
  const { colors, shape } = useTheme();
  const reduced = useReduceMotion();
  const step = useSharedValue(0);
  const fade = useSharedValue(1);

  useEffect(() => {
    if (reduced) {
      step.value = 0;
      fade.value = withRepeat(withSequence(withDelay(400, withSpring(0.4, springs.effects)), withDelay(400, withSpring(1, springs.effects))), -1);
    } else {
      fade.value = 1;
      step.value = withRepeat(withSequence(...STEPS.slice(1).map((s) => withSpring(s, springs.spatialDefault))), -1);
    }
    return () => {
      cancelAnimation(step);
      cancelAnimation(fade);
    };
  }, [reduced, step, fade]);

  const style = useAnimatedStyle(() => ({
    opacity: fade.value,
    borderTopLeftRadius: interpolate(step.value, STEPS, TL),
    borderTopRightRadius: interpolate(step.value, STEPS, TR),
    borderBottomRightRadius: interpolate(step.value, STEPS, BR),
    borderBottomLeftRadius: interpolate(step.value, STEPS, BL),
    transform: [{ rotate: `${step.value * 90}deg` }, { scale: interpolate(step.value, STEPS, SCALE) }],
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={[styles.box, contained && { borderRadius: shape.full, backgroundColor: colors.primaryContainer }]}
    >
      <Animated.View
        style={[{ width: contained ? 26 : SHAPE, height: contained ? 26 : SHAPE, backgroundColor: contained ? colors.onPrimaryContainer : colors.primary }, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' },
});
