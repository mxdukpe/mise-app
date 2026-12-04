import { defineConfig, devices } from '@playwright/test';

// Test de bout en bout sur la version web (npm run test:e2e) : Playwright démarre l'app web d'Expo s'il le faut.
export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  use: {
    baseURL: 'http://localhost:8081',
    ...devices['iPhone 14'],
    browserName: 'chromium',
    locale: 'fr-FR',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npx expo start --web --port 8081',
    url: 'http://localhost:8081',
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
