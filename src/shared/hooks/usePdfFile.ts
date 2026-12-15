import { type QueryKey, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { downloadBlob } from '@/shared/lib/download';
import { openPendingWindow } from '@/shared/lib/external-link';
import { notify } from '@/shared/ui/toast';

type PdfAction = 'preview' | 'download';

const PDF_TYPE = 'application/pdf';
const URL_LIFETIME_MS = 60_000;

/** Le navigateur sait-il partager un fichier (menu de partage du téléphone : WhatsApp, e-mail…) ? */
function canShareFiles(): boolean {
  if (typeof navigator.canShare !== 'function') return false;
  try {
    return navigator.canShare({ files: [new File([], 'document.pdf', { type: PDF_TYPE })] });
  } catch {
    return false;
  }
}

const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

interface PdfFileOptions {
  /** Clé de cache, version du document comprise (un document modifié a un autre PDF). */
  queryKey: QueryKey;
  /** Récupère le PDF par le client API (il exige la session). */
  load: () => Promise<Blob>;
  /** Nom du fichier sans extension (« Devis-D-0001 »). */
  fileName: string;
  /** Titre proposé au partage (« Devis D-0001 – Entreprise »). */
  shareTitle: string;
  /** Faux : rien n'est préchargé (rôle qui ne voit pas le document, ex. prix de vente pour le magasinier). */
  enabled?: boolean;
}

/**
 * Aperçu, téléchargement et partage du PDF d'un document. Le PDF exige la session : il est récupéré par
 * le client API puis ouvert depuis une URL locale (blob:), jamais par un lien direct vers l'API.
 *
 * Partage : Safari (iPhone) n'accepte `navigator.share` que pendant le geste de l'utilisateur, pas après
 * une requête. Là où le partage existe (mobile), le PDF (quelques Ko) est donc préchargé.
 */
export function usePdfFile({
  queryKey,
  load,
  fileName: baseName,
  shareTitle,
  enabled = true,
}: PdfFileOptions) {
  const { t } = useTranslation();
  const [pending, setPending] = useState<PdfAction | null>(null);
  const [shareSupported] = useState(canShareFiles);
  const fileName = `${baseName}.pdf`;
  const prefetched = useQuery({
    queryKey,
    queryFn: load,
    enabled: shareSupported && enabled,
    staleTime: Infinity,
    retry: false,
  });

  const run = async (
    action: PdfAction,
    handle: (blob: Blob) => Promise<void> | void,
    onError?: () => void,
  ) => {
    setPending(action);
    try {
      await handle(prefetched.data ?? (await load()));
    } catch (error) {
      onError?.();
      if (!isAbort(error)) notify.error(t('pdf.error'));
    } finally {
      setPending(null);
    }
  };

  return {
    pending,
    shareSupported,
    shareReady: prefetched.data !== undefined,
    preview: () => {
      const target = openPendingWindow();
      void run(
        'preview',
        (blob) => {
          const url = URL.createObjectURL(blob);
          if (target) target.location.href = url;
          else downloadBlob(blob, fileName);
          setTimeout(() => {
            URL.revokeObjectURL(url);
          }, URL_LIFETIME_MS);
        },
        () => target?.close(),
      );
    },
    download: () => {
      void run('download', (blob) => {
        downloadBlob(blob, fileName);
      });
    },
    share: () => {
      const blob = prefetched.data;
      if (!blob) return;
      // Appel synchrone pendant le geste ; annulation par l'utilisateur : ce n'est pas une erreur
      navigator
        .share({
          files: [new File([blob], fileName, { type: PDF_TYPE })],
          title: shareTitle,
        })
        .catch((error: unknown) => {
          if (!isAbort(error)) notify.error(t('pdf.error'));
        });
    },
  };
}

export type PdfFile = ReturnType<typeof usePdfFile>;
