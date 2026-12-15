import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './support/test';

/**
 * Audit axe (WCAG 2.1 A et AA) de chaque écran existant, une fois ses données affichées.
 * Complète Lighthouse, qui ne peut pas auditer les pages connectées (CORS de l'API limité au port 5173).
 */
/** ready : texte visible, ou valeur d'un champ (formulaires préremplis). */
const SCREENS: { name: string; path: (ids: Ids) => string; ready: RegExp | { value: string } }[] = [
  { name: 'Accueil', path: () => '/', ready: /Préparez des promos/ },
  { name: 'Clients', path: () => '/clients', ready: /Épicerie Soa/ },
  { name: 'Fiche client', path: () => '/clients/c-soa', ready: /Reste à payer/ },
  { name: 'Nouveau client', path: () => '/clients/nouveau', ready: /Créer le client/ },
  { name: 'Stock', path: () => '/stock', ready: /Ciment 50 kg/ },
  { name: 'Fiche produit', path: () => '/stock/produits/p-cim', ready: /CIM50/ },
  { name: 'Nouveau produit', path: () => '/stock/produits/nouveau', ready: /Créer le produit/ },
  { name: 'Mouvements', path: () => '/stock/mouvements', ready: /Mouvements/ },
  { name: 'Inventaires', path: () => '/stock/inventaires', ready: /Aucun inventaire/ },
  { name: 'Devis', path: () => '/ventes/devis', ready: /D-0002/ },
  { name: 'Fiche devis', path: (ids) => `/ventes/devis/${ids.draft}`, ready: /Marquer comme envoyé/ },
  { name: 'Nouveau devis', path: () => '/ventes/devis/nouveau?client=c-soa', ready: /Enregistrer le devis/ },
  {
    name: 'Modifier un devis',
    path: (ids) => `/ventes/devis/${ids.draft}/modifier`,
    ready: { value: 'Eau minérale 1,5 L' },
  },
  { name: 'Fiche commande', path: (ids) => `/ventes/commandes/${ids.order}`, ready: /Reste à livrer/ },
  { name: 'Commandes', path: () => '/ventes/commandes', ready: /C-0001/ },
  {
    name: 'Préparer la livraison',
    path: (ids) => `/ventes/commandes/${ids.order}/livrer`,
    ready: /Préparer le bon de livraison/,
  },
  { name: 'Livraisons', path: () => '/ventes/livraisons', ready: /BL-0001/ },
  { name: 'Fiche BL', path: (ids) => `/ventes/livraisons/${ids.note}`, ready: /Valider la livraison/ },
  { name: 'Factures', path: () => '/ventes/factures', ready: /F-0001/ },
  { name: 'Fiche facture', path: (ids) => `/ventes/factures/${ids.invoice}`, ready: /Réf. MV-E2E-1/ },
  {
    name: 'Nouvelle facture',
    path: () => '/ventes/factures/nouvelle?client=c-soa',
    ready: /Enregistrer le brouillon/,
  },
  {
    name: 'Encaisser un paiement',
    path: (ids) => `/ventes/factures/${ids.invoice}/encaisser`,
    ready: /Valider l’encaissement/,
  },
  { name: 'Encaisser (choix de la facture)', path: () => '/ventes/encaisser', ready: /F-0001/ },
  { name: 'Paiements', path: () => '/ventes/paiements', ready: /Total encaissé/ },
  { name: 'À encaisser', path: () => '/a-encaisser', ready: /Épicerie Soa/ },
  {
    name: 'À encaisser : relance du client',
    path: () => '/a-encaisser?client=c-soa',
    ready: /Envoyer par WhatsApp/,
  },
  {
    name: 'Paramètres : entreprise',
    path: () => '/parametres/entreprise',
    ready: { value: 'Quincaillerie Démo' },
  },
  { name: 'Paramètres : factures et TVA', path: () => '/parametres/factures', ready: /D-2026-0001/ },
  { name: 'Paramètres : équipe', path: () => '/parametres/equipe', ready: /Hery Commercial/ },
  { name: 'Paramètres : conditions', path: () => '/parametres/conditions-de-paiement', ready: /30 jours/ },
  {
    name: 'Paramètres : catégories et unités',
    path: () => '/parametres/categories-et-unites',
    ready: /Matériaux/,
  },
  { name: 'Demandes de prix', path: () => '/achats/demandes-de-prix', ready: /DP-0001/ },
  {
    name: 'Fiche demande de prix',
    path: (ids) => `/achats/demandes-de-prix/${ids.priceRequest}`,
    ready: /Modifier la réponse/,
  },
  {
    name: 'Comparer les offres',
    path: (ids) => `/achats/demandes-de-prix/${ids.priceRequest}/comparer`,
    ready: /Le plus rapide/,
  },
  {
    name: 'Nouvelle demande de prix',
    path: () => '/achats/demandes-de-prix/nouvelle?produit=p-cim',
    ready: /Enregistrer la demande/,
  },
  { name: 'Bons de commande', path: () => '/achats/bons-de-commande', ready: /BC-0001/ },
  {
    name: 'Fiche bon de commande',
    path: (ids) => `/achats/bons-de-commande/${ids.purchaseOrder}`,
    ready: /Réceptionner/,
  },
  {
    name: 'Nouveau bon de commande',
    path: () => '/achats/bons-de-commande/nouveau?produit=p-cim',
    ready: /Enregistrer le brouillon/,
  },
  {
    name: 'Réception de marchandise',
    path: (ids) => `/achats/bons-de-commande/${ids.purchaseOrder}/recevoir`,
    ready: /Ce qui entre en stock/,
  },
  { name: 'Réceptions', path: () => '/achats/receptions', ready: /Aucune réception/ },
  { name: 'Fournisseurs', path: () => '/achats/fournisseurs', ready: /Ets Rabe Distribution/ },
  {
    name: 'Fiche fournisseur',
    path: (ids) => `/achats/fournisseurs/${ids.supplier}`,
    ready: /Demande de prix/,
  },
  { name: 'Nouveau fournisseur', path: () => '/achats/fournisseurs/nouveau', ready: /Créer le fournisseur/ },
  {
    name: 'Fiche produit : prix d’achat',
    path: () => '/stock/produits/p-cim?onglet=prix-achat',
    ready: /Prix d’achat de référence/,
  },
  { name: 'Paramètres : relances', path: () => '/parametres/relances', ready: /Deuxième rappel/ },
  { name: 'Profil', path: () => '/profil', ready: { value: 'Hanta Démo' } },
];

interface Ids {
  draft: string;
  order: string;
  note: string;
  invoice: string;
  supplier: string;
  priceRequest: string;
  purchaseOrder: string;
}

for (const screen of SCREENS) {
  test(`accessibilité : ${screen.name}`, async ({ page, api }) => {
    const { draft, order } = api.seedDocuments();
    const { note, invoice } = api.seedChain(order);
    api.seedOverdue();
    api.seedDormant();
    const { supplier, priceRequest, purchaseOrder } = api.seedPurchases();
    await page.goto(
      screen.path({
        draft: draft.id,
        order: order.id,
        note: note.id,
        invoice: invoice.id,
        supplier: supplier.id,
        priceRequest: priceRequest.id,
        purchaseOrder: purchaseOrder.id,
      }),
    );
    const main = page.locator('main');
    if (screen.ready instanceof RegExp) {
      // Tableau sur ordinateur, cartes sur mobile : le même texte existe en double, masqué selon la largeur
      await expect(main.getByText(screen.ready).filter({ visible: true }).first()).toBeVisible();
    } else {
      const { value } = screen.ready;
      await expect
        .poll(() =>
          main
            .locator('input')
            .evaluateAll(
              (inputs, wanted) => inputs.some((input) => (input as HTMLInputElement).value === wanted),
              value,
            ),
        )
        .toBe(true);
    }

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const violations = results.violations.map(
      (violation) =>
        `${violation.id} (${violation.impact ?? '?'}) : ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`,
    );
    expect(violations).toEqual([]);
  });
}

test.describe('écrans publics', () => {
  test.use({ signedIn: false });

  for (const [name, path, ready] of [
    ['Connexion', '/connexion', /Se connecter/],
    ['Mot de passe oublié', '/mot-de-passe-oublie', /Recevoir un code|Envoyer/],
  ] as const) {
    test(`accessibilité : ${name}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByText(ready).first()).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(results.violations.map((violation) => violation.id)).toEqual([]);
    });
  }
});
