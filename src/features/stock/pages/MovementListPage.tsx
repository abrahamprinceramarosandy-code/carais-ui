import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { fetchMovements, useMovements } from '../api/queries';
import { AdjustStockDialog } from '../components/AdjustStockDialog';
import { MovementList } from '../components/MovementList';
import { StockSubNav } from '../components/StockSubNav';
import { parseMovementParams, serializeMovementParams, toMovementQuery } from '../hooks/list-params';
import { useStockAccess } from '../hooks/useStockAccess';
import { useStockCsv } from '../hooks/useStockCsv';
import { useUrlListState } from '@/shared/hooks/useUrlListState';

const codec = { parse: parseMovementParams, serialize: serializeMovementParams };

export default function MovementListPage() {
  const { t } = useTranslation('stock');
  const online = useOnlineStatus();
  const access = useStockAccess();
  const { state, update } = useUrlListState(codec);
  const [adjusting, setAdjusting] = useState(false);
  // Même requête que la liste (partagée par le cache) : sert à désactiver l'export d'une liste vide
  const query = toMovementQuery(state);
  const movements = useMovements(query);
  const csv = useStockCsv();

  return (
    <>
      <PageTitle title={t('movements.title')} />
      <PageHeader
        title={t('list.title')}
        description={t('movements.description')}
        actions={
          <>
            <ExportCsvButton
              fileName="mouvements-de-stock"
              columns={csv.movements}
              fetchPage={(page, pageSize) => fetchMovements({ ...query, page, pageSize })}
              disabled={!movements.data?.total}
            />
            {access.canEdit && (
              <Button
                disabled={!online}
                onClick={() => {
                  setAdjusting(true);
                }}
              >
                <Plus aria-hidden className="size-4.5" strokeWidth={2} />
                {t('movements.newAdjustment')}
              </Button>
            )}
          </>
        }
      />
      <StockSubNav />
      <Card className="overflow-hidden">
        <MovementList state={state} update={update} />
      </Card>
      <AdjustStockDialog open={adjusting} onOpenChange={setAdjusting} />
    </>
  );
}
