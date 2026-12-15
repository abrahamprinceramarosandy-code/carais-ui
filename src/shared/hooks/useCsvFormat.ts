import { useTranslation } from 'react-i18next';
import { type CsvCell, csvAmount } from '@/shared/lib/csv';
import { formatDate } from '@/shared/lib/format/date';
import { formatPhoneNational } from '@/shared/lib/format/phone';
import type { StatusKey } from '@/shared/ui/status/status-map';
import { useMoney } from './useMoney';

/** Cellules d'un export CSV, avec la devise de l'entreprise : les colonnes de chaque liste les assemblent. */
export function useCsvFormat() {
  const { t } = useTranslation();
  const money = useMoney();
  return {
    /** « Total (Ar) » : la cellule ne porte que le nombre. */
    amountHeader: (label: string) => `${label} (${money.suffix})`,
    amount: (minor: number | null | undefined): CsvCell => csvAmount(minor, money.decimals),
    date: (value: string | null | undefined): CsvCell => (value ? formatDate(value) : null),
    phone: (value: string | null | undefined): CsvCell => (value ? formatPhoneNational(value) : null),
    status: (status: StatusKey): CsvCell => t(`statuses.${status}`),
  };
}
