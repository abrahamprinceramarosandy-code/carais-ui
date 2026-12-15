import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate } from '@/shared/lib/format/date';
import { Card } from '@/shared/ui/Card';
import { PriceBars } from '@/shared/ui/PriceBars';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useProductPriceHistory } from '../api/queries';
import { lastPrice, recentPrices } from '../lib/price-history';

interface PriceHistoryCardProps {
  productId: string;
  product: string;
  /** Meilleure offre reçue, en dernière barre. */
  offer: number | null;
}

/** Derniers prix payés pour le produit, comparés à la meilleure offre. */
export function PriceHistoryCard({ productId, product, offer }: PriceHistoryCardProps) {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  const history = useProductPriceHistory(productId);
  if (history.isPending) return <Skeleton className="h-44 w-full rounded-card" />;
  const prices = recentPrices(history.data?.items ?? []);
  return (
    <Card className="flex flex-col gap-4 p-5">
      <h2 className="text-md font-semibold text-text">{t('comparison.history', { product })}</h2>
      {prices.length === 0 && offer === null ? (
        <p className="text-sm text-text-secondary">{t('comparison.historyEmpty')}</p>
      ) : (
        <PriceBars
          caption={t('comparison.historyCaption', { product })}
          format={(value) => money.format(value)}
          bars={[
            ...prices.map((price) => ({
              id: price.id,
              label: formatDate(price.priceDate),
              value: price.unitPrice,
            })),
            ...(offer !== null
              ? [{ id: 'offer', label: t('comparison.currentOffer'), value: offer, highlight: true }]
              : []),
          ]}
        />
      )}
    </Card>
  );
}

/** « · Dernier prix payé : 34 900 Ar (20/08/2026) », à la suite du sous-titre. */
export function LastPaidPrice({ productId }: { productId: string }) {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  const history = useProductPriceHistory(productId);
  const last = lastPrice(history.data?.items ?? []);
  if (!last) return null;
  return (
    <span>
      {' · '}
      {t('priceRequests.detail.lastPrice', { price: money.format(last.unitPrice) })} (
      {formatDate(last.priceDate)})
    </span>
  );
}
