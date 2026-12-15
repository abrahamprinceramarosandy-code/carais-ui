// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isHttpsUrl, openPendingWindow } from './external-link';

describe('isHttpsUrl', () => {
  it('accepte un lien https', () => {
    expect(isHttpsUrl('https://wa.me/261341234567?text=Bonjour')).toBe(true);
  });

  it('refuse les autres protocoles, les chemins et les valeurs vides', () => {
    expect(isHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isHttpsUrl('data:text/html,<p>x</p>')).toBe(false);
    expect(isHttpsUrl('http://wa.me/261341234567')).toBe(false);
    expect(isHttpsUrl('/invitation?token=abc')).toBe(false);
    expect(isHttpsUrl('')).toBe(false);
    expect(isHttpsUrl(null)).toBe(false);
  });
});

describe('openPendingWindow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('coupe le lien vers la page qui l’a ouverte', () => {
    const target = { opener: window, location: { href: '' } };
    const open = vi.spyOn(window, 'open').mockReturnValue(target as unknown as Window);

    expect(openPendingWindow()).toBe(target);
    expect(open).toHaveBeenCalledWith('', '_blank');
    expect(target.opener).toBeNull();
  });

  it('fenêtre bloquée : renvoie null', () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    expect(openPendingWindow()).toBeNull();
  });
});
