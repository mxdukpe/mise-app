import React, { useEffect, useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { Palette } from '../../theme';
import { useReduceMotion, useScreenFocused } from './motion';

export type ShapeName = 'flower' | 'cookie' | 'clover' | 'sunny' | 'circle';
// Aplats du design system (mi-shape--<ton>) : conteneurs, et `strong` en tertiary plein.
export type ShapeTone = 'primary' | 'secondary' | 'tertiary' | 'warning' | 'error' | 'strong';

const TONE_FILL: Record<ShapeTone, keyof Palette> = {
  primary: 'primaryContainer',
  secondary: 'secondaryContainer',
  tertiary: 'tertiaryContainer',
  warning: 'warningContainer',
  error: 'errorContainer',
  strong: 'tertiary',
};

// Rayon polaire de chaque forme, mêmes formules que `shapePath` du design system.
const RADIUS: Record<ShapeName, (t: number) => number> = {
  flower: (t) => 1 + 0.16 * Math.cos(8 * t),
  cookie: (t) => 1 + 0.07 * Math.cos(9 * t),
  clover: (t) => 0.78 + 0.22 * Math.abs(Math.cos(2 * t)),
  sunny: (t) => 1 + 0.09 * Math.cos(12 * t),
  circle: () => 1,
};

export function shapePath(name: ShapeName, size: number) {
  const f = RADIUS[name];
  const R = size / 2 / 1.17;
  const c = size / 2;
  let d = '';
  for (let i = 0; i <= 180; i++) {
    const t = (i / 180) * Math.PI * 2;
    const r = R * f(t);
    d += (i ? 'L' : 'M') + (c + r * Math.cos(t)).toFixed(2) + ' ' + (c + r * Math.sin(t)).toFixed(2);
  }
  return d + 'Z';
}

type Props = {
  name: ShapeName;
  size: number;
  tone?: ShapeTone;
  color?: string; // remplace le ton (ex. forme claire sur un aplat primary)
  spin?: number; // durée d'un tour en secondes : rotation décorative continue du prototype, coupée en mouvement réduit
  // et en pause quand l'écran n'est pas affiché
};

// Forme Expressive décorative (en-têtes, états vides, vignettes, repère de carte) ; toujours masquée à VoiceOver.
export function ExpressiveShape({ name, size, tone = 'primary', color, spin }: Props) {
  const { colors } = useTheme();
  const reduced = useReduceMotion();
  const focused = useScreenFocused();
  const d = useMemo(() => shapePath(name, size), [name, size]);
  const turn = useSharedValue(0);

  useEffect(() => {
    if (!spin || reduced) {
      cancelAnimation(turn);
      turn.value = 0;
      return;
    }
    if (!focused) return; // en pause : la forme garde son angle
    // Rotation à vitesse constante, comme `mi-spin` du prototype : c'est un ornement, pas un déplacement.
    // Elle reprend là où elle s'était arrêtée.
    const from = turn.value % 360;
    turn.value = from;
    turn.value = withRepeat(withTiming(from + 360, { duration: spin * 1000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(turn);
  }, [spin, reduced, focused, turn]);

  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));

  return (
    <Animated.View
      style={[{ width: size, height: size }, spin ? style : null]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Path d={d} fill={color ?? colors[TONE_FILL[tone]]} />
      </Svg>
    </Animated.View>
  );
}
