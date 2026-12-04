import { jest } from '@jest/globals';

// Jest n'a pas le moteur natif de Reanimated : on utilise les versions simulées fournies par les bibliothèques.
// Reanimated 4 branche ses animations CSS au chargement, ce que sa version JavaScript refuse : on neutralise ce branchement.
jest.mock('react-native-reanimated/src/css/native/proxy', () => ({
  ...jest.requireActual<object>('react-native-reanimated/src/css/native/proxy'),
  setCSSEventHandler: () => {},
}));
jest.mock('react-native-worklets', () => jest.requireActual('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
// Les icônes chargent une police au montage, ce que Jest ne sait pas faire : une icône vide suffit aux tests.
jest.mock('@expo/vector-icons', () => {
  const Icon = () => null;
  return { MaterialIcons: Icon };
});
