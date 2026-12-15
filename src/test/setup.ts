import { afterEach, vi } from 'vitest';
import { i18n } from '@/shared/i18n';
import { resources } from '@/shared/i18n/resources';

// Tous les textes d'emblée (l'application charge ceux des modules avec la coquille)
for (const [namespace, bundle] of Object.entries(resources.fr)) {
  i18n.addResourceBundle('fr', namespace, bundle, true, true);
}

// Tests de composants (jsdom) seulement : les tests de fonctions pures ne chargent ni React DOM ni Testing Library
if (typeof window !== 'undefined') {
  await import('@testing-library/jest-dom/vitest');
  const { cleanup } = await import('@testing-library/react');
  afterEach(() => {
    cleanup();
  });

  // jsdom n'implémente pas le défilement : on simule les API utilisées par les composants
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
  // Menus Radix (DropdownMenu) : mesure de taille et capture du pointeur
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  Element.prototype.releasePointerCapture = vi.fn();
  window.ResizeObserver = class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
}
