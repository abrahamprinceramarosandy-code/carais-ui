// Budget du cahier §3.2 : JS initial < 300 Ko gzip. « Initial » = ce que index.html charge avant le premier
// affichage : le script d'entrée et les modules préchargés (écran de connexion compris, plugin preloadFirstScreen).
// Les noms de fichiers changent à chaque build : la liste est relue dans dist/index.html.
import { existsSync, readFileSync } from 'node:fs';

const indexHtml = new URL('./dist/index.html', import.meta.url);
if (!existsSync(indexHtml))
  throw new Error('dist/index.html introuvable : lancer « npm run size » (build compris).');

const html = readFileSync(indexHtml, 'utf8');
const initialJs = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map(
  ([, file]) => `dist/${file}`,
);
if (initialJs.length === 0) throw new Error('Aucun script trouvé dans dist/index.html.');

export default [{ name: 'JS initial (écran de connexion)', path: initialJs, gzip: true, limit: '300 kB' }];
