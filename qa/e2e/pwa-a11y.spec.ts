/**
 * Phase 6 (PWA) et phase 8 (clavier, focus, cibles tactiles).
 * PWA : build de production servi avec proxy de l'API sur QA_BUILD_URL (défaut http://localhost:4180), voir README.
 */
import { writeFileSync } from 'node:fs';
import { evidence, expect, settle, test } from './support';

const BUILD = process.env.QA_BUILD_URL ?? 'http://localhost:4180';

test.describe('PWA (build de production)', () => {
  test.use({ serviceWorkers: 'allow', storageState: { cookies: [], origins: [] } });

  test('manifeste, icônes 192/512, service worker, installable, coquille hors connexion, aucun appel API en cache', async ({
    page,
    context,
  }) => {
    const manifestRes = await page.request.get(`${BUILD}/manifest.webmanifest`);
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      name: string;
      display: string;
      start_url: string;
      icons: { sizes: string; purpose?: string }[];
    };
    const sizes = manifest.icons.map((i) => i.sizes);
    expect(manifest.name).toBe('Carais');
    expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(manifest.display).toBe('standalone');
    await page.goto(`${BUILD}/connexion`);
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null || navigator.serviceWorker.ready,
      null,
      {
        timeout: 60_000,
      },
    );
    await page.evaluate(async () => navigator.serviceWorker.ready);
    const cdp = await context.newCDPSession(page);
    const install = (await cdp.send('Page.getInstallabilityErrors')) as { installabilityErrors: unknown[] };
    await page.reload();
    await settle(page);
    const cached = await page.evaluate(async () => {
      const keys = await caches.keys();
      const urls: string[] = [];
      for (const k of keys) for (const r of await (await caches.open(k)).keys()) urls.push(r.url);
      return urls;
    });
    await context.setOffline(true);
    await page.reload();
    await page.waitForTimeout(2000);
    const offlineText = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await page.screenshot({ path: evidence('phase6', 'pwa-offline-shell.png') });
    await context.setOffline(false);
    writeFileSync(
      evidence('phase6', 'pwa.json'),
      JSON.stringify(
        {
          manifest,
          installability: install.installabilityErrors,
          cachedCount: cached.length,
          apiCached: cached.filter((u) => u.includes('/api/')),
          offlineText: offlineText.slice(0, 300),
        },
        null,
        1,
      ),
    );
    expect(install.installabilityErrors).toEqual([]);
    expect(cached.filter((u) => u.includes('/api/'))).toEqual([]);
    expect(offlineText).toContain('Se connecter');
  });
});

test.describe('Clavier et focus', () => {
  test('connexion au clavier : ordre logique, focus visible', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await ctx.newPage();
    await page.goto('/connexion');
    await settle(page);
    const order: string[] = [];
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press('Tab');
      order.push(
        await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el) return 'aucun';
          const s = getComputedStyle(el);
          // Champs : le halo est porté par le conteneur (focus-within)
          const parent = el.parentElement ? getComputedStyle(el.parentElement) : s;
          const visible = s.outlineStyle !== 'none' || s.boxShadow !== 'none' || el.tagName === 'INPUT' || parent.boxShadow !== 'none';
          const labelled = el.id ? document.querySelector(`label[for="${el.id}"]`) : null;
          const name: string = el.getAttribute('aria-label') ?? (labelled?.textContent ?? el.textContent).trim();
          return `${el.tagName.toLowerCase()}:${name.slice(0, 30)}${visible ? '' : ' [focus invisible]'}`;
        }),
      );
    }
    await page.screenshot({ path: evidence('phase8', 'login-keyboard-focus.png') });
    test.info().annotations.push({ type: 'ordre de tabulation', description: order.join(' → ') });
    expect(order.join(' ')).not.toContain('[focus invisible]');
    expect(order[0]).toMatch(/Numéro de téléphone ou e-mail/);
    await ctx.close();
  });

  test('fenêtre modale : focus piégé, Échap ferme et rend le focus au déclencheur', async ({ page }) => {
    await page.goto('/parametres/equipe');
    await settle(page);
    const trigger = page.getByRole('button', { name: 'Inviter une personne' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    let escaped = 0;
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press('Tab');
      if (!(await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')))))
        escaped++;
    }
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    const back = await page.evaluate(() => document.activeElement?.textContent.trim());
    expect(escaped, 'focus sorti de la fenêtre').toBe(0);
    expect(back).toBe('Inviter une personne');
  });
});

test.describe('Cibles tactiles (390 px)', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('éléments interactifs de moins de 44 × 44 px', async ({ page }) => {
    const report: Record<string, string[]> = {};
    for (const path of [
      '/',
      '/clients',
      '/stock',
      '/ventes/factures',
      '/a-encaisser',
      '/ventes/devis/nouveau',
      `/clients/01a18697-26e2-7082-ab9a-7a908e69ab01`,
    ]) {
      await page.goto(path);
      await settle(page);
      report[path] = await page.evaluate(() => {
        const out: string[] = [];
        const els = document.querySelectorAll<HTMLElement>(
          'a[href], button, input:not([type=hidden]), select, textarea, [role="button"], [role="tab"], label:has(input[type=radio]), label:has(input[type=checkbox])',
        );
        for (const el of Array.from(els)) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const s = getComputedStyle(el);
          if (s.visibility === 'hidden' || el.closest('[aria-hidden="true"]')) continue;
          if (
            el instanceof HTMLInputElement &&
            (el.type === 'radio' || el.type === 'checkbox') &&
            s.position === 'absolute'
          )
            continue;
          // lien dans une phrase : exception WCAG 2.5.8 (inline)
          if (el.tagName === 'A' && s.display === 'inline') continue;
          if (r.width < 44 || r.height < 44) {
            const name = (el.getAttribute('aria-label') ?? el.textContent)
              .trim()
              .replace(/\s+/g, ' ')
              .slice(0, 30);
            out.push(
              `${el.tagName.toLowerCase()} «${name}» ${String(Math.round(r.width))}×${String(Math.round(r.height))}`,
            );
          }
        }
        return out;
      });
      await page.screenshot({
        path: evidence('phase8', `touch-${path.replace(/[^a-z0-9]+/gi, '_').slice(0, 30) || 'root'}.png`),
      });
    }
    writeFileSync(evidence('phase8', 'touch-targets-390.json'), JSON.stringify(report, null, 1));
    const total = Object.values(report).reduce((n, l) => n + l.length, 0);
    test.info().annotations.push({ type: 'cibles < 44 px', description: String(total) });
    expect.soft(total).toBe(0);
  });
});
