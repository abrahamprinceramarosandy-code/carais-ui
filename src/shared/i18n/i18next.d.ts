import 'i18next';
import type { defaultNS } from './index';
import type { resources } from './resources';

// Clés de traduction typées : une clé inexistante est une erreur de compilation
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: (typeof resources)['fr'];
    returnNull: false;
  }
}
