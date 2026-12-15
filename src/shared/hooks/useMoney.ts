import { useCallback } from 'react';
import { useCurrentUser } from '@/shared/auth/session';
import { currencySuffix, formatAmount, formatMoney, formatMoneyCompact } from '@/shared/lib/format/money';

/**
 * Formatage des montants avec la devise de l'entreprise (GET /auth/me) :
 * currencyDecimals et suffixe (« Ar » pour MGA). Un prix null s'affiche « — », jamais 0.
 */
export function useMoney() {
  const { company } = useCurrentUser();
  const decimals = company.currencyDecimals;
  const suffix = currencySuffix(company.currency);

  const format = useCallback(
    (minor: number | null | undefined) => (minor == null ? '—' : formatMoney(minor, decimals, suffix)),
    [decimals, suffix],
  );

  /** Montant sans la devise (affichée à part en plus petit). */
  const amount = useCallback((minor: number) => formatAmount(minor, decimals), [decimals]);
  /** « 18,4 M Ar » : axe de graphique, carte étroite. */
  const compact = useCallback(
    (minor: number) => formatMoneyCompact(minor, decimals, suffix),
    [decimals, suffix],
  );

  return { format, amount, compact, decimals, suffix };
}
