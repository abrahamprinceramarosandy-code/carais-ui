import { checkImageFile, IMAGE_ACCEPT, IMAGE_MAX_BYTES, type ImageProblem } from '@/shared/lib/image-file';

/** Mêmes règles que toute image envoyée à l'API (`shared/lib/image-file`). */
export const LOGO_MAX_BYTES = IMAGE_MAX_BYTES;
export const LOGO_ACCEPT = IMAGE_ACCEPT;

export type LogoProblem = ImageProblem;

/** Contrôle avant l'envoi, pour éviter de téléverser un fichier refusé (réseau mobile). */
export function checkLogoFile(file: Pick<File, 'type' | 'size'>): LogoProblem | null {
  return checkImageFile(file, LOGO_MAX_BYTES);
}
