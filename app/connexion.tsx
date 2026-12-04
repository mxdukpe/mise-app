import React, { useRef, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../ThemeProvider';
import { useAuth } from '../features/auth/AuthProvider';
import { CredentialErrors, PASSWORD_MIN, checkCredentials } from '../features/auth/auth';
import { isSupabaseConfigured } from '../services/supabase';
import { Button } from '../components/ui/Button';
import { ButtonGroup } from '../components/ui/ButtonGroup';
import { ExpressiveShape } from '../components/ui/ExpressiveShape';
import { TextField } from '../components/ui/TextField';
import { BODY_SCALE, TITLE_SCALE } from '../components/ui/TopAppBar';

type Mode = 'signup' | 'signin';
const MODES: { value: Mode; label: string }[] = [
  { value: 'signup', label: 'Créer un compte' },
  { value: 'signin', label: 'J’ai un compte' },
];

// Connexion (sans maquette, composée avec le design system dans l'esprit de l'onboarding) : affichée tant qu'il n'y a
// pas de session. Créer un compte mène à l'onboarding ; se connecter, à Semaine si l'onboarding est déjà fait.
export default function ConnexionScreen() {
  const { colors, type, shape, spacing } = useTheme();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<CredentialErrors>({});
  const [error, setError] = useState<string | null>(isSupabaseConfigured ? null : 'Connexion indisponible : le fichier .env de l’app est incomplet.');
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    const errors = checkCredentials({ email, password });
    setFieldErrors(errors ?? {});
    if (errors) return;
    setBusy(true);
    setError(null);
    const result = await (mode === 'signup' ? signUp : signIn)({ email, password });
    setBusy(false);
    if (result.error) {
      setError(result.error);
      AccessibilityInfo.announceForAccessibility(result.error);
    }
  };

  const changeMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setFieldErrors({});
  };

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.surface }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, { paddingHorizontal: spacing[6], paddingBottom: spacing[8], gap: spacing[5] }]}>
          <View style={[styles.art, { marginRight: -spacing[6] }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <ExpressiveShape name="flower" size={120} tone="strong" spin={30} />
            <View style={styles.cookie}>
              <ExpressiveShape name="cookie" size={64} color={colors.warningContainer} />
            </View>
          </View>

          <View style={{ gap: spacing[2] }}>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.upper, { color: colors.onSurfaceVariant }]}>Mise</Text>
            <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineLarge, { color: colors.onSurface }]}>
              {mode === 'signup' ? 'Crée ton compte' : 'Te revoilà'}
            </Text>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, { color: colors.onSurfaceVariant }]}>
              Ton compte garde tes recettes, ton planning et tes prix, même si tu changes de téléphone.
            </Text>
          </View>

          <ButtonGroup label="Compte" options={MODES} value={mode} onChange={changeMode} />

          <View style={{ gap: spacing[4] }}>
            <TextField
              label="E-mail"
              testID="email"
              value={email}
              onChangeText={setEmail}
              placeholder="prenom@mail.fr"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="username"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              error={fieldErrors.email}
            />
            <TextField
              ref={passwordRef}
              label="Mot de passe"
              testID="mot-de-passe"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              // Pas de mot de passe généré par iOS : dans Expo Go (et sans domaine associé à l'app), le trousseau
              // ne peut pas l'enregistrer pour Mise, et il serait perdu. Le bouton Afficher permet de vérifier la saisie.
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={submit}
              support={mode === 'signup' ? `Au moins ${PASSWORD_MIN} caractères` : undefined}
              error={fieldErrors.password}
            />
          </View>

          {error ? (
            <View
              accessibilityLiveRegion="polite"
              style={[styles.row, { gap: spacing[2], padding: spacing[3], borderRadius: shape.md, backgroundColor: colors.errorContainer }]}
            >
              <MaterialIcons name="error" size={20} color={colors.onErrorContainer} />
              <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, styles.flex, { color: colors.onErrorContainer }]}>
                {error}
              </Text>
            </View>
          ) : null}

          <View style={styles.spacer} />
          <Button
            label={busy ? 'Un instant…' : mode === 'signup' ? 'Créer mon compte' : 'Me connecter'}
            icon={mode === 'signup' ? 'person-add' : 'login'}
            size="m"
            block
            disabled={busy || !isSupabaseConfigured}
            onPress={submit}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flexGrow: 1 },
  art: { alignItems: 'flex-end', height: 132 },
  cookie: { position: 'absolute', right: 96, top: 64 },
  upper: { textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  spacer: { flexGrow: 1 },
});
