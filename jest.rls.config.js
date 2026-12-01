// Config Jest du test des règles d'accès : environnement Node, réseau vers Supabase, hors de `npm test`.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/supabase/tests/**/*.test.ts'],
  // TypeScript et modules seulement : babel-preset-expo remplacerait process.env par un module de l'app.
  transform: { '\\.ts$': ['babel-jest', { presets: ['@babel/preset-typescript'], plugins: ['@babel/plugin-transform-modules-commonjs'] }] },
  testTimeout: 20000,
};
