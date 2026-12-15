import { describe, expect, it } from 'vitest';
import { readDuplicates } from './duplicates';
import { ApiError } from './errors';

describe('readDuplicates', () => {
  it('garde les doublons lisibles et ignore les autres', () => {
    const error = new ApiError(409, 'Un client semblable existe déjà.', {}, [
      { id: 'c1', name: 'Épicerie Soa', phone: '+261341234567' },
      { id: 'c2', name: 'Sans tél.' },
      'x',
      null,
    ]);
    expect(readDuplicates(error)).toEqual([
      { id: 'c1', name: 'Épicerie Soa', phone: '+261341234567' },
      { id: 'c2', name: 'Sans tél.', phone: '' },
    ]);
  });
});
