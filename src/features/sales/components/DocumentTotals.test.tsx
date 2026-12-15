// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render-app';
import { DocumentLinesTable } from './DocumentLinesTable';
import { DocumentTotals } from './DocumentTotals';

const line = {
  id: 'l1',
  position: 1,
  productId: 'p1',
  description: 'Ciment 50 kg',
  quantity: 2,
  unitLabel: 'Sac',
  unitPrice: 36500,
  discountType: null,
  discountValue: null,
  vatRate: 0,
  lineSubtotal: 73000,
  lineVat: 0,
  lineTotal: 73000,
};

function setup(vatApplicable: boolean) {
  renderApp(
    <>
      <DocumentLinesTable lines={[line]} showVat={vatApplicable} />
      <DocumentTotals
        subtotal={73000}
        discountAmount={0}
        vatAmount={vatApplicable ? 14600 : 0}
        total={vatApplicable ? 87600 : 73000}
        vatApplicable={vatApplicable}
      />
    </>,
    { path: '/', url: '/' },
  );
}

describe('libellés des montants selon la TVA (comme les PDF de l’API)', () => {
  it('entreprise non assujettie : « Sous-total », « Total », « Prix unitaire », sans HT ni TTC', () => {
    setup(false);
    expect(screen.getByText('Sous-total')).toBeInTheDocument();
    // Colonne des lignes et total du document
    expect(screen.getAllByText('Total')).toHaveLength(2);
    expect(screen.getByRole('columnheader', { name: 'Prix unitaire' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Total' })).toBeInTheDocument();
    expect(screen.getByText('Non applicable')).toBeInTheDocument();
    expect(screen.queryByText(/\b(HT|TTC)\b/)).not.toBeInTheDocument();
  });

  it('document avec TVA : « Sous-total HT », « Total TTC », « Prix unitaire HT », « Total HT »', () => {
    setup(true);
    expect(screen.getByText('Sous-total HT')).toBeInTheDocument();
    expect(screen.getByText('Total TTC')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Prix unitaire HT' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Total HT' })).toBeInTheDocument();
  });
});
