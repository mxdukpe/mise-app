import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from './ThemeProvider';

// Les composants du design system lisent le thème : on les rend dans un ThemeProvider (thème clair).
export function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider mode="light">{ui}</ThemeProvider>);
}
