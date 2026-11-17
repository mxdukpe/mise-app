import React, { useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { NavigationContext } from 'expo-router/react-navigation';
import { springs } from '../../theme';

export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

// Suit le réglage « Réduire les animations » en direct.
export function useReduceMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

// L'écran qui contient le composant est-il affiché ? Toujours vrai hors d'un écran (erreur au lancement).
// Sert à mettre en pause les animations continues des écrans cachés sous un autre.
export function useScreenFocused() {
  const navigation = useContext(NavigationContext);
  // Un écran se monte quand il s'affiche ; ensuite, ce sont ses événements `focus` et `blur` qui comptent.
  const [focused, setFocused] = useState(true);
  useEffect(() => {
    if (!navigation) return;
    const offFocus = navigation.addListener('focus', () => setFocused(true));
    const offBlur = navigation.addListener('blur', () => setFocused(false));
    return () => {
      offFocus();
      offBlur();
    };
  }, [navigation]);
  return focused;
}

// Ressort à utiliser : celui demandé, ou `effects` (sans rebond, fondus et couleurs) si le mouvement est réduit.
export const springFor = (reduced: boolean, spring: keyof typeof springs) => (reduced ? springs.effects : springs[spring]);

// Apparition en cascade : montée de 12 px en ressort, 40 ms entre éléments ; fondu seul si le mouvement est réduit.
// Pas d'apparition sur le web : Reanimated y laisse les éléments en position absolue et les listes se chevauchent.
export function entering(index: number, reduced: boolean) {
  if (Platform.OS === 'web') return undefined;
  if (reduced) {
    const { stiffness, damping, mass } = springs.effects;
    return FadeIn.springify().stiffness(stiffness).damping(damping).mass(mass);
  }
  const { stiffness, damping, mass } = springs.spatialDefault;
  return FadeInDown.withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] })
    .springify()
    .stiffness(stiffness)
    .damping(damping)
    .mass(mass)
    .delay(index * 40);
}

// Pression Expressive : le composant rétrécit et sa forme change (ex. pilule → shape.md).
// Avec le mouvement réduit, seul un léger fondu signale la pression.
export function usePressShape(from: number, to: number, scaleTo = 0.96) {
  const reduced = useReduceMotion();
  const pressed = useSharedValue(0);
  const style = useAnimatedStyle(() =>
    reduced
      ? { borderRadius: from, opacity: 1 - pressed.value * 0.12 }
      : {
          borderRadius: from + (to - from) * pressed.value,
          transform: [{ scale: 1 - (1 - scaleTo) * pressed.value }],
        },
  );
  const animate = (v: number) => {
    pressed.value = withSpring(v, springFor(reduced, 'spatialFast'));
  };
  return { style, onPressIn: () => animate(1), onPressOut: () => animate(0) };
}

// Chiffre qui défile de `from` à `to` (budget, total, bilan). Ressort lent sans dépassement :
// un prix ne doit jamais afficher brièvement plus que sa valeur. Valeur finale directe si le mouvement est réduit.
export function useCountUp(to: number, from = 0) {
  const reduced = useReduceMotion();
  const value = useSharedValue(reduced ? to : from);
  const [shown, setShown] = useState(from);
  useEffect(() => {
    value.value = reduced ? to : withSpring(to, { ...springs.spatialSlow, overshootClamping: true });
  }, [to, reduced, value]);
  useAnimatedReaction(
    () => value.value,
    (v) => scheduleOnRN(setShown, v),
  );
  return reduced ? to : shown;
}
