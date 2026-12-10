// Après `expo export -p web` : fait de dist/ une PWA. Ajoute au <head> de index.html le manifeste, les icônes et
// l'enregistrement du service worker, et date le service worker pour que chaque déploiement remplace le cache.
// Lancé par `npm run build:web`.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const DIST = 'dist';
const index = `${DIST}/index.html`;
if (!existsSync(index)) throw new Error('dist/index.html introuvable : lance d’abord expo export -p web');

const head = [
  '<link rel="manifest" href="/manifest.webmanifest">',
  '<meta name="theme-color" content="#FBF6EE">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="Mise">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
  '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">',
  "<script>if('serviceWorker' in navigator)window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js')})</script>",
].join('');

let html = readFileSync(index, 'utf8');
if (!html.includes('rel="manifest"')) html = html.replace('</head>', `${head}</head>`);
html = html.replace('<html lang="en">', '<html lang="fr">');
writeFileSync(index, html);

const sw = `${DIST}/sw.js`;
if (!existsSync(sw)) throw new Error('dist/sw.js introuvable : le dossier public/ n’a pas été copié');
writeFileSync(sw, readFileSync(sw, 'utf8').replace('__VERSION__', Date.now().toString(36)));
console.log('PWA prête dans dist/ (manifeste, icônes, service worker)');
