import '@/shared/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { createMemoryRouter, type RouteObject, RouterProvider } from 'react-router';
import { sessionKey } from '@/shared/auth/session';
import type { AuthUser, Role } from '@/shared/auth/types';

export function makeUser(role: Role = 'ADMIN'): AuthUser {
  return {
    id: 'u-admin',
    fullName: 'Admin Demo',
    email: null,
    phone: '+261340000001',
    role,
    sessionTimeoutMinutes: null,
    company: {
      id: 'c1',
      name: 'Entreprise Test',
      logoUrl: null,
      vatSubject: false,
      country: 'MG',
      currency: 'MGA',
      currencyDecimals: 0,
      plan: 'BUSINESS',
      modules: ['COLLECTION', 'PURCHASES'],
      allowedRoles: ['ADMIN', 'SALES', 'WAREHOUSE', 'MANAGER'],
    },
  };
}

interface RenderAppOptions {
  /** Route du composant testé (ex. « /clients/:id »). */
  path: string;
  /** URL de départ (ex. « /clients/c1 »). */
  url: string;
  role?: Role;
  /** Routes supplémentaires (pages cibles des navigations). */
  extraRoutes?: RouteObject[];
}

/** Rend une page avec routeur en mémoire, TanStack Query et une session connectée. */
export function renderApp(
  element: ReactElement,
  { path, url, role = 'ADMIN', extraRoutes = [] }: RenderAppOptions,
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: 0 } },
  });
  queryClient.setQueryData(sessionKey, { user: makeUser(role) });
  const router = createMemoryRouter([{ path, element }, ...extraRoutes], { initialEntries: [url] });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...view, router, queryClient, user: userEvent.setup() };
}

/** Réponse openapi-fetch simulée. */
export const apiOk = (data: unknown, status = 200) => ({ data, response: new Response(null, { status }) });
export const apiError = (status: number, error: unknown) => ({
  error,
  response: new Response(null, { status }),
});
