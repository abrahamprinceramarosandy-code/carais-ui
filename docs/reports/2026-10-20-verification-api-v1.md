# Vérification de l'API Carais V1 sur le serveur réel — 20/10/2026

- Serveur : `https://api.carais.org` (même backend et même base que `https://carais-api.onrender.com`, derrière Cloudflare).
- Spec : 112 chemins, 151 opérations (identique sur les deux adresses).
- Comptes : admin de l'entreprise de test, puis 3 membres fictifs créés pour l'occasion (Commercial, Magasinier,
  Gestionnaire « test V1 »), connectés avec le `devCode` du serveur de test (accord de Prince).
- Méthode : chaque requête est comparée à la spec (statut, champs obligatoires, champs non documentés, types, enums) et
  chaque comportement métier est vérifié par une règle (totaux, statuts, stock, filtres, tris, droits).

## Résultat global

| | |
|---|---|
| Requêtes envoyées | environ 1 100 (843 conservées dans les journaux) |
| Opérations de la spec exercées | **150 / 151** (seul `POST /auth/logout-all` exclu, voir « Non testé ») |
| Règles métier vérifiées | environ 330 |
| Réponses conformes au schéma de la spec | toutes, sauf 4 écarts de documentation mineurs (§ 4) |
| Anomalies métier | **11** (§ 1) |
| Droits différents du cahier §2.1 | **9** (§ 2) |

Conforme et vérifié de bout en bout : authentification (cas d'erreur), profil, équipe et invitations, entreprise, logo,
numérotation, catégories, unités, conditions de paiement, clients (doublons, contacts, encours, plafond), produits
(4 états de stock, 7 tris, valeur du stock), ajustements et mouvements (5 types), inventaires (écarts, motifs,
validation, annulation avec motif), devis (calculs au franc près, 7 transitions, duplication, PDF), commandes, BL
(partiel, « tout le reste », sans commande, stock insuffisant refusé sans rien enregistrer), factures (depuis commande,
directe avec sortie de stock automatique, TVA 20 % et 20,5 % avec remise globale répartie, TVA figée), paiements
(7 modes, référence obligatoire pour mobile money et chèque, référence en double refusée, annulation), fournisseurs,
demandes de prix (offres, refus, comparatif « moins cher », « plus rapide », « meilleur prix par produit », commande
par fournisseur ou au meilleur prix), bons de commande, réceptions (partielles, écarts, entrée en stock, prix d'achat
mis à jour), historique des prix d'achat, modèles de relance (variables contrôlées), relances WhatsApp et copie,
actions, promesses, synthèse du recouvrement (ancienneté juste), historique client (9 types), dashboard (6 périodes,
3 granularités, tops, alertes de stock). Tous les filtres, tris et la pagination de chaque liste ont été essayés ;
les valeurs hors bornes et les filtres non documentés sont refusés en 422 avec des messages **en français**.

## 1. Anomalies à corriger côté API

| # | Constat (reproduit sur le serveur) | Impact |
|---|---|---|
| 1 | **Le code SMS est renvoyé en clair** (`devCode`) par `POST /auth/login` (et OTP, mot de passe oublié) : `OTP_DEV_EXPOSE=true` sur le serveur servi. | Le mot de passe seul suffit pour se connecter. À couper avant la production. |
| 2 | **CA HT du dashboard avant remise globale** : `sales.revenue` = 668 833 Ar pour 657 400 Ar facturés HT nets (écart = remises globales 2 000 + 9 433). `revenueWithTax` est, lui, net de remise (673 114). Même base pour `sales-chart`, `sales-reps`, `top-customers` et la marge. | CA et marge surévalués dès qu'une facture a une remise globale ; CA HT et TTC incohérents. |
| 3 | **Promesse « tenue » dès sa création** : les paiements faits plus tôt le même jour comptent. Promesse de 10 000 Ar → `KEPT`, `paidAmount` 180 114 ; promesse de 20 000 Ar sur F-0002 comptant un paiement de 10 000 Ar antérieur. | Les promesses disparaissent de l'agenda, des « promesses du jour » et des alertes. |
| 4 | **Facture validée pour une commande annulée** : commande non livrée → brouillon de facture → annulation de la commande (acceptée) → validation de la facture (acceptée, F-0006). | Facture définitive sans commande ni livraison ; CA du client gonflé. |
| 5 | **Agenda : rappels perdus** : un appel (rappel J+1) et une relance (rappel J+3) n'apparaissent jamais dans `collection/agenda` dès qu'une action plus récente existe (ici une promesse) : seule la prochaine action de la *dernière* action est retenue. | Rappels programmés invisibles. |
| 6 | **Filtre `status=EXPIRED` des devis : 0 résultat** alors qu'un devis envoyé dont la validité est passée existe (`SENT` + `isExpired`). | Impossible de lister les devis expirés (cahier §6.4). |
| 7 | **`PATCH /sales-orders/{id}` régénère les id des lignes**, même sans `lines` (simple changement de notes). | Un écran qui garde les anciens id ne peut plus créer de BL (422 « Choisissez une ligne de la commande »). |
| 8 | **Une facture brouillon peut être « annulée »** (`CANCELLED`, sans numéro) en plus d'être supprimée. | Deux chemins pour le même besoin ; à confirmer. |
| 9 | **Motif fait d'espaces accepté** pour un ajustement de stock (déjà constaté sur l'annulation de devis). | Motif obligatoire contournable. |
| 10 | **Modifier un client avec le téléphone d'un autre client est accepté** sans avertissement (le doublon n'est contrôlé qu'à la création). | Doublons possibles. |
| 11 | **CORS limité à `http://localhost:5173`** (ni `app.carais.org` ni `carais.org`). | Le front ne peut pas être déployé en recette ou en production. |

## 2. Droits différents de la matrice du cahier (§2.1)

| Rôle | Action | Cahier | API |
|---|---|---|---|
| Commercial | Créer un bon de livraison | Lecture seule (BL : L) | **Autorisé** |
| Commercial | Relancer, noter un appel, créer une promesse | Recouvrement : lecture (ses clients) | **Autorisé** |
| Commercial | Liste des inventaires | Stock : lecture | **Refusé** (403) |
| Magasinier | Dashboard | Aucun accès | **Autorisé** (stock et achats, ventes à null) |
| Magasinier | Liste des commandes | Ventes : BL seulement | **Autorisé** (utile pour préparer les BL) |
| Magasinier | Liste des demandes de prix | Achats et fournisseurs : lecture | **Refusé** (403) |
| Gestionnaire | Marge brute (dashboard, tops) | Administrateur uniquement | **Visible** |
| Gestionnaire | Créer un modèle de relance | Paramètres : administrateur | **Autorisé** |
| Commercial | Enregistrer un paiement | Non précisé | Autorisé |

Conformes : prix d'achat `null` pour le commercial, prix de vente `null` pour le magasinier ; le commercial ne voit que
ses clients, ses devis, ses factures, son recouvrement et ses chiffres au dashboard (sans marge, stock ni achats) ; un
client ou un devis créé par le commercial lui est attribué ; équipe, entreprise, numérotation, logo, catégories, unités
et conditions réservés à l'administrateur ; annulation d'une facture validée, validation et annulation d'un inventaire
réservées à l'administrateur ; le magasinier crée et valide BL, réceptions, ajustements et produits.

## 3. Manques par rapport au cahier V1 (confirmés en réel)

- Alerte **produits dormants** (§6.5) : aucune donnée de dernière vente.
- **Plafonds d'encours dépassés** (§6.8) : `creditStatus` (`OVER` vérifié) uniquement sur la fiche client ; ni liste,
  ni filtre (`creditStatus` refusé en 422), ni compteur.
- Dashboard : **achats de la période** (§6.8) absents.
- **Totaux de la sélection** sur les listes de devis, commandes et BC (§6.4).
- Recouvrement **par facture** avec dernière / prochaine action et filtre par tranche (§6.7) : `minDaysOverdue`
  refusé sur les factures.
- **Photo produit**, **PDF de commande** (404), **filtre commercial sur les BL** (refusé en 422), **tri clients** par
  commercial et statut (refusé en 422), **logo** limité à 500 Ko (cahier : 2 Mo).
- Partage d'un PDF par lien : le PDF exige la session (401 sans cookie) ; la V1 partage le fichier (WhatsApp) ou
  copie le message.

## 4. Écarts de documentation (spec)

- `POST /product-categories`, `/units`, `/payment-terms` répondent **201** ; la spec annonce 200.
- `SupplierDetailDto.products[].product` contient `reference` et `isActive`, non décrits.
- Règles non décrites : logo de **16 × 16 px minimum** ; graphique par jour limité à **92 jours** ; « relance d'une
  facture non échue » acceptée.
- Un identifiant de chemin invalide (UUID, type de numérotation) répond 400 **en anglais**
  (« Validation failed (uuid is expected) »).

## 5. Non testé (volontairement ou impossible)

- `POST /auth/logout-all` (oublie les appareils de confiance), changement réel du mot de passe ou de l'identifiant,
  blocage après 5 mots de passe faux (un seul essai fait), retrait du dernier administrateur.
- Promesse non tenue (`BROKEN`) : il faut attendre le lendemain d'une date promise (une date passée est refusée).
- Effet du fuseau horaire sur les ventes entre 0 h et 3 h (les périodes du dashboard sont en minuit UTC).

## 6. Données laissées dans l'entreprise de test

Toutes nommées « … test V1 » : 6 clients, 8 produits (catégorie « Catégorie test V1 … »), 16 devis, 8 commandes,
12 BL, 16 factures (F-0001 à F-0011 émises), 12 paiements, 5 fournisseurs, 5 demandes de prix, 6 bons de commande,
4 réceptions, 5 inventaires, 6 promesses, modèles de relance de test, 3 membres (Commercial, Magasinier, Gestionnaire
« test V1 », numéros fictifs). Numéros consommés : devis 9→17, commandes 5→9, BL 4→13, factures 1→12, demandes de prix
1→6, BC 1→7, réceptions 1→6, inventaires 3→6. Entreprise, logo, profil admin, préfixes et condition par défaut : remis
dans leur état initial (vérifié).
