/**
 * Image envoyée à l'API (logo de l'entreprise, photo d'un produit) : PNG ou JPEG, 2 Mo au plus, de 16 à 4 000 pixels
 * de côté. L'API reste juge (422 sur `file`).
 */
export const IMAGE_ACCEPT = 'image/png,image/jpeg';
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

export type ImageProblem = 'format' | 'size';

/** Contrôle avant l'envoi, pour éviter de téléverser un fichier refusé (réseau mobile). */
export function checkImageFile(
  file: Pick<File, 'type' | 'size'>,
  maxBytes: number = IMAGE_MAX_BYTES,
): ImageProblem | null {
  if (file.type !== 'image/png' && file.type !== 'image/jpeg') return 'format';
  if (file.size > maxBytes) return 'size';
  return null;
}
