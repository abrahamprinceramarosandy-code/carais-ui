import { fileURLToPath } from 'node:url';
import { test as base, expect, type Page } from '@playwright/test';

export { expect };

export type QaRole = 'admin' | 'sales-a' | 'sales-b' | 'warehouse' | 'manager' | 'lock';

export const API = process.env.QA_API_URL ?? 'https://carais-api.onrender.com/api/v1';

export const stateFile = (role: QaRole) => fileURLToPath(new URL(`../.auth/${role}.json`, import.meta.url));

export const evidence = (...parts: string[]) =>
  fileURLToPath(new URL(`../evidence/${parts.join('/')}`, import.meta.url));

/** Identifiants des données QA créées le 29/10 (voir qa/data-log.md). */
export const QA = {
  customerA01: '01a18697-26e2-7082-ab9a-7a908e69ab01', // QA-Client 01, commercial A
  customerB13: '01a18697-3d11-726a-928c-ce8a665d75ae', // QA-Client 13, commercial B
  customerCommB: '01a18697-5949-7203-9967-b5275f168803',
  customerRetard: '01a18697-545f-771e-8753-c8662a370e3f',
  customerPlafond: '01a18697-52b0-735c-bf01-3099baac6f72',
  customerXss: '01a18697-57ae-767e-9e37-0587f38e11d3',
  customerApostrophe: '01a18697-4efb-744f-b3ba-1b3ed7342b30',
  productP05: '01a18696-fe29-7225-a301-8f5b124ca83a', // achat 5 000, vente 7 500
  productP02: '01a18696-f88e-765f-95f0-09b111f004ff',
  invoiceF0024: '01a18697-cb02-76ad-bb21-834650846b01', // QA-Client Plafond, 15 000 Ar
  invoiceF0023: '01a18697-c5c0-73cc-a3f3-aef2e6416351', // 91 jours de retard
  supplierAlpha: '01a18698-2194-75c8-9024-54526d5cd9e5',
  priceRequest: '01a18698-28f8-760c-8433-ca3bdc80c582', // DP-0009
  salesA: '01a18693-a83d-706c-b30a-0bcb8cc163c8',
  salesB: '01a18694-f1ec-732b-9f5b-fafbff40f34b',
};

/** Attend la fin des chargements : plus de squelette ni de bouton occupé. */
export async function settle(page: Page, ms = 400) {
  await page.waitForLoadState('domcontentloaded');
  await page
    .waitForFunction(() => document.querySelectorAll('[aria-busy="true"]').length === 0, null, {
      timeout: 60_000,
    })
    .catch(() => undefined);
  await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined);
  await page.waitForTimeout(ms);
}

export async function horizontalOverflow(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const overflow = doc.scrollWidth - window.innerWidth;
    const culprits: string[] = [];
    if (overflow > 1) {
      for (const el of Array.from(document.querySelectorAll('body *'))) {
        const r = el.getBoundingClientRect();
        if (r.right > window.innerWidth + 1 && r.width > 0 && getComputedStyle(el).position !== 'fixed') {
          const id =
            el.tagName.toLowerCase() + (el.textContent ? `«${el.textContent.trim().slice(0, 30)}»` : '');
          culprits.push(id);
          if (culprits.length > 4) break;
        }
      }
    }
    return { overflow, culprits };
  });
}

interface Fixtures {
  role: QaRole;
}

/** `test.use({ role: 'sales-a' })` ouvre le navigateur avec la session du rôle. */
export const test = base.extend<Fixtures>({
  role: ['admin', { option: true }],
  storageState: async ({ role }, provide) => {
    await provide(stateFile(role));
  },
});
