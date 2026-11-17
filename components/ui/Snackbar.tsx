import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../../ThemeProvider';
import { springs } from '../../theme';
import { useReduceMotion } from './motion';

type SnackAction = { label: string; onPress: () => void };
type Snack = { id: number; message: string; action?: SnackAction };

type SnackbarContextValue = {
  show: (message: string, action?: SnackAction) => void;
  hide: () => void;
  setAnchor: (offset: number) => void;
  openSheet: () => () => void;
};

const SnackbarContext = createContext<SnackbarContextValue | null>(null);
const SnackStateContext = createContext<{ snack: Snack | null; anchor: number; sheets: number }>({ snack: null, anchor: 0, sheets: 0 });

// Durées du prototype ; avec VoiceOver, une snackbar qui porte une action reste le temps de l'atteindre.
const DURATION = 2600;
const DURATION_ACTION = 4000;
const DURATION_SCREEN_READER = 10000;
const GAP = 12;

// Un seul message à la fois pour toute l'app. Il s'affiche au-dessus de la barre du bas de l'écran courant
// (voir `useSnackbarAnchor`), ou dans la feuille ouverte s'il y en a une.
export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const [snack, setSnack] = useState<Snack | null>(null);
  const [anchor, setAnchor] = useState(0);
  const [sheets, setSheets] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nextId = useRef(1);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setSnack(null);
  }, []);

  const show = useCallback(
    (message: string, action?: SnackAction) => {
      clearTimeout(timer.current);
      setSnack({ id: nextId.current++, message, action });
      AccessibilityInfo.announceForAccessibility(message);
      AccessibilityInfo.isScreenReaderEnabled().then((sr) => {
        const ms = sr && action ? DURATION_SCREEN_READER : action ? DURATION_ACTION : DURATION;
        timer.current = setTimeout(hide, ms);
      });
    },
    [hide],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  const api = useMemo<SnackbarContextValue>(
    () => ({
      show,
      hide,
      setAnchor,
      // Le message d'avant concerne l'action précédente (déjà annoncé à VoiceOver) : il s'efface pour ne pas
      // couvrir les boutons de la feuille. Les messages émis pendant que la feuille est ouverte s'y affichent.
      openSheet: () => {
        hide();
        setSheets((n) => n + 1);
        return () => setSheets((n) => n - 1);
      },
    }),
    [show, hide],
  );

  return (
    <SnackbarContext.Provider value={api}>
      <SnackStateContext.Provider value={{ snack, anchor, sheets }}>
        {children}
        {sheets === 0 ? <SnackbarOutlet /> : null}
      </SnackStateContext.Provider>
    </SnackbarContext.Provider>
  );
}

export function useSnackbar() {
  const ctx = useContext(SnackbarContext);
  if (!ctx) throw new Error('useSnackbar doit être utilisé à l’intérieur de <SnackbarProvider>.');
  return ctx;
}

// Hauteur des barres fixées en bas de l'écran (navigation 64, bouton d'action, ou les deux), au-dessus de la zone de sécurité.
export function useSnackbarAnchor(offset: number) {
  const { setAnchor } = useSnackbar();
  useFocusEffect(
    useCallback(() => {
      setAnchor(offset);
    }, [offset, setAnchor]),
  );
}

// Utilisé par `Sheet` : la feuille est une fenêtre à part, le message s'y affiche aussi.
export function useSheetSnackbar(open: boolean) {
  const { openSheet } = useSnackbar();
  useEffect(() => (open ? openSheet() : undefined), [open, openSheet]);
}

export function SnackbarOutlet({ inSheet = false }: { inSheet?: boolean }) {
  const { snack, anchor } = useContext(SnackStateContext);
  const { hide } = useSnackbar();
  const insets = useSafeAreaInsets();
  if (!snack) return null;
  const bottom = insets.bottom + GAP + (inSheet ? 0 : anchor);
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.outlet]}>
      <Snackbar
        key={snack.id}
        message={snack.message}
        bottom={bottom}
        action={
          snack.action
            ? {
                label: snack.action.label,
                onPress: () => {
                  hide();
                  snack.action?.onPress();
                },
              }
            : undefined
        }
      />
    </View>
  );
}

// Message bref (mi-snackbar) : inverseSurface, action en inversePrimary. Monte en ressort, fondu en mouvement réduit.
export function Snackbar({ message, action, bottom }: { message: string; action?: SnackAction; bottom: number }) {
  const { colors, type, shape, spacing, elevation, size } = useTheme();
  const reduced = useReduceMotion();
  const { stiffness, damping, mass } = springs.effects;
  const enter = reduced
    ? FadeIn.springify().stiffness(stiffness).damping(damping).mass(mass)
    : FadeInDown.withInitialValues({ opacity: 0, transform: [{ translateY: 24 }] })
        .springify()
        .stiffness(springs.spatialFast.stiffness)
        .damping(springs.spatialFast.damping)
        .mass(springs.spatialFast.mass);
  const exit = (reduced ? FadeOut : FadeOutDown).springify().stiffness(stiffness).damping(damping).mass(mass);

  return (
    <Animated.View
      entering={enter}
      exiting={exit}
      accessibilityLiveRegion="polite"
      style={[
        styles.bar,
        elevation.level3,
        {
          left: spacing[3],
          right: spacing[3],
          bottom,
          minHeight: size.tapMin,
          gap: spacing[3],
          paddingLeft: spacing[4],
          paddingRight: action ? spacing[2] : spacing[4],
          paddingVertical: spacing[1],
          borderRadius: shape.xs,
          backgroundColor: colors.inverseSurface,
        },
      ]}
    >
      <Text style={[type.bodyMedium, styles.message, { color: colors.inverseOnSurface }]}>{message}</Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          hitSlop={4}
          style={({ pressed }) => [
            styles.action,
            { minHeight: 40, paddingHorizontal: spacing[3], borderRadius: shape.full, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[type.labelLarge, { color: colors.inversePrimary }]}>{action.label}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outlet: { zIndex: 30 },
  bar: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  message: { flex: 1, paddingVertical: 10 },
  action: { justifyContent: 'center' },
});
