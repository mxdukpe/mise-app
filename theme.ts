// Thèmes de Mise : style carnet de cuisine (phase 3), qui remplace le Material 3 Expressive de la version 2.
// Seul fichier de l'app autorisé à contenir des couleurs en dur. Les composants lisent les rôles via useTheme().

// Carnet de cuisine (phase 3) : papier, encre, et les couleurs pastel du moodboard (pêche, matcha, bonbon, bleu alu,
// orange, wasabi). Les rôles gardent leurs noms Material pour que les écrans n'aient rien à changer : « primary » est
// l'encre, les « containers » sont les pastels, toujours avec du texte encre (contraste 11:1 au moins).
const light = {
  primary: '#1A1714', // encre : boutons pleins, onglet actif, texte fort
  onPrimary: '#F3EEE6',
  primaryContainer: '#C9DDB4', // matcha : fait, préparé, choisi
  onPrimaryContainer: '#1A1714',
  secondary: '#5C544B',
  onSecondary: '#F3EEE6',
  secondaryContainer: '#F6D4B1', // pêche : puce choisie, onglet actif du dock
  onSecondaryContainer: '#1A1714',
  tertiary: '#B44A14', // orange lisible sur papier (4,6:1) : « Aujourd'hui », notes manuscrites
  onTertiary: '#FFFDF9',
  tertiaryContainer: '#F26B2A', // orange vif : action d'appel, badge
  onTertiaryContainer: '#1A1714',
  warning: '#7A5200',
  onWarning: '#FFFFFF',
  warningContainer: '#F2D27A',
  onWarningContainer: '#1A1714',
  error: '#B3261E',
  onError: '#FFFFFF',
  errorContainer: '#F4B8CF', // bonbon
  onErrorContainer: '#1A1714',
  surface: '#F3EEE6', // papier
  surfaceContainerLowest: '#FFFDF9', // feuille blanche : cartes, polaroïds, tickets
  surfaceContainerLow: '#EEE7DC',
  surfaceContainer: '#E9E1D4',
  surfaceContainerHigh: '#E3DACB',
  surfaceContainerHighest: '#DCD2C1',
  onSurface: '#1A1714',
  onSurfaceVariant: '#5C544B',
  outline: '#1A1714', // traits à l'encre : cartes, champs, puces
  outlineVariant: '#D9CFBF',
  inverseSurface: '#1A1714',
  inverseOnSurface: '#F3EEE6',
  inversePrimary: '#F6D4B1',
  scrim: 'rgba(26, 23, 20, 0.45)',
  grid: 'rgba(26, 23, 20, 0.07)', // quadrillage du papier
  peche: '#F6D4B1',
  matcha: '#C9DDB4',
  bonbon: '#F4B8CF',
  alu: '#C7D3F0',
  orange: '#F26B2A',
  wasabi: '#BFD46A',
};

export type Palette = typeof light;

// Nuit : ardoise chaude, traits couleur papier, mêmes pastels (texte encre dessus).
const dark: Palette = {
  primary: '#F3EEE6',
  onPrimary: '#1A1714',
  primaryContainer: '#C9DDB4',
  onPrimaryContainer: '#1A1714',
  secondary: '#C9BFB2',
  onSecondary: '#1A1714',
  secondaryContainer: '#F6D4B1',
  onSecondaryContainer: '#1A1714',
  tertiary: '#FF9A66',
  onTertiary: '#1A1714',
  tertiaryContainer: '#F26B2A',
  onTertiaryContainer: '#1A1714',
  warning: '#F2D27A',
  onWarning: '#1A1714',
  warningContainer: '#F2D27A',
  onWarningContainer: '#1A1714',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#F4B8CF',
  onErrorContainer: '#1A1714',
  surface: '#16130F',
  surfaceContainerLowest: '#221D18',
  surfaceContainerLow: '#1D1914',
  surfaceContainer: '#26211C',
  surfaceContainerHigh: '#2F2924',
  surfaceContainerHighest: '#3A332C',
  onSurface: '#F3EEE6',
  onSurfaceVariant: '#C9BFB2',
  outline: '#E9E1D4',
  outlineVariant: '#4A4239',
  inverseSurface: '#F3EEE6',
  inverseOnSurface: '#1A1714',
  inversePrimary: '#1A1714',
  scrim: 'rgba(0, 0, 0, 0.6)',
  grid: 'rgba(243, 238, 230, 0.06)',
  peche: '#F6D4B1',
  matcha: '#C9DDB4',
  bonbon: '#F4B8CF',
  alu: '#C7D3F0',
  orange: '#F26B2A',
  wasabi: '#BFD46A',
};

export const palettes = { light, dark };

// Espacements (base 4) : space-4 = marge d'écran
export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 12: 48 } as const;

// Échelle de formes Material 3 Expressive
export const shape = { xs: 4, sm: 8, md: 12, lg: 16, lgPlus: 20, xl: 28, xlPlus: 32, xxl: 48, full: 999 } as const;

// Dimensions d'interface
export const size = { tapMin: 48, buttonS: 40, buttonM: 56, fab: 56, navBar: 64, navIndicatorW: 56, navIndicatorH: 32 } as const;

// Ressorts Expressive pour Reanimated : withSpring(valeur, springs.spatialDefault)
export const springs = {
  spatialFast: { stiffness: 800, damping: 34, mass: 1 },
  spatialDefault: { stiffness: 380, damping: 31, mass: 1 },
  spatialSlow: { stiffness: 200, damping: 23, mass: 1 },
  effects: { stiffness: 1600, damping: 80, mass: 1 },
} as const;

// Polices (@expo-google-fonts) : Sora pour les titres et le texte, Instrument Serif italique pour la seconde moitié
// des grands titres (« Ta semaine, à table. »), IBM Plex Mono pour les petites étiquettes et les prix, Caveat pour
// les notes écrites à la main.
export const fonts = {
  display: 'Sora_800ExtraBold',
  displayMedium: 'Sora_700Bold',
  body: 'Sora_400Regular',
  bodyMedium: 'Sora_500Medium',
  bodySemi: 'Sora_600SemiBold',
  bodyBold: 'Sora_700Bold',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  mono: 'IBMPlexMono_500Medium',
  monoBold: 'IBMPlexMono_600SemiBold',
  hand: 'Caveat_700Bold',
};

// Échelle typographique : mêmes noms qu'avant (les écrans n'ont rien à changer), nouvelles polices.
// Titres serrés en Sora très gras ; étiquettes en mono.
export const type = {
  displayLarge: { fontFamily: fonts.display, fontSize: 57, lineHeight: 64, letterSpacing: -1.7 },
  displayMedium: { fontFamily: fonts.display, fontSize: 45, lineHeight: 52, letterSpacing: -1.3 },
  displaySmall: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -1 },
  headlineLarge: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, letterSpacing: -0.96 },
  headlineMedium: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  headlineSmall: { fontFamily: fonts.displayMedium, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  titleLarge: { fontFamily: fonts.bodyBold, fontSize: 19, lineHeight: 26, letterSpacing: -0.2 },
  titleMedium: { fontFamily: fonts.bodySemi, fontSize: 16, lineHeight: 22 },
  titleSmall: { fontFamily: fonts.bodySemi, fontSize: 14, lineHeight: 20 },
  bodyLarge: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  bodyMedium: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  bodySmall: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16 },
  labelLarge: { fontFamily: fonts.bodySemi, fontSize: 14, lineHeight: 20 },
  labelMedium: { fontFamily: fonts.monoBold, fontSize: 12, lineHeight: 16, letterSpacing: 0.6 },
  labelSmall: { fontFamily: fonts.monoBold, fontSize: 11, lineHeight: 14, letterSpacing: 0.5 },
  // Ajouts du carnet
  accent: { fontFamily: fonts.serifItalic, fontSize: 40, lineHeight: 42 }, // seconde moitié d'un grand titre
  accentSmall: { fontFamily: fonts.serifItalic, fontSize: 21, lineHeight: 24 }, // « pour 4 », « jeudi 10 »
  mono: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 18 },
  monoSmall: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 14, letterSpacing: 0.3 },
  hand: { fontFamily: fonts.hand, fontSize: 22, lineHeight: 26 },
};

// Ombres « sticker » : décalées, nettes, à l'encre (iOS et web). Android n'a que l'ombre floue d'elevation.
export const elevation = {
  level1: { shadowColor: '#1A1714', shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 2, height: 2 }, elevation: 1 },
  level2: { shadowColor: '#1A1714', shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 3, height: 3 }, elevation: 3 },
  level3: { shadowColor: '#1A1714', shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 4, height: 4 }, elevation: 6 },
} as const;
