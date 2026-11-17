import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import Animated, { useAnimatedProps, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { springFor, useReduceMotion } from './motion';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedLine = Animated.createAnimatedComponent(Line);

const HEIGHT = 16;
const MID = 8;
const AMPLITUDE = 3;
const WAVELENGTH = 26;
const GAP = 8; // espace entre la vague et la piste

export type WavyTone = 'primary' | 'warning' | 'error';

// Vague jusqu'à `end` px : mêmes pas, amplitude et longueur d'onde que `wavy()` du prototype.
function wavePath(end: number) {
  'worklet';
  let d = `M0 ${MID}`;
  for (let x = 2; x <= end; x += 2) d += ` L${x} ${(MID + AMPLITUDE * Math.sin((x / WAVELENGTH) * Math.PI * 2)).toFixed(2)}`;
  return d;
}

type Props = {
  value: number; // 0 à 1
  tone?: WavyTone;
  label: string; // lu par VoiceOver avec le pourcentage
};

// Jauge ondulée (mi-wavy) : la vague se dessine en ressort lent jusqu'à sa valeur, la piste reprend après un espace,
// un point marque la fin. En mouvement réduit, la vague est dessinée d'un coup.
export function WavyProgress({ value, tone = 'primary', label }: Props) {
  const { colors } = useTheme();
  const reduced = useReduceMotion();
  const [width, setWidth] = useState(0);
  const v = Math.max(0, Math.min(1, value || 0));
  const progress = useSharedValue(reduced ? v : 0);

  useEffect(() => {
    progress.value = reduced ? v : withSpring(v, { ...springFor(reduced, 'spatialSlow'), overshootClamping: true });
  }, [v, reduced, progress]);

  const end = (p: number, w: number) => {
    'worklet';
    return Math.max(0, p * w - (p < 1 ? 4 : 0));
  };
  const waveProps = useAnimatedProps(() => {
    const e = end(progress.value, width);
    return { d: wavePath(e), strokeOpacity: e > 1 ? 1 : 0 };
  });
  const trackProps = useAnimatedProps(() => {
    const e = end(progress.value, width);
    return { x1: Math.min(width - 2, e + GAP), strokeOpacity: e < width - GAP ? 1 : 0 };
  });

  const stroke = { primary: colors.primary, warning: colors.warning, error: colors.error }[tone];
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: HEIGHT }}
    >
      {width > 0 ? (
        <Svg width={width} height={HEIGHT}>
          <AnimatedLine animatedProps={trackProps} y1={MID} x2={width - 2} y2={MID} stroke={colors.surfaceContainerHighest} strokeWidth={4} strokeLinecap="round" />
          <AnimatedPath animatedProps={waveProps} fill="none" stroke={stroke} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={width - 2} cy={MID} r={2} fill={stroke} />
        </Svg>
      ) : null}
    </View>
  );
}
