/**
 * Variante i18next des libellés de montants (`clé_vat`) : « Total TTC », « Prix unitaire HT »… pour un document qui
 * porte de la TVA ou une entreprise assujettie ; « Total », « Prix unitaire » sinon, comme les PDF de l'API.
 */
export function vatContext(withVat: boolean): 'vat' | undefined {
  return withVat ? 'vat' : undefined;
}
