import { ImageUp, Trash2 } from 'lucide-react';
import { type ChangeEvent, type ReactNode, useRef, useState } from 'react';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { checkImageFile, IMAGE_ACCEPT } from '@/shared/lib/image-file';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';

export interface ImageUploadLabels {
  upload: string;
  change: string;
  remove: string;
  hint: string;
  formatError: string;
  sizeError: string;
  removeTitle: string;
  removeMessage: string;
  removeConfirm: string;
}

interface ImageUploadFieldProps {
  /** Aperçu de l'image actuelle (ou son remplaçant : initiales, icône). */
  preview: ReactNode;
  hasImage: boolean;
  labels: ImageUploadLabels;
  uploading: boolean;
  removing: boolean;
  /** Envoi de l'image (multipart) ; une erreur de l'API s'affiche sous les boutons. */
  onUpload: (file: File) => Promise<unknown>;
  /** Retrait confirmé ; la fenêtre se ferme quand il aboutit. */
  onRemove: () => Promise<unknown>;
  className?: string;
}

/**
 * Image envoyée à l'API (logo, photo d'un produit) : aperçu, envoi (PNG ou JPEG, 2 Mo, contrôlés avant l'envoi),
 * remplacement et retrait confirmé. Indépendant des formulaires : l'image s'enregistre seule.
 */
export function ImageUploadField({
  preview,
  hasImage,
  labels,
  uploading,
  removing,
  onUpload,
  onRemove,
  className,
}: ImageUploadFieldProps) {
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const busy = uploading || removing;

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Même fichier choisi deux fois de suite : l'événement doit repartir
    event.target.value = '';
    if (!file) return;
    const problem = checkImageFile(file);
    if (problem) {
      setError(problem === 'format' ? labels.formatError : labels.sizeError);
      return;
    }
    setError(null);
    onUpload(file).catch((uploadError: unknown) => {
      setError(getErrorMessage(uploadError));
    });
  };

  return (
    <div className={className ?? 'flex flex-col gap-3 md:flex-row md:items-center md:gap-4'}>
      {preview}
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={uploading}
            disabled={!online || busy}
            onClick={() => {
              input.current?.click();
            }}
          >
            <ImageUp aria-hidden className="size-4.5" strokeWidth={1.8} />
            {hasImage ? labels.change : labels.upload}
          </Button>
          {hasImage && (
            <Button
              variant="ghost"
              size="sm"
              disabled={!online || busy}
              onClick={() => {
                setRemoveError(null);
                setConfirmRemove(true);
              }}
            >
              <Trash2 aria-hidden className="size-4.5" strokeWidth={1.8} />
              {labels.remove}
            </Button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept={IMAGE_ACCEPT}
          tabIndex={-1}
          aria-hidden
          className="hidden"
          onChange={onFile}
        />
        <p className="text-sm text-text-secondary">{labels.hint}</p>
        {error && (
          <p role="alert" className="text-sm text-danger-fg">
            {error}
          </p>
        )}
      </div>
      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={labels.removeTitle}
        message={labels.removeMessage}
        confirmLabel={labels.removeConfirm}
        tone="danger"
        pending={removing}
        error={removeError}
        onConfirm={() => {
          onRemove().then(
            () => {
              setConfirmRemove(false);
            },
            (failure: unknown) => {
              setRemoveError(getErrorMessage(failure));
            },
          );
        }}
      />
    </div>
  );
}
