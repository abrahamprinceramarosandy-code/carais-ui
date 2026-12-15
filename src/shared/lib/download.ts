/** Le navigateur a lancé le téléchargement bien avant : l'adresse locale (blob:) peut être libérée. */
const URL_LIFETIME_MS = 60_000;

/** Enregistre un fichier produit dans le navigateur (PDF reçu de l'API, export CSV). */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, URL_LIFETIME_MS);
}
