import { describe, expect, it, vi } from 'vitest';
import { collectPages } from './useCsvExport';

const pages = (total: number) =>
  vi.fn((page: number, pageSize: number) => {
    const start = (page - 1) * pageSize;
    const items = Array.from({ length: Math.max(0, Math.min(pageSize, total - start)) }, (_, i) => start + i);
    return Promise.resolve({ items, total });
  });

describe('collectPages', () => {
  it('relit toutes les pages par 100, puis s’arrête', async () => {
    const fetchPage = pages(250);
    const { rows, total } = await collectPages(fetchPage);
    expect(rows).toHaveLength(250);
    expect(total).toBe(250);
    expect(fetchPage.mock.calls).toEqual([
      [1, 100],
      [2, 100],
      [3, 100],
    ]);
  });

  it('liste vide : une seule requête', async () => {
    const fetchPage = pages(0);
    expect(await collectPages(fetchPage)).toEqual({ rows: [], total: 0 });
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it('au-delà du plafond : s’arrête et garde le total pour l’annoncer', async () => {
    const fetchPage = pages(1000);
    const { rows, total } = await collectPages(fetchPage, 250);
    expect(rows).toHaveLength(250);
    expect(total).toBe(1000);
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it('une page en erreur fait échouer l’export', async () => {
    const fetchPage = vi.fn(() => Promise.reject(new Error('réseau')));
    await expect(collectPages(fetchPage)).rejects.toThrow('réseau');
  });
});
