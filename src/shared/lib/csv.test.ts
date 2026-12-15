import { describe, expect, it } from 'vitest';
import { csvAmount, type CsvColumn, toCsv } from './csv';

interface Row {
  name: string;
  amount: number | null;
  quantity: number;
}

const columns: CsvColumn<Row>[] = [
  { header: 'Nom', value: (row) => row.name },
  { header: 'Montant', value: (row) => csvAmount(row.amount, 0) },
  { header: 'Quantité', value: (row) => row.quantity },
];

describe('toCsv', () => {
  it('BOM, « ; » entre les colonnes, fins de ligne Windows, décimales à la virgule', () => {
    expect(toCsv(columns, [{ name: 'Épicerie Soa', amount: 1250000, quantity: 2.5 }])).toBe(
      '﻿Nom;Montant;Quantité\r\nÉpicerie Soa;1250000;2,5\r\n',
    );
  });

  it('entoure de guillemets une cellule avec « ; », guillemet ou retour à la ligne', () => {
    const csv = toCsv(columns, [{ name: 'Soa; "Chez Rabe"\nTana', amount: null, quantity: 1 }]);
    expect(csv).toContain('"Soa; ""Chez Rabe""\nTana";;1');
  });

  it('neutralise une formule, pas un montant négatif', () => {
    const csv = toCsv(columns, [
      { name: '=HYPERLINK("http://x")', amount: -1500, quantity: 1 },
      { name: '+261 34 12 345 67', amount: 0, quantity: 1 },
    ]);
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")";-1500;1`);
    expect(csv).toContain("'+261 34 12 345 67;0;1");
  });

  it('liste vide : seulement les en-têtes', () => {
    expect(toCsv(columns, [])).toBe('﻿Nom;Montant;Quantité\r\n');
  });
});

describe('csvAmount', () => {
  it('montant en plus petite unité, sans séparateur de milliers, calculé en entiers', () => {
    expect(csvAmount(1250000, 0)).toBe('1250000');
    expect(csvAmount(123456, 2)).toBe('1234,56');
    expect(csvAmount(5, 2)).toBe('0,05');
    expect(csvAmount(-123456, 2)).toBe('-1234,56');
  });

  it('montant masqué pour le rôle : cellule vide, jamais 0', () => {
    expect(csvAmount(null, 0)).toBeNull();
    expect(toCsv([{ header: 'Prix', value: () => csvAmount(null, 0) }], [{}])).toBe('﻿Prix\r\n\r\n');
  });
});
