import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from './errors';

/**
 * Message lisible pour une erreur d'API. Les messages métier de l'API (français) sont affichés
 * tels quels pour les 4xx ; réseau et 5xx ont un message générique avec « Réessayer ».
 */
export function useErrorMessage() {
  const { t } = useTranslation();

  return useCallback(
    (error: unknown): string => {
      if (!(error instanceof ApiError)) return t('errors.unknown');
      if (error.isNetworkError) return t('errors.network');
      if (error.status >= 500) return t('errors.server');
      if (error.message) return error.message;
      switch (error.status) {
        case 403:
          return t('errors.forbidden');
        case 404:
          return t('errors.notFound');
        case 422:
          return t('errors.invalid');
        case 429:
          return t('errors.tooManyRequests');
        default:
          return t('errors.unknown');
      }
    },
    [t],
  );
}
