/**
 * Phase 4.2 (a) et 5 : menus selon le rôle (cahier §2.1, §5.1). Barre latérale à 1440 px, barre basse et bouton « + »
 * à 390 px.
 */
import { writeFileSync } from 'node:fs';
import { evidence, expect, type QaRole, settle, test } from './support';

const SIDEBAR: Record<string, string[]> = {
  admin: ['Accueil', 'Ventes', 'À encaisser', 'Clients', 'Stock', 'Achats', 'Paramètres'],
  'sales-a': ['Accueil', 'Ventes', 'À encaisser', 'Clients', 'Stock'],
  warehouse: ['Ventes', 'Stock', 'Achats'],
  manager: ['Accueil', 'Ventes', 'À encaisser', 'Clients', 'Stock', 'Achats'],
};
const ALL = ['Accueil', 'Ventes', 'À encaisser', 'Clients', 'Stock', 'Achats', 'Paramètres'];
const QUICK: Record<string, string[]> = {
  admin: ['Nouveau devis', 'Nouvelle facture', 'Nouveau client', 'Encaisser'],
  'sales-a': ['Nouveau devis', 'Nouvelle facture', 'Nouveau client', 'Encaisser'],
  manager: ['Nouveau devis', 'Nouvelle facture', 'Encaisser'],
  warehouse: [],
};
const found: Record<string, unknown> = {};

for (const role of ['admin', 'sales-a', 'warehouse', 'manager'] as QaRole[]) {
  test.describe(role, () => {
    test.use({ role });

    test(`barre latérale ${role} (1440)`, async ({ page }) => {
      await page.goto('/profil');
      await settle(page);
      const sidebar = page.locator('aside').first();
      const present: string[] = [];
      for (const entry of ALL) {
        if ((await sidebar.getByRole('link', { name: entry, exact: true }).count()) > 0) present.push(entry);
      }
      found[`${role}-sidebar`] = present;
      expect.soft(present).toEqual(SIDEBAR[role]);
      const topbar = (await page.locator('header').first().innerText()).replace(/\s+/g, ' ');
      found[`${role}-topbar`] = topbar;
      await page.screenshot({ path: evidence('phase4', 'nav', `${role}-1440.png`) });
    });

    test(`barre basse et bouton « + » ${role} (390)`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/profil');
      await settle(page);
      const navs = page.getByRole('navigation');
      const texts: string[] = [];
      for (let i = 0; i < (await navs.count()); i++) {
        if (await navs.nth(i).isVisible()) texts.push((await navs.nth(i).innerText()).replace(/\s+/g, ' '));
      }
      found[`${role}-bottom`] = texts;
      const plus = page.getByRole('button', { name: /Créer|Nouveau|\+/ }).filter({ visible: true });
      const quick: string[] = [];
      const fab = page.locator('button[aria-haspopup], button[aria-expanded]').filter({ hasText: '' });
      found[`${role}-fabCandidates`] = await fab.count();
      if ((await plus.count()) > 0) {
        await plus.last().click();
        await page.waitForTimeout(600);
        const dialog = page.getByRole('dialog');
        if (await dialog.isVisible()) {
          for (const item of ['Nouveau devis', 'Nouvelle facture', 'Nouveau client', 'Encaisser']) {
            if ((await dialog.getByText(item, { exact: true }).count()) > 0) quick.push(item);
          }
          await page.screenshot({ path: evidence('phase4', 'nav', `${role}-390-quick-create.png`) });
          await page.keyboard.press('Escape');
        }
      }
      found[`${role}-quick`] = quick;
      expect.soft(quick).toEqual(QUICK[role]);
      await page.screenshot({ path: evidence('phase4', 'nav', `${role}-390.png`) });
    });
  });
}

test.afterAll(() => {
  writeFileSync(evidence('phase4', 'nav', 'menus.json'), JSON.stringify(found, null, 1));
});
