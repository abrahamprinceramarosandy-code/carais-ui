import '@/shared/i18n';
import '@/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { sessionQuery } from '@/shared/auth/session';
import { AppProviders } from './providers';
import { queryClient } from './query-client';
import { router } from './router';

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable dans index.html');

// Session demandée dès le démarrage, en même temps que l'écran (route lazy) : sinon la garde de route ne la demande
// qu'une fois l'écran chargé, et les deux attentes s'enchaînent (premier affichage plus lent)
// (une erreur est affichée par la garde de route, qui relit la même requête)
queryClient.query(sessionQuery).catch(() => undefined);

createRoot(container).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
