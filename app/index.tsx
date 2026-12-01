import { Redirect } from 'expo-router';
import { useAuth } from '../features/auth/AuthProvider';
import { useSettings } from '../features/settings/SettingsProvider';

// L'adresse « / » (premier lancement, version web, lien sans chemin) mène à la connexion sans compte, à l'onboarding
// tant qu'il n'est pas fait, sinon à Semaine. Toujours vers un écran accessible : sinon la pile protégée renvoie
// vers « / » et l'app boucle.
export default function Index() {
  const { session } = useAuth();
  const { settings } = useSettings();
  if (!session) return <Redirect href="/connexion" />;
  return <Redirect href={settings?.onboardingDone ? '/semaine' : '/onboarding'} />;
}
