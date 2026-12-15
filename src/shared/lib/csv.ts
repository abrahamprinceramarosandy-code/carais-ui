/**
 * Fichier CSV pour Excel en français : « ; » entre les colonnes (la virgule sert aux décimales), BOM UTF-8 pour les
 * accents, fins de ligne Windows.
 */
export type CsvCell = string | number | null | undefined;

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => CsvCell;
}

const SEPARATOR = ';';
const BOM = '﻿';
/** Montant ou quantité déjà écrits (« -1500 », « 2,5 ») : jamais pris pour une formule. */
const NUMERIC = /^-?\d+(,\d+)?$/;
/** Excel exécuterait une cellule qui commence ainsi (injection de formule). */
const FORMULA_START = /^[=+\-@\t\r]/;

function escapeCell(cell: CsvCell): string {
  if (cell == null) return '';
  let text = typeof cell === 'number' ? String(cell).replace('.', ',') : cell;
  if (FORMULA_START.test(text) && !NUMERIC.test(text)) text = `'${text}`;
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv<T>(columns: readonly CsvColumn<T>[], rows: readonly T[]): string {
  const lines = [
    columns.map((column) => escapeCell(column.header)),
    ...rows.map((row) => columns.map((column) => escapeCell(column.value(row)))),
  ];
  return `${BOM}${lines.map((cells) => cells.join(SEPARATOR)).join('\r\n')}\r\n`;
}

/**
 * Montant en plus petite unité → nombre lisible par Excel, sans séparateur de milliers : 1250000 → « 1250000 »,
 * 123456 (2 décimales) → « 1234,56 ». Calcul en entiers. null (montant masqué pour le rôle) → cellule vide.
 */
export function csvAmount(minor: number | null | undefined, decimals: number): CsvCell {
  if (minor == null) return null;
  if (decimals === 0) return String(minor);
  const digits = String(Math.abs(minor)).padStart(decimals + 1, '0');
  return `${minor < 0 ? '-' : ''}${digits.slice(0, -decimals)},${digits.slice(-decimals)}`;
}
