// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NoBreakNumbers } from './NoBreakNumbers';

describe('NoBreakNumbers', () => {
  it('garde le numéro de document sur une ligne, sans changer le texte du titre', () => {
    render(
      <h1>
        <NoBreakNumbers text="Bon de commande BC-2026-0001" />
      </h1>,
    );
    expect(screen.getByRole('heading', { name: 'Bon de commande BC-2026-0001' })).toBeInTheDocument();
    expect(screen.getByText('BC-2026-0001')).toHaveClass('whitespace-nowrap');
  });

  it('laisse les mots sans chiffre (« Rendez-vous ») et les titres sans numéro tels quels', () => {
    const { container } = render(<NoBreakNumbers text="Rendez-vous du jour" />);
    expect(container.querySelector('span')).toBeNull();
    expect(container).toHaveTextContent('Rendez-vous du jour');
  });
});
