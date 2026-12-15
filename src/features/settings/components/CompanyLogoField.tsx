import { useTranslation } from 'react-i18next';
import { resolveApiAssetUrl } from '@/shared/api/asset-url';
import { ImageUploadField } from '@/shared/ui/ImageUploadField';
import { notify } from '@/shared/ui/toast';
import { useDeleteCompanyLogo, useUploadCompanyLogo } from '../api/mutations';
import { CompanyLogo } from './CompanyLogo';

/** Logo de l'entreprise : aperçu, envoi (PNG ou JPEG, 2 Mo) et retrait, indépendants du formulaire. */
export function CompanyLogoField({ name, logoUrl }: { name: string; logoUrl: string | null | undefined }) {
  const { t } = useTranslation('settings');
  const upload = useUploadCompanyLogo();
  const remove = useDeleteCompanyLogo();

  return (
    <ImageUploadField
      className="flex flex-col gap-3 md:col-span-2 md:flex-row md:items-center md:gap-4"
      preview={<CompanyLogo name={name} logoUrl={logoUrl ? resolveApiAssetUrl(logoUrl) : null} />}
      hasImage={Boolean(logoUrl)}
      uploading={upload.isPending}
      removing={remove.isPending}
      labels={{
        upload: t('company.logo.upload'),
        change: t('company.logo.change'),
        remove: t('company.logo.remove'),
        hint: t('company.logo.hint'),
        formatError: t('company.logo.formatError'),
        sizeError: t('company.logo.sizeError'),
        removeTitle: t('company.logo.removeTitle'),
        removeMessage: t('company.logo.removeMessage'),
        removeConfirm: t('company.logo.removeConfirm'),
      }}
      onUpload={async (file) => {
        await upload.mutateAsync(file);
        notify.success(t('company.logo.uploaded'));
      }}
      onRemove={async () => {
        await remove.mutateAsync();
        notify.success(t('company.logo.removed'));
      }}
    />
  );
}
