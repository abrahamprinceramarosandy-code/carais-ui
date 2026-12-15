/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type HtmlTagDescriptor, loadEnv, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Écran de la première visite (presque toujours /connexion) : ses fichiers, routes lazy comprises. */
const FIRST_SCREEN = /[\\/](features[\\/]auth[\\/]pages[\\/]LoginPage|app[\\/]layouts[\\/]AuthLayout)\.tsx$/;

/**
 * Précharge l'écran de connexion (`modulepreload` dans index.html) : sans cela, le navigateur ne découvre ses
 * fichiers (page, mise en page, Zod) qu'après avoir exécuté le JS principal, soit un aller-retour réseau de plus
 * avant le premier affichage (Lighthouse mobile, cahier §3.2).
 */
function preloadFirstScreen(): Plugin {
  return {
    name: 'carais:preload-first-screen',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return [];
        const files = new Set<string>();
        const visit = (fileName: string) => {
          const chunk = bundle[fileName];
          if (files.has(fileName) || chunk?.type !== 'chunk') return;
          files.add(fileName);
          chunk.imports.forEach(visit);
        };
        for (const chunk of Object.values(bundle)) {
          if (chunk.type === 'chunk' && chunk.facadeModuleId && FIRST_SCREEN.test(chunk.facadeModuleId)) {
            visit(chunk.fileName);
          }
        }
        return [...files]
          .filter((fileName) => !html.includes(fileName)) // entrée et préchargements déjà présents
          .map<HtmlTagDescriptor>((fileName) => ({
            tag: 'link',
            attrs: { rel: 'modulepreload', crossorigin: true, href: `/${fileName}` },
            injectTo: 'head',
          }));
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  // loadEnv : nécessaire pour lire VITE_API_PROXY_TARGET et VITE_APP_NAME dans ce fichier
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_API_PROXY_TARGET;
  const appName = env.VITE_APP_NAME || 'Carais';

  return {
    plugins: [
      react(),
      tailwindcss(),
      preloadFirstScreen(),
      // PWA (cahier §3.1) : seule la coquille est en cache, jamais les réponses de l'API
      VitePWA({
        registerType: 'prompt', // invite « Nouvelle version » (app/layouts/UpdatePrompt)
        injectRegister: false, // enregistrement par useRegisterSW
        includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
        manifest: {
          name: appName,
          short_name: appName,
          description: `${appName} : clients, ventes, stock, achats et recouvrement.`,
          lang: 'fr',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          // Couleurs du logo (ADR 0002) : ink et canvas de src/index.css
          theme_color: '#0D2E43',
          background_color: '#F4F6F8',
          icons: [
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: '/index.html',
          // Proxy de développement ou même domaine : les appels /api ne passent jamais par la coquille
          navigateFallbackDenylist: [/^\/api\//],
          // Aucun runtimeCaching : les données restent toujours chargées en ligne (CLAUDE.md)
          cleanupOutdatedCaches: true,
        },
        devOptions: { enabled: false },
      }),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      host: 'localhost',
      port: 5173,
      // Seule origine autorisée par le CORS de l'API : échouer plutôt que passer sur 5174
      strictPort: true,
      proxy: proxyTarget
        ? {
            '/api': {
              target: proxyTarget,
              changeOrigin: true,
              cookieDomainRewrite: 'localhost',
            },
          }
        : undefined,
    },
    // Dépendances des écrans chargés à la demande : pré-optimisées pour éviter un rechargement en dev
    optimizeDeps: {
      include: [
        '@radix-ui/react-dialog',
        '@radix-ui/react-dropdown-menu',
        '@radix-ui/react-tabs',
        'sonner',
        'react-hook-form',
        '@hookform/resolvers/zod',
        'zod',
      ],
    },
    preview: { host: 'localhost', port: 4173, strictPort: true },
    test: {
      environment: 'node', // tests de composants : en-tête // @vitest-environment jsdom
      // Un worker neuf par fichier (vi.mock du client API) : les threads démarrent bien plus vite que les processus
      // sous Windows
      pool: 'threads',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
    },
  };
});
