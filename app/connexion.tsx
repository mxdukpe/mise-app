import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Storage from 'expo-sqlite/kv-store';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../ThemeProvider';
import { useAuth } from '../features/auth/AuthProvider';
import { ACCOUNT_EXISTS, CredentialErrors, PASSWORD_MIN, checkCredentials } from '../features/auth/auth';
import { isSupabaseConfigured } from '../services/supabase';
import { Button } from '../components/ui/Button';
import { StickerCollage } from '../components/ui/StickerCollage';
import { TextField } from '../components/ui/TextField';
import { BODY_SCALE, TITLE_SCALE } from '../components/ui/TopAppBar';
import { GridPaper } from '../components/ui/GridPaper';

type Mode = 'signup' | 'signin';

// Chaque mode a sa propre page : étiquette, titre, bouton et couleur différents, pour savoir d'un coup d'œil où l'on est.
const PAGES = {
  signup: {
    tag: 'Inscription',
    title: 'Crée ton compte,',
    accent: 'c’est parti.',
    button: 'Créer mon compte',
    icon: 'person-add',
    switchText: 'Déjà un compte ?',
    switchAction: 'Me connecter',
  },
  signin: {
    tag: 'Connexion',
    title: 'Te revoilà,',
    accent: 'on s’y remet ?',
    button: 'Me connecter',
    icon: 'login',
    switchText: 'Pas encore de compte ?',
    switchAction: 'Créer un compte',
  },
} as const;

// Dernière adresse utilisée sur cet appareil : on rouvre alors sur la connexion, adresse déjà remplie.
const LAST_EMAIL = 'mise.lastEmail';

// Connexion (sans maquette, composée avec le design system dans l'esprit de l'onboarding) : affichée tant qu'il n'y a
// pas de session. Créer un compte mène à l'onboarding ; se connecter, à Semaine si l'onboarding est déjà fait.
export default function ConnexionScreen() {
  const { colors, type, shape, spacing } = useTheme();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>('signup');
  const page = PAGES[mode];
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<CredentialErrors>({});
  const [error, setError] = useState<string | null>(isSupabaseConfigured ? null : 'Connexion indisponible : le fichier .env de l’app est incomplet.');
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    let active = true;
    Storage.getItem(LAST_EMAIL)
      .then((last) => {
        if (!active || !last) return;
        setMode('signin');
        setEmail((current) => current || last);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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
    } else {
      Storage.setItem(LAST_EMAIL, email.trim()).catch(() => {});
    }
  };

  // Passer de l'inscription à la connexion garde l'adresse et le mot de passe déjà tapés.
  const changeMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setFieldErrors({});
    AccessibilityInfo.announceForAccessibility(PAGES[m].tag);
  };
  const tagColor = mode === 'signup' ? colors.peche : colors.matcha;

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.surface }]}>
      <GridPaper />
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, { paddingHorizontal: spacing[6], paddingBottom: spacing[8], gap: spacing[5] }]}>
          <StickerCollage compact />

          <View style={{ gap: spacing[2] }}>
            {/* Étiquette de la page, en sticker : pêche pour l'inscription, matcha pour la connexion */}
            <View
              style={[styles.tag, { backgroundColor: tagColor, borderColor: colors.outline, borderRadius: shape.sm, paddingHorizontal: spacing[3], paddingVertical: 6 }]}
            >
              <MaterialIcons name={page.icon} size={18} color={colors.onPrimaryContainer} />
              <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.upper, { color: colors.onPrimaryContainer, fontSize: 14, lineHeight: 18 }]}>{page.tag}</Text>
            </View>
            <Text
              accessibilityRole="header"
              accessibilityLabel={`${page.tag}. ${page.title} ${page.accent}`}
              maxFontSizeMultiplier={TITLE_SCALE}
              style={[type.headlineLarge, { color: colors.onSurface }]}
            >
              {page.title}
              <Text style={[type.accent, { color: colors.onSurface, fontSize: 34, lineHeight: 38 }]}>{'\n' + page.accent}</Text>
            </Text>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, { color: colors.onSurfaceVariant }]}>
              {mode === 'signup'
                ? 'Ton compte garde tes recettes, ton planning et tes prix, même si tu changes de téléphone.'
                : 'Entre l’adresse et le mot de passe de ton compte Mise.'}
            </Text>
          </View>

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
          {error === ACCOUNT_EXISTS && mode === 'signup' ? (
            <Button label="Me connecter plutôt" icon="login" variant="tonal" size="m" block onPress={() => changeMode('signin')} />
          ) : null}

          <View style={styles.spacer} />
          <Button
            label={busy ? 'Un instant…' : page.button}
            icon={page.icon}
            size="m"
            block
            disabled={busy || !isSupabaseConfigured}
            onPress={submit}
          />
          {/* Lien vers l'autre page, sous le bouton principal, comme partout ailleurs */}
          <View style={[styles.switchRow, { gap: spacing[1] }]}>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>{page.switchText}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={page.switchAction}
              hitSlop={12}
              onPress={() => changeMode(mode === 'signup' ? 'signin' : 'signup')}
            >
              <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelLarge, styles.link, { color: colors.onSurface }]}>{page.switchAction}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flexGrow: 1 },
  upper: { textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  spacer: { flexGrow: 1 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderWidth: 1.5, transform: [{ rotate: '-2deg' }] },
  switchRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' },
  link: { textDecorationLine: 'underline' },
});
