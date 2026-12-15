# Revérification de l'API Carais V1 sur le serveur réel — 21/10/2026

- Serveur : `https://carais-api.onrender.com`. Spec **non consultée** : `/docs` et `/docs-json` exigent désormais un
  identifiant HTTP Basic (realm « Carais API ») que nous n'avons pas. Les nouveautés ont été repérées en comparant
  chaque réponse réelle avec notre `schema.d.ts` du 20/10, et en sondant les filtres (l'API répond 422
  « Champ non autorisé » à un paramètre inconnu).
- Comptes : admin de l'entreprise de test, puis 3 membres créés pour l'occasion (« SALES / WAREHOUSE / MANAGER V2110b »),
  connectés avec le `devCode` (accord de Prince). Membres désactivés à la fin.
- Environ 550 requêtes. Les **151 opérations** du schéma du 20/10 ont été exercées (écritures comprises), plus 4
  nouvelles routes trouvées. ~190 contrôles automatiques ; les 5 échecs relevés venaient du script de test (nom de
  champ, ordre des lignes), pas de l'API.

## 1. Anomalies du 20/10

| # | Anomalie | 21/10 |
|---|---|---|
| 1 | `devCode` renvoyé en clair (connexion, renvoi, mot de passe oublié, changement d'identifiant) | **Toujours présent** — à couper avant la production |
| 2 | CA HT du dashboard avant remise globale | Corrigé (facture de 10 000 Ar − 1 000 Ar de remise → CA +9 000) |
| 3 | Promesse « tenue » dès sa création | Corrigé (`PENDING`) |
| 4 | Facture validée pour une commande annulée | Corrigé : annuler une commande qui a un brouillon de facture → 422 « Supprimez d'abord le brouillon de facture » |
| 5 | Rappels perdus dans l'agenda | Corrigé (le rappel du jour reste après une promesse et une note plus récentes) |
| 6 | `status=EXPIRED` des devis vide | Corrigé |
| 7 | `PATCH /sales-orders/{id}` régénère les id des lignes | Corrigé |
| 8 | Une facture brouillon peut être annulée | Corrigé : 422 « se supprime (DELETE), elle ne s'annule pas » |
| 9 | Motif fait d'espaces accepté (ajustement, annulation de devis) | Corrigé (422) |
| 10 | Téléphone d'un autre client accepté en modification | Corrigé (signalé) |
| 11 | CORS limité à `localhost:5173` | Corrigé : `https://app.carais.org` accepté (pas `https://carais.org`) |

Autres corrections constatées : `PATCH /products` avec `salePrice: null` → 422 (et non 500) ; un `{id}` invalide
répond « Identifiant invalide. » en français ; un écart d'inventaire peut être compté sans motif, le motif n'étant
exigé qu'à la validation (« 1 écart(s) sans motif : … »).

## 2. Droits (matrice du cahier §2.1)

| Rôle | Action | 20/10 | 21/10 |
|---|---|---|---|
| Commercial | Créer un BL | Autorisé | **Refusé** (conforme) |
| Commercial | Liste des inventaires | Refusé | **Autorisée** (conforme) |
| Magasinier | Demandes de prix | Refusé | **Autorisées** (conforme) |
| Gestionnaire | Marge (dashboard) | Visible | **null** (conforme) ; `top-products?sort=margin` → 422 |
| Commercial | Relancer, noter un appel, créer une promesse | Autorisé | Toujours autorisé (cahier : lecture) |
| Magasinier | Dashboard | Autorisé | Toujours autorisé (stock et achats) |
| Gestionnaire | Créer un modèle de relance | Autorisé | Toujours autorisé |
| Commercial | Enregistrer un paiement | Autorisé | Autorisé ; annuler un paiement ou une facture : refusé |

Conformes : prix d'achat `null` pour le commercial, prix de vente `null` pour le magasinier ; le commercial ne voit que
ses clients et documents ; paramètres, équipe et entreprise réservés à l'administrateur.

## 3. Nouveautés livrées par l'API (absentes du schéma du 20/10)

| Nouveauté | Constat |
|---|---|
| **Quantités entières selon l'unité** | `allowDecimals` sur `GET /units`, accepté par `POST/PATCH /units` (défaut `false`) ; `product.unit.allowDecimals` ; `allowDecimals` sur chaque ligne d'inventaire. Une quantité décimale sur une unité entière est refusée en 422 (« Quantité entière attendue : l'unité « … » ne se fractionne pas. ») pour le stock initial, les ajustements, le comptage, **et aussi** les lignes de devis, commande, facture, BL, demande de prix, BC et réception (ces lignes ne portent pas `allowDecimals` : le lire sur le produit). |
| **Produits dormants** | `lastSaleDate`, `isDormant` sur les produits ; `GET /products?dormant=true` ; `dormantCount` dans `products/summary` ; `dormantDays` dans `/company` (30, 60 ou 90, modifiable). |
| **Photo produit** | `POST /products/{id}/photo` (multipart `file`), `GET` et `DELETE` ; `photoUrl` relatif et versionné. |
| **Logo** | Fichier de 1,6 Mo accepté (limite de 500 Ko levée ; limite exacte à lire dans la spec). |
| **Totaux de la sélection** | `totals { count, subtotal, total }` sur les listes de devis, commandes et BC. |
| **PDF de commande** | `GET /sales-orders/{id}/pdf` (200, `application/pdf`). |
| **Recouvrement par facture** | `collection { reminderCount, lastAction, nextActionDate }` sur chaque facture de la liste ; filtre `minDaysOverdue` sur `/invoices`. |
| **Plafonds d'encours** | `creditStatus` dans la liste des clients ; filtre `creditStatus` ; tris `salesRep`, `status`, `creditStatus`. |
| **Filtre commercial des BL** | `GET /delivery-notes?salesRepId=`. |
| **Dashboard** | `purchases.ordered { count, amount, amountWithTax }`, `previousOrderedAmount`, `receivedAmount`, `ordersToReceive { count, amount }` ; `sales.overdueAmount`, `sales.overCreditLimit`, `sales.invoiceCount`. |
| Divers | `GET /health` renvoie `database` ; détail `automatic` dans le journal d'un BL créé par une facture. |

Toujours absent : lien commande → facture (la commande n'indique pas qu'elle est facturée, la liste des factures ne
renvoie pas `salesOrder`), recherche globale, notifications, export CSV (faisables côté front).

## 4. Points à signaler à l'Associé technique

- **Accès à la spec** : `npm run api:types` est cassé depuis la protection de `/docs-json`. Il faut l'identifiant de la
  documentation (stocké hors du dépôt), ou un fichier `openapi.json` à chaque livraison.
- **`devCode`** toujours renvoyé (anomalie 1).
- Données anciennes : le Produit A a 148,5 « Pièce » alors que l'unité « Pièce » est désormais entière (les mouvements
  entiers restent acceptés, le stock reste décimal).
- Une unité peut passer en « entière » alors que des produits ont un stock décimal (accepté sans avertissement) :
  l'inventaire de ces produits ne peut plus tomber juste (comptage décimal refusé).
- `POST /auth/me/contact-change/resend` répond 429 juste après l'envoi (délai minimal non documenté côté front).
- Message de blocage : « Compte bloqué pendant 15 minute(s). » (pluriel).
- Droits restés différents du cahier : relances par le commercial, dashboard du magasinier, modèles de relance du
  gestionnaire (à trancher).

## 5. Données laissées dans l'entreprise de test

Toutes marquées « V2110b » : 2 clients, 2 produits (unités « Unité entière / décimale V2110b », catégorie
« Catégorie V2110b bis »), devis, commandes, BL, factures (F-0012 à F-0015), paiements (annulés pour les tests de
droits), 2 fournisseurs, demandes de prix, BC, réceptions, inventaires, promesses (annulées), relances, 3 membres
désactivés, une condition de paiement désactivée. Entreprise remise en l'état : `dormantDays` 90, pas de logo, TVA non
assujettie, préfixes inchangés.
