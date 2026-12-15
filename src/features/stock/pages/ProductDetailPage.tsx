import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { BackLink } from '@/shared/ui/BackLink';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/Tabs';
import { notify } from '@/shared/ui/toast';
import { useUpdateProduct } from '../api/mutations';
import { useProduct } from '../api/queries';
import { type AdjustableProduct, AdjustStockDialog } from '../components/AdjustStockDialog';
import { MovementList } from '../components/MovementList';
import { ProductHeader } from '../components/ProductHeader';
import { ProductInfoTab } from '../components/ProductInfoTab';
import { ProductKpis } from '../components/ProductKpis';
import { ProductNotFound } from '../components/ProductNotFound';
import { ProductPurchasePricesTab } from '../components/ProductPurchasePricesTab';
import { DEFAULT_MOVEMENT_STATE, type MovementListState } from '../hooks/list-params';
import { useStockAccess } from '../hooks/useStockAccess';

// Onglet actif dans l'URL (?onglet=)
const TABS = ['informations', 'mouvements', 'prix-achat'] as const;
type TabSlug = (typeof TABS)[number];
const isTabSlug = (value: string | null): value is TabSlug => TABS.some((tab) => tab === value);

function DetailSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-4">
      <Skeleton className="h-28 w-full rounded-card" />
      <div className="grid gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-28 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-card" />
    </div>
  );
}

export default function ProductDetailPage() {
  const { t } = useTranslation('stock');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const access = useStockAccess();
  const [params, setParams] = useSearchParams();
  const product = useProduct(id);
  const update = useUpdateProduct(id);
  const [adjusting, setAdjusting] = useState<AdjustableProduct | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [movementState, setMovementState] = useState<MovementListState>(DEFAULT_MOVEMENT_STATE);

  const tabParam = params.get('onglet');
  const tab: TabSlug = isTabSlug(tabParam) ? tabParam : 'informations';

  if (product.error instanceof ApiError && product.error.status === 404) return <ProductNotFound />;

  const setActive = (isActive: boolean) => {
    if (!product.data) return;
    update.mutate(
      { isActive },
      {
        onSuccess: () => {
          notify.success(isActive ? t('detail.reactivated') : t('detail.deactivated'));
          setConfirmDeactivate(false);
        },
        onError: (error) => {
          if (isActive) notify.error(getErrorMessage(error));
        },
      },
    );
  };

  return (
    <>
      <PageTitle title={product.data?.name ?? t('list.title')} />
      <BackLink to="/stock" label={t('detail.back')} />
      {product.isPending ? (
        <DetailSkeleton />
      ) : product.isError ? (
        <ErrorState
          title={t('detail.error')}
          message={getErrorMessage(product.error)}
          onRetry={() => void product.refetch()}
          retrying={product.isRefetching}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <ProductHeader
            product={product.data}
            canEdit={access.canEdit}
            toggling={update.isPending && !confirmDeactivate}
            onAdjust={() => {
              setAdjusting({
                id: product.data.id,
                name: product.data.name,
                unit: product.data.unit.name,
                allowDecimals: product.data.unit.allowDecimals,
                stockQuantity: product.data.stockQuantity,
              });
            }}
            onToggleActive={() => {
              if (product.data.isActive) {
                update.reset();
                setConfirmDeactivate(true);
              } else {
                setActive(true);
              }
            }}
          />
          <ProductKpis product={product.data} access={access} />
          <Card className="overflow-hidden">
            <Tabs
              value={tab}
              onValueChange={(value) => {
                setParams(value === 'informations' ? {} : { onglet: value }, { replace: true });
              }}
            >
              <TabsList aria-label={product.data.name}>
                <TabsTrigger value="informations">{t('detail.tabs.info')}</TabsTrigger>
                <TabsTrigger value="mouvements">{t('detail.tabs.movements')}</TabsTrigger>
                {access.canSeePurchasePrice && (
                  <TabsTrigger value="prix-achat">{t('detail.tabs.purchasePrices')}</TabsTrigger>
                )}
              </TabsList>
              <TabsContent value="informations">
                <ProductInfoTab
                  product={product.data}
                  vatSubject={access.vatSubject}
                  canEdit={access.canEdit}
                />
              </TabsContent>
              <TabsContent value="mouvements">
                <MovementList
                  state={movementState}
                  productId={id}
                  update={(patch) => {
                    setMovementState((current) => ({ ...current, page: 1, ...patch }));
                  }}
                />
              </TabsContent>
              {access.canSeePurchasePrice && (
                <TabsContent value="prix-achat">
                  <ProductPurchasePricesTab productId={id} />
                </TabsContent>
              )}
            </Tabs>
          </Card>
        </div>
      )}

      <AdjustStockDialog
        open={adjusting !== null}
        product={adjusting}
        onOpenChange={(open) => {
          if (!open) setAdjusting(null);
        }}
      />
      <ConfirmDialog
        open={confirmDeactivate}
        onOpenChange={setConfirmDeactivate}
        title={t('detail.deactivateConfirm.title')}
        message={t('detail.deactivateConfirm.message')}
        confirmLabel={t('detail.deactivateConfirm.confirm')}
        tone="danger"
        pending={update.isPending}
        error={update.error ? getErrorMessage(update.error) : null}
        onConfirm={() => {
          setActive(false);
        }}
      />
    </>
  );
}
