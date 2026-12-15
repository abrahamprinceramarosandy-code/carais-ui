import { ChevronDown, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { useProduct } from '../api/queries';
import { ProductPicker } from './ProductPicker';

interface MovementProductFilterProps {
  /** Produit filtré, vide = tous. */
  productId: string;
  onChange: (productId: string) => void;
}

/**
 * Filtre « Produit » de la page Mouvements : le champ ouvre la recherche (produits actifs et désactivés, qui gardent
 * leur historique) ; la croix retire le filtre. Le nom vient de la fiche produit (lien partagé, retour arrière).
 */
export function MovementProductFilter({ productId, onChange }: MovementProductFilterProps) {
  const { t } = useTranslation('stock');
  const labelId = useId();
  const valueId = useId();
  const [open, setOpen] = useState(false);
  // Nom du produit choisi, affiché sans attendre la fiche
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null);
  const product = useProduct(productId, productId !== '' && picked?.id !== productId);

  let value: string;
  if (productId === '') value = t('movements.filters.allProducts');
  else if (picked?.id === productId) value = picked.name;
  else if (product.data) value = product.data.name;
  else if (product.isError) value = t('movements.filters.productUnknown');
  else value = t('movements.filters.productLoading');

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-semibold text-text">
        {t('movements.filters.product')}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-labelledby={`${labelId} ${valueId}`}
          onClick={() => {
            setOpen(true);
          }}
          className="flex h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-control border border-border-strong bg-surface px-3.5 text-left text-md transition-colors hover:border-text-disabled focus-visible:border-ink focus-visible:ring-3 focus-visible:ring-ink/12 focus-visible:outline-none"
        >
          <span
            id={valueId}
            className={cn('truncate', productId === '' ? 'text-text-secondary' : 'text-text')}
          >
            {value}
          </span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-text-secondary" strokeWidth={2} />
        </button>
        {productId !== '' && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('movements.filters.clearProduct')}
            onClick={() => {
              onChange('');
            }}
          >
            <X aria-hidden className="size-4.5" strokeWidth={2} />
          </Button>
        )}
      </div>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={t('movements.filters.pickTitle')}
        description={t('movements.filters.pickDescription')}
      >
        {open && (
          <ProductPicker
            activeOnly={false}
            onPick={(chosen) => {
              setPicked({ id: chosen.id, name: chosen.name });
              setOpen(false);
              onChange(chosen.id);
            }}
          />
        )}
      </Modal>
    </div>
  );
}
