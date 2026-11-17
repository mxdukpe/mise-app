import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { palettes, Palette, spacing, shape, size, springs, type, elevation, fonts } from './theme';
import type { ThemeMode } from './features/settings/settings';

type ThemeContextValue = {
  colors: Palette;
  isDark: boolean;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  spacing: typeof spacing;
  shape: typeof shape;
  size: typeof size;
  springs: typeof springs;
  type: typeof type;
  elevation: typeof elevation;
  fonts: typeof fonts;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

// Thème Clair / Auto / Sombre choisi dans les Réglages (`mode`, enregistré avec les réglages) ; Auto suit l'iPhone.
export function ThemeProvider({
  mode = 'system',
  onModeChange = () => {},
  children,
}: {
  mode?: ThemeMode;
  onModeChange?: (mode: ThemeMode) => void;
  children: React.ReactNode;
}) {
  const system = useColorScheme();
  const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';

  const value = useMemo<ThemeContextValue>(
    () => ({
      colors: isDark ? palettes.dark : palettes.light,
      isDark,
      mode,
      setMode: onModeChange,
      spacing,
      shape,
      size,
      springs,
      type,
      elevation,
      fonts,
    }),
    [isDark, mode, onModeChange],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme doit être utilisé à l’intérieur de <ThemeProvider>.');
  return ctx;
}
