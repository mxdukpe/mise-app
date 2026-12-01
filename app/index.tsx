import { Redirect } from 'expo-router';
import { useSettings } from '../features/settings/SettingsProvider';

// L'adresse « / » (premier lancement, version web, lien sans chemin) mène à Semaine, ou à l'onboarding tant qu'il n'est pas
// fait. Rediriger vers Semaine avant l'onboarding bouclait : Semaine est protégée et renvoie vers « / ».
export default function Index() {
  const { settings } = useSettings();
  return <Redirect href={settings?.onboardingDone ? '/semaine' : '/onboarding'} />;
}
