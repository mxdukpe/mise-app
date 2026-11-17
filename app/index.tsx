import { Redirect } from 'expo-router';

// L'adresse « / » (ouverture de la version web, lien sans chemin) mène à Semaine, ou à l'onboarding tant qu'il n'est pas fait.
export default function Index() {
  return <Redirect href="/semaine" />;
}
