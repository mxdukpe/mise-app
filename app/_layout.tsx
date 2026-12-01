import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Fraunces_500Medium, Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
} from '@expo-google-fonts/hanken-grotesk';
import { ThemeProvider, useTheme } from '../ThemeProvider';
import { DATABASE_NAME, migrate } from '../db/schema';
import { SettingsProvider, useSettings } from '../features/settings/SettingsProvider';
import { CatalogProvider } from '../features/catalog/CatalogProvider';
import { PlanningProvider } from '../features/planning/planningStore';
import { EmptyState } from '../components/ui/EmptyState';
import { SnackbarProvider } from '../components/ui/Snackbar';

export default function RootLayout() {
  const [loaded] = useFonts({
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
  });
  // La base ne s'ouvre pas (stockage plein, fichier abîmé) : on le dit, et « Réessayer » la rouvre.
  const [dbFailed, setDbFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      {dbFailed ? (
        <ThemeProvider>
          <StartupError
            onRetry={() => {
              setDbFailed(false);
              setAttempt((n) => n + 1);
            }}
          />
        </ThemeProvider>
      ) : (
        <SQLiteProvider key={attempt} databaseName={DATABASE_NAME} onInit={migrate} onError={() => setDbFailed(true)}>
          <SettingsProvider>
            <App />
          </SettingsProvider>
        </SQLiteProvider>
      )}
    </GestureHandlerRootView>
  );
}

// Le thème suit le réglage enregistré (Clair, Auto, Sombre) ; les données ne se chargent qu'une fois les réglages lus.
function App() {
  const { status, settings, update, reload } = useSettings();
  return (
    <ThemeProvider mode={settings?.themeMode} onModeChange={(themeMode) => update((s) => ({ ...s, themeMode }))}>
      <SnackbarProvider>
        {status === 'loading' ? null : status === 'error' ? (
          <StartupError onRetry={reload} />
        ) : (
          <CatalogProvider>
            <PlanningProvider>
              <AppStack onboarded={!!settings?.onboardingDone} />
            </PlanningProvider>
          </CatalogProvider>
        )}
      </SnackbarProvider>
    </ThemeProvider>
  );
}

function AppStack({ onboarded }: { onboarded: boolean }) {
  const { colors, isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface }, animation: 'slide_from_right' }}>
        {/* Tant que l'onboarding n'est pas terminé, seules ses pages sont accessibles. */}
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ title: 'Mise' }} />
          <Stack.Screen name="recipe/[id]" options={{ title: 'Fiche recette' }} />
          <Stack.Screen name="recipe/nouvelle" options={{ title: 'Nouvelle recette' }} />
          <Stack.Screen name="reglages" options={{ title: 'Réglages' }} />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" options={{ title: 'Bienvenue', animation: 'fade' }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

// Erreur au lancement : composée avec l'état vide du design system (absente des maquettes).
function StartupError({ onRetry }: { onRetry: () => void }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={[styles.root, styles.center, { backgroundColor: colors.surface }]}>
      <EmptyState
        tone="error"
        title="Impossible d’ouvrir tes données"
        text="Elles sont toujours sur ton téléphone. Réessaie dans un instant."
        action={{ label: 'Réessayer', icon: 'refresh', onPress: onRetry }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { justifyContent: 'center' },
});
