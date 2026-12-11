import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { Platform, useColorScheme } from 'react-native';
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
      // Ombres « sticker » à l'encre ; en thème sombre, couleur papier pour rester visibles.
      elevation: isDark ? recolor(elevation, palettes.dark.outline) : elevation,
      isDark,
      mode,
      setMode: onModeChange,
      spacing,
      shape,
      size,
      springs,
      type,
      fonts,
    }),
    [isDark, mode, onModeChange],
  );

  useBrowserChrome(value.colors.surface);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Version web : la barre d'état de l'iPhone et les barres de Safari prennent la couleur de theme-color et du fond de
// la page. Sans ça, Safari garde la couleur claire du manifeste au-dessus d'une app en thème sombre (bande pâle et floue).
function useBrowserChrome(surface: string) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = surface;
    document.head.appendChild(meta);
    document.documentElement.style.backgroundColor = surface;
    document.body.style.backgroundColor = surface;
  }, [surface]);
}

const recolor = (e: typeof elevation, color: string) =>
  Object.fromEntries(Object.entries(e).map(([k, v]) => [k, { ...v, shadowColor: color, shadowOpacity: 0.55 }])) as unknown as typeof elevation;

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme doit être utilisé à l’intérieur de <ThemeProvider>.');
  return ctx;
}
