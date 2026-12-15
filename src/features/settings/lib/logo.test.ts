import { describe, expect, it } from 'vitest';
import { checkLogoFile, LOGO_MAX_BYTES } from './logo';

describe('checkLogoFile', () => {
  it('accepte un PNG ou un JPEG de 2 Mo au plus', () => {
    expect(checkLogoFile({ type: 'image/png', size: 20_000 })).toBeNull();
    // 1,6 Mo : sous la limite de 2 Mo
    expect(checkLogoFile({ type: 'image/png', size: 1_686_616 })).toBeNull();
    expect(checkLogoFile({ type: 'image/jpeg', size: LOGO_MAX_BYTES })).toBeNull();
  });

  it('refuse un autre format, puis un fichier trop lourd', () => {
    expect(checkLogoFile({ type: 'image/svg+xml', size: 1_000 })).toBe('format');
    expect(checkLogoFile({ type: 'application/pdf', size: 1_000 })).toBe('format');
    expect(checkLogoFile({ type: 'image/png', size: LOGO_MAX_BYTES + 1 })).toBe('size');
  });
});
