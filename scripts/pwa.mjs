// Après `expo export -p web` : fait de dist/ une PWA. Ajoute au <head> de index.html le manifeste, les icônes et
// l'enregistrement du service worker, et date le service worker pour que chaque déploiement remplace le cache.
// Lancé par `npm run build:web`.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const DIST = 'dist';
const index = `${DIST}/index.html`;
if (!existsSync(index)) throw new Error('dist/index.html introuvable : lance d’abord expo export -p web');

const head = [
  '<link rel="manifest" href="/manifest.webmanifest">',
  // Avant que l'app démarre ; ensuite, ThemeProvider aligne la couleur sur le thème choisi dans les Réglages.
  '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#F3EEE6">',
  '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#2B2520">',
  '<style>html,body{background:#F3EEE6}@media (prefers-color-scheme: dark){html,body{background:#2B2520}}</style>',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="Mise">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
  '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">',
  "<script>if('serviceWorker' in navigator)window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js')})</script>",
].join('');

let html = readFileSync(index, 'utf8');
if (!html.includes('rel="manifest"')) html = html.replace('</head>', `${head}</head>`);
html = html.replace('<html lang="en">', '<html lang="fr">');
// viewport-fit=cover : la page passe sous l'encoche et la barre d'accueil, les marges de sécurité font le reste.
html = html.replace(/<meta name="viewport" content="([^"]*)"/, (m, c) => (c.includes('viewport-fit') ? m : `<meta name="viewport" content="${c}, viewport-fit=cover"`));
writeFileSync(index, html);

const sw = `${DIST}/sw.js`;
if (!existsSync(sw)) throw new Error('dist/sw.js introuvable : le dossier public/ n’a pas été copié');
writeFileSync(sw, readFileSync(sw, 'utf8').replace('__VERSION__', Date.now().toString(36)));
console.log('PWA prête dans dist/ (manifeste, icônes, service worker)');
