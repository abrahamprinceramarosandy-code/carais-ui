// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import type { Product } from '../api/types';
import { ProductPhotoField } from './ProductPhotoField';

const { post, del } = vi.hoisted(() => ({ post: vi.fn(), del: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { POST: post, DELETE: del } }));

const product = (photoUrl: string | null): Product => ({
  id: 'p1',
  reference: 'CIM-50',
  name: 'Ciment 50 kg',
  unit: { id: 'u1', name: 'Sac', allowDecimals: false },
  purchasePrice: 30000,
  salePrice: 36000,
  alertThreshold: 10,
  stockQuantity: 40,
  stockStatus: 'IN_STOCK',
  stockValue: 1_200_000,
  photoUrl,
  lastSaleDate: null,
  isDormant: false,
  isActive: true,
  createdAt: '2026-10-17T08:00:00Z',
  updatedAt: '2026-10-17T08:00:00Z',
});

function setup(photoUrl: string | null) {
  return renderApp(<ProductPhotoField product={product(photoUrl)} />, { path: '/', url: '/' });
}

const file = (name: string, type: string, size: number) => new File([new Uint8Array(size)], name, { type });

describe('ProductPhotoField', () => {
  beforeEach(() => {
    post.mockReset();
    del.mockReset();
  });

  it('envoie la photo en multipart (champ « file »)', async () => {
    post.mockResolvedValueOnce(apiOk(product('/api/v1/products/p1/photo?v=1')));
    const { user, container } = setup(null);

    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    expect(input?.accept).toBe('image/png,image/jpeg');
    await user.click(screen.getByRole('button', { name: 'Ajouter une photo' }));
    if (input) await user.upload(input, file('ciment.png', 'image/png', 2_000));

    expect(post).toHaveBeenCalledTimes(1);
    const [path, options] = post.mock.calls[0] as [
      string,
      { params: unknown; bodySerializer: () => FormData },
    ];
    expect(path).toBe('/api/v1/products/{id}/photo');
    expect(options.params).toEqual({ path: { id: 'p1' } });
    expect(options.bodySerializer().get('file')).toBeInstanceOf(File);
  });

  it('refuse un fichier de plus de 2 Mo sans rien envoyer', async () => {
    const { user, container } = setup(null);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (input) await user.upload(input, file('lourde.jpg', 'image/jpeg', 2 * 1024 * 1024 + 1));

    expect(post).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Photo trop lourde');
  });

  it('retire la photo après confirmation', async () => {
    del.mockResolvedValueOnce(apiOk(product(null)));
    const { user } = setup('/api/v1/products/p1/photo?v=1');

    expect(screen.getByRole('img', { name: 'Photo de Ciment 50 kg' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retirer' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Retirer la photo' }));

    expect(del).toHaveBeenCalledWith('/api/v1/products/{id}/photo', { params: { path: { id: 'p1' } } });
  });
});
