import { describe, expect, it } from 'vitest';
import { resolveApiAssetUrl } from './asset-url';

describe('resolveApiAssetUrl', () => {
  it('résout un chemin relatif sur l’origine de l’API', () => {
    expect(resolveApiAssetUrl('/api/v1/company/logo?v=12', 'https://carais-api.onrender.com')).toBe(
      'https://carais-api.onrender.com/api/v1/company/logo?v=12',
    );
    expect(resolveApiAssetUrl('/api/v1/company/logo', 'https://api.exemple.mg/')).toBe(
      'https://api.exemple.mg/api/v1/company/logo',
    );
  });

  it('garde un chemin relatif quand l’API est sur la même origine (proxy)', () => {
    expect(resolveApiAssetUrl('/api/v1/company/logo', '')).toBe('/api/v1/company/logo');
  });

  it('garde une adresse complète', () => {
    expect(resolveApiAssetUrl('https://cdn.exemple.mg/logo.png', 'https://api.exemple.mg')).toBe(
      'https://cdn.exemple.mg/logo.png',
    );
  });
});
