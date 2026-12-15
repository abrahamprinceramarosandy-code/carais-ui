import { expect, test } from './support/test';

// PWA (cahier §3.1) : installable, coquille en cache, données toujours chargées en ligne
test.use({ serviceWorkers: 'allow' });
test.skip(({ isMobile }) => isMobile, 'indépendant de la largeur');

interface ManifestIcon {
  sizes: string;
  purpose?: string;
}

test('manifeste installable : nom, couleurs du logo, icônes 192 et 512 + maskable', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const response = await request.get(href ?? '');
  expect(response.ok()).toBe(true);
  const manifest = (await response.json()) as Record<string, unknown> & { icons: ManifestIcon[] };
  expect(manifest).toMatchObject({
    name: 'Carais',
    lang: 'fr',
    display: 'standalone',
    start_url: '/',
    theme_color: '#0D2E43',
    background_color: '#F4F6F8',
  });
  expect(manifest.icons.map((icon) => `${icon.sizes} ${icon.purpose ?? 'any'}`)).toEqual([
    '192x192 any',
    '512x512 any',
    '512x512 maskable',
  ]);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/apple-touch-icon-180x180.png',
  );
});

test('hors connexion : la coquille s’ouvre depuis le cache, aucune réponse de l’API n’y est', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await expect(page.locator('aside')).toBeVisible();
  // Premier passage : le service worker s'installe ; il contrôle la page après un rechargement
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const entry of await cache.keys()) urls.push(entry.url);
    }
    return urls;
  });
  expect(cached.length).toBeGreaterThan(50);
  expect(cached.filter((url) => url.includes('/api/'))).toEqual([]);

  // Un écran jamais ouvert : servi par la coquille en cache, avec le bandeau hors connexion
  await context.setOffline(true);
  await page.goto('/stock/inventaires');
  await expect(page.getByText(/Pas de connexion internet/)).toBeVisible();
});
