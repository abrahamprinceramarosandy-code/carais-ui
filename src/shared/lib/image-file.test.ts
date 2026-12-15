import { describe, expect, it } from 'vitest';
import { checkImageFile, IMAGE_MAX_BYTES } from './image-file';

describe('checkImageFile', () => {
  it('accepte un PNG ou un JPEG de 2 Mo au plus', () => {
    expect(checkImageFile({ type: 'image/png', size: 20_000 })).toBeNull();
    expect(checkImageFile({ type: 'image/jpeg', size: IMAGE_MAX_BYTES })).toBeNull();
  });

  it('refuse un autre format, puis un fichier trop lourd', () => {
    expect(checkImageFile({ type: 'image/webp', size: 1_000 })).toBe('format');
    expect(checkImageFile({ type: 'image/svg+xml', size: 1_000 })).toBe('format');
    expect(checkImageFile({ type: 'image/png', size: IMAGE_MAX_BYTES + 1 })).toBe('size');
    expect(checkImageFile({ type: 'image/png', size: 600_000 }, 500 * 1024)).toBe('size');
  });
});
