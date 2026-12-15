// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router';
import { expect, it } from 'vitest';
import { lazyPage } from './lazy-page';

it('affiche la page d’erreur (pas une page blanche) si le fichier de la page ne se charge pas', async () => {
  const router = createMemoryRouter([
    {
      element: <Outlet />,
      errorElement: <p>Page d’erreur</p>,
      children: [
        { path: '/', element: <Link to="/fiche">Ouvrir</Link> },
        {
          path: '/fiche',
          lazy: lazyPage(() => Promise.reject(new TypeError('Failed to fetch dynamically imported module'))),
        },
      ],
    },
  ]);
  render(<RouterProvider router={router} />);

  await userEvent.click(screen.getByRole('link', { name: 'Ouvrir' }));

  expect(await screen.findByText('Page d’erreur')).toBeInTheDocument();
});
