# Journal des données de test créées (recette QA du 29/10/2026)

Entreprise : « Entreprise Test » (API `https://carais-api.onrender.com`, formule BUSINESS).
Toutes les entités portent le préfixe `QA-`. Aucune donnée existante n'a été supprimée.
Les mots de passe des comptes ne figurent pas ici (variable `QA_PWD`, voir `qa/e2e/README.md`).

## Comptes (Paramètres › Équipe)

| Nom             | Rôle      | Identifiant              | État en fin de recette                                          |
| --------------- | --------- | ------------------------ | --------------------------------------------------------------- |
| QA-Commercial A | SALES     | qa-sales-a@example.com   | actif (créé par l'interface : invitation → lien → mot de passe) |
| QA-Commercial B | SALES     | qa-sales-b@example.com   | actif                                                           |
| QA-Magasinier   | WAREHOUSE | qa-warehouse@example.com | actif                                                           |
| QA-Gestionnaire | MANAGER   | qa-manager@example.com   | actif                                                           |
| QA-Desactive    | SALES     | qa-disabled@example.com  | à désactiver (test du refus de connexion)                       |
| QA-Verrou       | SALES     | qa-lock@example.com      | actif (tests de blocage, déconnexion de tous les appareils)     |

Adresses `@example.com` (domaine réservé, aucun message délivré). Code OTP lu dans `devCode` (accord de Prince du 29/10).

## Catalogue et tiers

- Catégorie `QA-Catégorie` (01a18696-f4e3-71ed-8c2b-ae96d1501c4b).
- 25 produits `QA-P01` à `QA-P25` (« QA-Produit nn ») : unités Pièce / Kg / Litre / Carton en alternance, prix d'achat
  = 1 000 × n, prix de vente = 1 500 × n, seuil 10 ; stock de départ 100, sauf n ≡ 2 (mod 5) : 5 (sous le seuil) et
  n ≡ 3 (mod 5) : 0 (rupture). QA-P01 porte un code-barres ; QA-P07 un nom avec « … ».
- 20 clients `QA-Client 01` à `QA-Client 20` (téléphones `034 00 100 nn`, 01–12 → QA-Commercial A, 13–20 → QA-Commercial B).
- Clients particuliers :
  - `QA-Épicerie d'Ambohijatovo – Rakotoarisoa` (+261 32…, apostrophe et accents)
  - `QA-Client Plafond` (plafond 10 000 Ar, facture F-0024 de 15 000 Ar → plafond dépassé)
  - `QA-Client Retard` (factures échelonnées, ci-dessous)
  - `QA-Client Inactif` (désactivé)
  - `QA-XSS <img src=x onerror=alert(1)>` (ville `=1+1`, notes et adresse avec charges HTML)
  - `QA-Client du commercial B`
- Doublon : `QA-Client 01` recréé → 409 (non confirmé, rien créé).
- Fournisseurs : `QA-Fournisseur Alpha`, `QA-Fournisseur Béta`, `QA-Fournisseur Gamma (sans réponse)`.
- Demande de prix `DP-0009` (QA-P02 ×50, QA-P03 ×20, QA-P04 ×10), envoyée ; offres Alpha (3 lignes, 10 j) et Béta
  (2 lignes, même prix que Alpha sur QA-P02, 3 j).

## Factures (client QA-Client Retard, QA-P01 × 1, validées)

| Numéro | Échéance                      | Retard au 29/10 |
| ------ | ----------------------------- | --------------- |
| F-0016 | 03/11/2026                    | pas encore dû   |
| F-0017 | 28/10/2026                    | 1 j             |
| F-0018 | 29/09/2026                    | 30 j            |
| F-0019 | 28/09/2026                    | 31 j            |
| F-0020 | 30/08/2026                    | 60 j            |
| F-0021 | 29/08/2026                    | 61 j            |
| F-0022 | 31/07/2026                    | 90 j            |
| F-0023 | 30/07/2026                    | 91 j            |
| F-0024 | (QA-Client Plafond) 15 000 Ar | —               |

Chaque facture directe a créé un BL automatique (sortie de stock de QA-P01).

## Créés pendant les parcours (phases 4 à 8)

Voir la suite de ce fichier (complétée au fil de la recette).

### Parcours de vente (sales-chain.spec.ts et navigateur, client QA-Client 02)

| Passage | Devis               | Commande                      | BL                                    | Facture                              | Paiement                            |
| ------- | ------------------- | ----------------------------- | ------------------------------------- | ------------------------------------ | ----------------------------------- |
| 1       | D-0021 (transformé) | C-0012 (partiellement livrée) | BL-0028 (livré, QA-P04 ×1, QA-P09 ×2) | —                                    | —                                   |
| 2       | D-0022 (transformé) | C-0013 (partiellement livrée) | BL validé                             | F-0025 (émise, 44 935 Ar, non payée) | —                                   |
| 3       | D-0023 (transformé) | C-0014 (partiellement livrée) | BL validé                             | F-0026 (partiellement payée)         | 10 000 Ar MVola, réf. QA-MVOLA-0001 |

Chaque passage sort 1 QA-P04 et 2 QA-P09 du stock (BL validés).

### Autres écritures

- Ajustement de stock QA-P05 −1 (motif « QA-casse constatée »), par modules.spec.ts.
- Achats : BC-0011 (QA-Fournisseur Alpha, depuis DP-0009) envoyé, réception partielle validée (QA-P02 +20, QA-P04 +10),
  statut « Partiellement reçu » ; une première tentative avec un surplus (QA-P04 ×12) a été refusée par l'API (422).
- Recouvrement : relance « copiée » de F-0023 (QA-Client Retard), visible dans l'historique du client.
- Client créé : `QA-Client formulaire` (+261 34 00 100 01, doublon confirmé par « Créer quand même »).
- Paramètres : entreprise passée « assujettie à la TVA » le temps d'un test puis remise à « non assujettie » (état
  d'origine). Aucun logo ni photo envoyé (fichiers refusés avant l'envoi).
- Comptes : QA-Desactive désactivé ; QA-Verrou bloqué 15 minutes par le test des 5 échecs, puis déconnecté de tous
  ses appareils.

## Nettoyage suggéré

L'API ne supprime ni documents validés ni clients : désactiver les clients, produits et fournisseurs `QA-`, annuler
les devis/commandes/factures `QA` restés ouverts (motif « Recette QA »), désactiver les 6 comptes QA. Ou garder ces
données comme jeu de démonstration de la recette.

### Production (https://app.carais.org), 30/10/2026

- Compte **QA-Prod Invité** (Commercial), e-mail `abraham.prince.ramarosandy+carais-test@gmail.com` (alias de la
  boîte de Prince) : invité par l'admin depuis Paramètres › Équipe, lien ouvert sur téléphone simulé, mot de passe
  choisi, première connexion avec le code reçu par e-mail. Actif ; à désactiver après le test si inutile.
