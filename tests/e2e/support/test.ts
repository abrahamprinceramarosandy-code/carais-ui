import { test as base, expect } from '@playwright/test';
import type { components } from '../../../src/shared/api/schema';
import { FakeApi } from './fake-api';

type S = components['schemas'];

interface Fixtures {
  /** API simulée, session ouverte (sauf `signedIn: false` via test.use). */
  api: FakeApi;
  signedIn: boolean;
  role: S['UserRole'];
}

export const test = base.extend<Fixtures>({
  signedIn: [true, { option: true }],
  role: ['ADMIN', { option: true }],
  api: [
    async ({ page, signedIn, role }, use) => {
      const api = new FakeApi({ signedIn, role });
      await api.install(page);
      await use(api);
      // Une route non simulée = un écran qui appelle l'API autrement que prévu
      expect(api.unhandled, 'routes de l’API non simulées').toEqual([]);
    },
    // Toujours installée : aucun test ne doit atteindre l'API réelle
    { auto: true },
  ],
});

export { expect };
