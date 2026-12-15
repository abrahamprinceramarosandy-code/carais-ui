/**
 * Balayage de tous les écrans × rôles × largeurs (phases 4.2 a/b, 5 responsive, 8 axe).
 * Pour chaque écran : accès attendu selon le cahier §2.1, page affichée, débordement horizontal,
 * erreurs console, violations axe, capture. Résultat brut : qa/evidence/phase4/crawl/<rôle>-<largeur>.json
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { request as pwRequest } from '@playwright/test';
import {
  API,
  evidence,
  expect,
  horizontalOverflow,
  QA,
  type QaRole,
  settle,
  stateFile,
  test,
} from './support';

type Access = 'ok' | 'deny' | 'info';
// Ordre : admin, commercial, magasinier, gestionnaire (cahier §2.1)
interface RouteCase {
  path: string;
  expect: [Access, Access, Access, Access];
}

const ROLE_INDEX: Partial<Record<QaRole, number>> = { admin: 0, 'sales-a': 1, warehouse: 2, manager: 3 };

async function firstId(ctx: Awaited<ReturnType<typeof pwRequest.newContext>>, path: string) {
  const res = await ctx.get(`${API}${path}${path.includes('?') ? '&' : '?'}pageSize=1`);
  const body = (await res.json()) as { items?: { id: string }[] };
  return body.items?.[0]?.id ?? 'missing';
}

let routes: RouteCase[] = [];

test.beforeAll(async () => {
  const ctx = await pwRequest.newContext({ storageState: stateFile('admin') });
  const quote = await firstId(ctx, '/quotes');
  const order = await firstId(ctx, '/sales-orders');
  const dn = await firstId(ctx, '/delivery-notes');
  const inv = await firstId(ctx, '/inventories');
  const po = await firstId(ctx, '/purchase-orders');
  const gr = await firstId(ctx, '/goods-receipts');
  await ctx.dispose();
  routes = [
    { path: '/', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: '/ventes/devis', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: '/ventes/devis/nouveau', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: `/ventes/devis/${quote}`, expect: ['ok', 'info', 'deny', 'ok'] },
    { path: '/ventes/commandes', expect: ['ok', 'ok', 'info', 'ok'] },
    { path: '/ventes/commandes/nouvelle', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: `/ventes/commandes/${order}`, expect: ['ok', 'info', 'info', 'ok'] },
    { path: '/ventes/livraisons', expect: ['ok', 'ok', 'ok', 'ok'] },
    { path: `/ventes/livraisons/${dn}`, expect: ['ok', 'info', 'ok', 'ok'] },
    { path: '/ventes/factures', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: '/ventes/factures/nouvelle', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: `/ventes/factures/${QA.invoiceF0024}`, expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: `/ventes/factures/${QA.invoiceF0024}/encaisser`, expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: '/ventes/paiements', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: '/ventes/encaisser', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: '/a-encaisser', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: '/clients', expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: '/clients/nouveau', expect: ['ok', 'ok', 'deny', 'deny'] },
    { path: `/clients/${QA.customerA01}`, expect: ['ok', 'ok', 'deny', 'ok'] },
    { path: `/clients/${QA.customerA01}/modifier`, expect: ['ok', 'ok', 'deny', 'deny'] },
    { path: '/stock', expect: ['ok', 'ok', 'ok', 'ok'] },
    { path: '/stock/produits/nouveau', expect: ['ok', 'deny', 'ok', 'deny'] },
    { path: `/stock/produits/${QA.productP05}`, expect: ['ok', 'ok', 'ok', 'ok'] },
    { path: `/stock/produits/${QA.productP05}/modifier`, expect: ['ok', 'deny', 'ok', 'deny'] },
    { path: '/stock/mouvements', expect: ['ok', 'ok', 'ok', 'ok'] },
    { path: '/stock/inventaires', expect: ['ok', 'ok', 'ok', 'ok'] },
    { path: `/stock/inventaires/${inv}`, expect: ['ok', 'ok', 'ok', 'ok'] },
    { path: '/achats', expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: '/achats/demandes-de-prix', expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: '/achats/demandes-de-prix/nouvelle', expect: ['ok', 'deny', 'deny', 'ok'] },
    { path: `/achats/demandes-de-prix/${QA.priceRequest}`, expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: `/achats/demandes-de-prix/${QA.priceRequest}/comparer`, expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: '/achats/bons-de-commande', expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: '/achats/bons-de-commande/nouveau', expect: ['ok', 'deny', 'deny', 'ok'] },
    { path: `/achats/bons-de-commande/${po}`, expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: '/achats/receptions', expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: `/achats/receptions/${gr}`, expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: '/achats/fournisseurs', expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: `/achats/fournisseurs/${QA.supplierAlpha}`, expect: ['ok', 'deny', 'ok', 'ok'] },
    { path: '/parametres/entreprise', expect: ['ok', 'deny', 'deny', 'deny'] },
    { path: '/parametres/factures', expect: ['ok', 'deny', 'deny', 'deny'] },
    { path: '/parametres/equipe', expect: ['ok', 'deny', 'deny', 'deny'] },
    { path: '/parametres/conditions-de-paiement', expect: ['ok', 'deny', 'deny', 'deny'] },
    { path: '/parametres/categories-et-unites', expect: ['ok', 'deny', 'deny', 'deny'] },
    { path: '/parametres/relances', expect: ['ok', 'deny', 'deny', 'deny'] },
    { path: '/profil', expect: ['ok', 'ok', 'ok', 'ok'] },
    { path: '/page-qui-n-existe-pas', expect: ['info', 'info', 'info', 'info'] },
    { path: '/clients/01a00000-0000-7000-8000-000000000000', expect: ['info', 'info', 'deny', 'info'] },
  ];
});

const RUNS: { role: QaRole; width: number; height: number; axe: boolean; shots: boolean }[] = [
  { role: 'admin', width: 1440, height: 900, axe: true, shots: true },
  { role: 'admin', width: 768, height: 1024, axe: false, shots: true },
  { role: 'admin', width: 360, height: 740, axe: true, shots: true },
  { role: 'sales-a', width: 1440, height: 900, axe: false, shots: false },
  { role: 'sales-a', width: 390, height: 844, axe: true, shots: true },
  { role: 'warehouse', width: 1440, height: 900, axe: false, shots: false },
  { role: 'warehouse', width: 390, height: 844, axe: true, shots: true },
  { role: 'manager', width: 1440, height: 900, axe: true, shots: false },
];

for (const run of RUNS) {
  test.describe(`${run.role} @${run.width}`, () => {
    test.use({ role: run.role, viewport: { width: run.width, height: run.height } });

    test(`balayage des écrans ${run.role} ${run.width}px`, async ({ page }) => {
      test.setTimeout(45 * 60_000);
      const idx = ROLE_INDEX[run.role] ?? 0;
      const consoleErrors: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
      });
      page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message.slice(0, 300)}`));
      const dir = evidence('phase4', 'crawl', `${run.role}-${run.width}`);
      mkdirSync(dir, { recursive: true });
      const results = [];
      for (const route of routes) {
        consoleErrors.length = 0;
        await page.goto(route.path);
        await settle(page, 600);
        const pathname = new URL(page.url()).pathname;
        const h1 = (await page.locator('h1').allInnerTexts()).join(' / ');
        const forbidden = await page.getByRole('heading', { name: 'Accès réservé' }).isVisible();
        const notFoundPage = await page.getByRole('heading', { name: 'Page introuvable' }).isVisible();
        const bodyText = await page
          .locator('main')
          .innerText()
          .catch(() => '');
        const introuvable = /introuvable/i.test(bodyText);
        const errorState = await page.getByRole('button', { name: 'Réessayer' }).isVisible();
        const blank = bodyText.trim().length < 20;
        const { overflow, culprits } = await horizontalOverflow(page);
        let axe: { id: string; impact: string | null | undefined; nodes: number }[] = [];
        if (run.axe) {
          const res = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();
          axe = res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
        }
        const slug = route.path.replace(/[^a-z0-9]+/gi, '_').slice(0, 60) || 'root';
        if (run.shots) await page.screenshot({ path: `${dir}/${slug}.jpg`, type: 'jpeg', quality: 55 });
        const expected = route.expect[idx] ?? 'info';
        const denied = forbidden || (route.path === '/' && pathname !== '/');
        const verdict =
          expected === 'info'
            ? 'INFO'
            : (expected === 'deny') === denied && !(expected === 'ok' && (blank || errorState))
              ? 'OK'
              : 'ECART';
        results.push({
          path: route.path,
          expected,
          pathname,
          h1,
          forbidden,
          notFoundPage,
          introuvable,
          errorState,
          blank,
          overflow,
          culprits,
          consoleErrors: [...consoleErrors],
          axe,
          verdict,
        });
        expect.soft(verdict, `${run.role} ${route.path}`).not.toBe('ECART');
        expect.soft(overflow, `débordement horizontal ${route.path} @${run.width}`).toBeLessThanOrEqual(1);
      }
      writeFileSync(`${dir}.json`, JSON.stringify(results, null, 1));
    });
  });
}
