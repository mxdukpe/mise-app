import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Sora_400Regular, Sora_500Medium, Sora_600SemiBold, Sora_700Bold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import { IBMPlexMono_500Medium, IBMPlexMono_600SemiBold } from '@expo-google-fonts/ibm-plex-mono';
import { Caveat_700Bold } from '@expo-google-fonts/caveat';
import { ThemeProvider, useTheme } from '../ThemeProvider';
import { DATABASE_NAME, migrate } from '../db/schema';
import { SettingsProvider, useSettings } from '../features/settings/SettingsProvider';
import { CatalogProvider } from '../features/catalog/CatalogProvider';
import { PlanningProvider } from '../features/planning/planningStore';
import { EmptyState } from '../components/ui/EmptyState';
import { SnackbarProvider } from '../components/ui/Snackbar';
import { AuthProvider, useAuth } from '../features/auth/AuthProvider';
import { SyncProvider } from '../features/sync/SyncProvider';
import { Reminders } from '../features/notifications/Reminders';

export default function RootLayout() {
  const [loaded] = useFonts({
    Sora_400Regular,
    Sora_500Medium,
    Sora_600SemiBold,
    Sora_700Bold,
    Sora_800ExtraBold,
    InstrumentSerif_400Regular_Italic,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
    Caveat_700Bold,
  });
  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <AuthProvider>
        <Data />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

// Les données du téléphone (SQLite et ses contextes) sont remontées à chaque changement de compte : après une
// déconnexion, rien de l'ancien compte ne reste en mémoire.
function Data() {
  const { status, session } = useAuth();
  // La base ne s'ouvre pas (stockage plein, fichier abîmé) : on le dit, et « Réessayer » la rouvre.
  const [dbFailed, setDbFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  if (status === 'loading') return null;
  const account = session?.user.id ?? 'sans-compte';

  return (
    <>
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
        <SQLiteProvider key={`${attempt}-${account}`} databaseName={DATABASE_NAME} onInit={migrate} onError={() => setDbFailed(true)}>
          <SettingsProvider>
            <App signedIn={!!session} />
          </SettingsProvider>
        </SQLiteProvider>
      )}
    </>
  );
}

// Le thème suit le réglage enregistré (Clair, Auto, Sombre) ; les données ne se chargent qu'une fois les réglages lus.
function App({ signedIn }: { signedIn: boolean }) {
  const { status, settings, update, reload } = useSettings();
  return (
    <ThemeProvider mode={settings?.themeMode} onModeChange={(themeMode) => update((s) => ({ ...s, themeMode }))}>
      <SnackbarProvider>
        {status === 'loading' ? null : status === 'error' ? (
          <StartupError onRetry={reload} />
        ) : (
          <CatalogProvider>
            <PlanningProvider>
              <SyncProvider>
                <AppStack signedIn={signedIn} onboarded={!!settings?.onboardingDone} />
                <Reminders />
              </SyncProvider>
            </PlanningProvider>
          </CatalogProvider>
        )}
      </SnackbarProvider>
    </ThemeProvider>
  );
}

function AppStack({ signedIn, onboarded }: { signedIn: boolean; onboarded: boolean }) {
  const { colors, isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface }, animation: 'slide_from_right' }}>
        {/* Sans compte : seulement la connexion. Avec un compte, tant que l'onboarding n'est pas terminé : seulement ses pages. */}
        <Stack.Protected guard={signedIn && onboarded}>
          <Stack.Screen name="(tabs)" options={{ title: 'Mise' }} />
          <Stack.Screen name="recipe/[id]" options={{ title: 'Fiche recette' }} />
          <Stack.Screen name="recipe/nouvelle" options={{ title: 'Nouvelle recette' }} />
          <Stack.Screen name="bilan" options={{ title: 'Bilan' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !onboarded}>
          <Stack.Screen name="onboarding" options={{ title: 'Bienvenue', animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="connexion" options={{ title: 'Connexion', animation: 'fade' }} />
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
