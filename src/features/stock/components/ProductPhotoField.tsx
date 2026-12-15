import { useTranslation } from 'react-i18next';
import { ImageUploadField } from '@/shared/ui/ImageUploadField';
import { notify } from '@/shared/ui/toast';
import { useDeleteProductPhoto, useUploadProductPhoto } from '../api/mutations';
import type { Product } from '../api/types';
import { ProductPhoto } from './ProductPhoto';

/** Photo facultative du produit : envoi, remplacement, retrait ; s'enregistre seule. */
export function ProductPhotoField({ product }: { product: Product }) {
  const { t } = useTranslation('stock');
  const upload = useUploadProductPhoto(product.id);
  const remove = useDeleteProductPhoto(product.id);

  return (
    <ImageUploadField
      preview={<ProductPhoto name={product.name} photoUrl={product.photoUrl} />}
      hasImage={Boolean(product.photoUrl)}
      uploading={upload.isPending}
      removing={remove.isPending}
      labels={{
        upload: t('detail.photo.upload'),
        change: t('detail.photo.change'),
        remove: t('detail.photo.remove'),
        hint: t('detail.photo.hint'),
        formatError: t('detail.photo.formatError'),
        sizeError: t('detail.photo.sizeError'),
        removeTitle: t('detail.photo.removeTitle'),
        removeMessage: t('detail.photo.removeMessage'),
        removeConfirm: t('detail.photo.removeConfirm'),
      }}
      onUpload={async (file) => {
        await upload.mutateAsync(file);
        notify.success(t('detail.photo.uploaded'));
      }}
      onRemove={async () => {
        await remove.mutateAsync();
        notify.success(t('detail.photo.removed'));
      }}
    />
  );
}
