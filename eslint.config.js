// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // Les Edge Functions tournent sous Deno (imports jsr:, global Deno) : vérifiées par Supabase au déploiement.
    ignores: ['dist/*', 'supabase/functions/*'],
  },
]);
