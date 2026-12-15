# Contrat d'API — Carais API v1

- Base : `https://carais-api.onrender.com` (variable `VITE_API_BASE_URL`)
- **Les chemins de la spec incluent déjà `/api/v1`** (ex. `/api/v1/customers`) : `VITE_API_BASE_URL` = l'origine seule.
- Documentation : https://carais-api.onrender.com/docs · Spec OpenAPI 3.0 (JSON) : https://carais-api.onrender.com/docs-json
  (**protégées depuis le 21/10** : HTTP Basic, identifiant `carais` en minuscules, mot de passe fourni par l'Associé
  technique ; à mettre dans `.env.local` en `API_DOCS_USER` / `API_DOCS_PASSWORD`, jamais dans le dépôt)
- Types TypeScript : générés par `npm run api:types` → `src/shared/api/schema.d.ts`. **La spec fait foi** ; ce fichier
  n'est qu'un résumé pour s'orienter. En cas d'écart, régénérer les types et mettre ce fichier à jour.

## Règles d'intégration

| Sujet | Règle |
|---|---|
| Cookies | Toutes les requêtes avec `credentials: 'include'`. Session = cookie httpOnly `carais_sid`. |
| Origine | CORS autorisé (27/10) : `http://localhost:5173` en développement et `https://app.carais.org` (production, API sur `https://api.carais.org`). Aucune autre origine (ni `carais.org`, ni le port 4173 des E2E). |
| Montants | Entiers dans la plus petite unité de la devise. MGA = 0 décimale → `1500` = 1 500 Ar. Utiliser `company.currencyDecimals` de `/auth/me`. |
| Prix selon rôle | `purchasePrice` = `null` si le rôle ne voit pas les prix d'achat (SALES) ; `salePrice` = `null` si le rôle ne voit pas les prix de vente (WAREHOUSE). Afficher « — », jamais 0. |
| Pagination | Query `page` (≥ 1, défaut 1), `pageSize` (1–100, défaut 20). Réponse `{ items, total, page, pageSize }`. Les factures renvoient aussi `totals` (total et reste dû sur toutes les pages) ; les paiements `totalAmount`. |
| 401 | Identifiants faux, code OTP / reset invalide ou expiré ; sur une route protégée : session absente ou expirée → rediriger vers `/connexion?redirect=<page>`. |
| 403 | Action réservée à l'admin ; à la connexion : licence suspendue ou expirée. |
| 404 | Ressource introuvable : message « introuvable » + retour à la liste. |
| 409 | Uniquement à la création d'un client : client semblable dans `duplicates`. Renvoyer avec `confirmDuplicate: true` pour créer quand même. |
| 422 | Saisie invalide ou règle métier (stock insuffisant, document déjà validé, référence en double…). Corps : `{ message, errors: { champ: [messages] } }`. |
| 429 | Connexion : compte bloqué temporairement (après 5 échecs). OTP resend : trop de codes demandés dans l'heure. Afficher `message`. |
| Réveil serveur | Hébergement gratuit : ~1 min pour la 1re requête après 15 min d'inactivité. Pas de timeout court ; message « Le serveur démarre… » après 5 s. |

> Corps d'erreur décrits dans la spec depuis le 20/10 (`ErrorResponseDto` ; 409 : `DuplicateCustomerConflictDto` /
> `DuplicateSupplierConflictDto`), conformes à la forme constatée le 17/10/2026 :
> `{ statusCode, message, error?, errors?: Record<string, string[]>, duplicates?: unknown[] }` (champs imbriqués :
> `lines.0.quantity`). `message` et les messages de `errors` (422) sont en français depuis le 20/10 ; un `{id}` qui
> n'est pas un UUID répond 400 « Identifiant invalide. » (21/10). Le parseur (`shared/api/errors.ts`) est tolérant
> et testé.

## Parcours de connexion

```
POST /api/v1/auth/login { identifier, password, country?: "MG", rememberMe?: boolean }
 ├─ { status: "authenticated", user }                → GET /auth/me → redirection selon rôle
 └─ { status: "otp_required", challengeId, channel: "sms"|"email", destination: "+261 ••• •• 567" }
      → étape « code » de /connexion : « Code envoyé par SMS au +261 ••• •• 567 » (6 chiffres)
      → POST /api/v1/auth/otp/verify { challengeId, code, rememberDevice?: true } → user
      → POST /api/v1/auth/otp/resend { challengeId } → nouveau challengeId (429 si trop de demandes)
```
- `rememberDevice` (défaut true) évite le code sur cet appareil pendant un certain nombre de jours.
- **Canal du code (vérifié le 30/10)** : compte avec e-mail → code par **e-mail** (`channel: "email"`, connexion, renvoi,
  mot de passe oublié) ; compte sans e-mail (anciens comptes, dont l'admin de test) → code par **SMS** (`channel: "sms"`).
  Un compte de test doit donc avoir une adresse réellement reçue (les `@example.com` ne reçoivent rien).
- Pour retester le parcours OTP : `POST /api/v1/auth/logout-all` (ferme toutes les sessions et oublie les appareils).
- `identifier` = e-mail ou téléphone ; `country` (ISO 2 lettres) sert aux numéros sans `+`.
- **`devCode`** (20/10) : la connexion, l'OTP (`OtpChallengeDto`) et le mot de passe oublié peuvent renvoyer le code en
  clair « seulement sur un serveur de test (`OTP_DEV_EXPOSE=true`) ». Le front ne le lit **jamais** (règle 9) ; il doit
  être désactivé en production.

### `GET /api/v1/auth/me` (source de vérité de la session)
`id`, `fullName`, `email | null`, `phone | null`, `role: ADMIN | SALES | WAREHOUSE | MANAGER`,
`sessionTimeoutMinutes: 30 | 60 | 120 | 240 | null` (null = jamais → pas de déconnexion auto),
`company: { id, name, logoUrl | null, vatSubject, country, currency, currencyDecimals }`.
**Pas de formule** (`plan`, `modules`, `allowedRoles`) : elle n'est que dans `GET /company` (27/10, question posée).
Le front ignore `sessionTimeoutMinutes` : déconnexion après 30 minutes pour tous (cahier §5.2).

## Endpoints disponibles (spec au 30/10/2026, types régénérés le 02/11 : 140 chemins, 184 opérations)

> Dont 29 chemins `/platform/*` : back-office de l'équipe Carais (rôles `OWNER` / `STAFF`), **hors de ce front**.
> Toute la V1 est en place côté API depuis le 20/10 et a été vérifiée en réel, écritures comprises, le 20/10 et le
> 21/10 (rapports dans `docs/reports/`), puis en lecture seule le 27/10 (0 écart entre réponses et spec). Les
> constats ci-dessous sont à jour au 27/10 ; la date indique quand une règle a été relevée.

**Santé** : `GET /health`

**Authentification** : `POST /auth/login` · `POST /auth/otp/verify` · `POST /auth/otp/resend` · `POST /auth/logout` ·
`POST /auth/logout-all` · `GET /auth/invitations/{token}` · `POST /auth/invitations/accept` ·
`POST /auth/password/forgot` · `POST /auth/password/reset` · `GET|PATCH /auth/me` · `POST /auth/me/password` ·
`POST /auth/me/contact-change` · `POST /auth/me/contact-change/resend` · `POST /auth/me/contact-change/verify`
(`PATCH /auth/me` : `fullName` et `sessionTimeoutMinutes` seulement, délai **par utilisateur** ; `POST /auth/me/password` :
204, ferme les autres sessions, 422 sur `currentPassword` si l'actuel est faux ; `POST /auth/logout-all` : 204, ferme
aussi la session courante. **Changement de téléphone ou d'e-mail** (19/10) : `{ field: phone|email, value, country?,
currentPassword }` → `OtpChallengeDto`, le code part sur la **nouvelle** valeur (spec du 30/10 : pour un **numéro**, il part à l’e-mail du compte, non vérifié en réel) ; le mot de passe est vérifié en premier
(422 sur `currentPassword`, aucun code envoyé) ; `verify { challengeId, code }` → `AuthUserDto` (401 si code faux) ;
l'ancien identifiant reste valable jusqu'au code)

**Équipe (admin)** : `GET|POST /users` · `PATCH /users/{id}` (dont désactivation) · `POST /users/{id}/invitation`
(constaté le 18/10 : `GET /users` n'est pas paginé ; la création exige un **e-mail** depuis le 30/10 (422 sur `email` : « L’e-mail est obligatoire : les codes de connexion
sont envoyés par e-mail. »), le téléphone devient facultatif (identifiant et invitation WhatsApp) ;
un numéro déjà pris donne 422 sur `phone` ; la réponse contient `invitation { invitationUrl, whatsappUrl | null, message,
expiresAt }` : l'API **n'envoie rien**, l'administrateur transmet le lien (règle retenue pour la V1, décision du 19/10). Le lien a la forme `/invitation?token=…`,
valable 72 h. `phone` et `email` de `UpdateUserDto` sont nullables, mais l'e-mail ne peut plus être effacé depuis le 30/10 (422,
même message). Front adapté le 02/11 : e-mail obligatoire en premier (création et modification), téléphone facultatif
(identifiant et invitation WhatsApp). 6 comptes de l'entreprise de test n'ont pas d'e-mail (dont l'admin) : ils reçoivent
encore leur code par SMS, et la modification de leurs coordonnées demande d'ajouter un e-mail.)

**Paramètres** : `GET|PATCH /company` · `GET /company/document-sequences` · `PATCH /company/document-sequences/{type}` ·
`GET|POST /product-categories` · `PATCH|DELETE /product-categories/{id}` · `GET|POST /units` · `PATCH|DELETE /units/{id}` ·
`GET|POST /payment-terms` (`includeInactive=true` pour les désactivées) · `PATCH /payment-terms/{id}`
· `GET|POST|DELETE /company/logo`
(constaté le 18/10 et le 19/10 : taux de TVA **décimal voulu** (20,5 ; confirmé par l'Associé technique le 19/10), le front
accepte 2 décimales ;
préfixe obligatoire (vide → 422) et **unique** entre types de documents (422 « déjà utilisé ») : 20 caractères, lettres,
chiffres et `- _ / .` ; `padding` de 1 à 10 ; `nextNumber` modifiable **vers le haut seulement** (422 « ne peut pas
revenir en arrière (minimum N) ») ; **`yearly`** (30/10) : année après le préfixe (`F-2026-0001`), compteur remis à 1
chaque 1er janvier ; constaté le 02/11 : les 8 types sont en annuelle dans l'entreprise de test, et repasser en continue
sans avancer le compteur donne 422 sur `nextNumber` (« Le numéro INV-0001 existe déjà. Choisissez un numéro plus
grand. ») ; **`acceptedPaymentMethods`** (30/10) sur l'entreprise, au moins un (422 « Choisissez au moins un moyen de
paiement. »), affichés sur les factures ; nom de catégorie ou d'unité en double → 422 sur `name` ; suppression d'une unité ou
catégorie utilisée → 422 ; une seule condition par défaut, qui ne peut pas être désactivée (422 sur `isActive`). **Logo** :
multipart `file`, PNG ou JPEG, **2 Mo** au plus, 16 à 4 000 px de côté (422 en français sur `file`) ; la réponse
est `CompanyDto` avec `logoUrl` **relatif** et versionné (`/api/v1/company/logo?v=…`, à résoudre sur l'origine de l'API,
cache `immutable`) ; `DELETE` remet `logoUrl` à null, `GET` répond alors 404.
`CompanyDto` porte aussi `dormantDays` (30, 60 ou 90 : délai d'un produit dormant) et, depuis le 27/10, la **formule**
(`plan`, `modules`, `allowedRoles`, voir § Écarts). Unités : `allowDecimals` (quantités à virgule ou entières,
422 « Quantité entière attendue… » sur toute saisie décimale d'une unité entière))

**Clients** : `GET /customers` (paginé ; `q` nom/tél/NIF, `salesRepId`, `city`, `isActive`, `withBalance`, `overdue`,
`creditStatus: NONE|OK|NEAR|OVER` (21/10, aussi renvoyé par ligne),
`sort: name|createdAt|city|phone|balance|overdueAmount|salesRep|status|creditStatus`, `order: asc|desc`) · `POST /customers` (409 doublon : `duplicates: [{ id, name, phone }]`) · `GET /customers/sales-reps` ·
`GET|PATCH /customers/{id}` · `POST /customers/{id}/contacts` · `PATCH|DELETE /customers/{id}/contacts/{contactId}`

**Produits** : `GET /products` (paginé ; `q` nom/référence/code-barres, `categoryId`, `stockStatus: IN_STOCK|LOW|OUT|TO_ORDER`,
`isActive`, `dormant=true` (21/10), `sort: name|reference|stockQuantity|stockStatus|salePrice|purchasePrice|createdAt`) ·
`POST /products` (prix absent = 0 ; 422 référence en double) · `GET /products/summary` (compteurs des actifs, dont
`dormantCount`, + valeur du stock) · `GET|PATCH /products/{id}` (`isDormant`, `lastSaleDate`, `unit.allowDecimals` ;
`salePrice: null` → 422 depuis le 21/10, le front n'envoie jamais null) · `GET|POST|DELETE /products/{id}/photo`
(multipart `file`, mêmes limites que le logo ; `photoUrl` relatif et versionné)

**Stock** : `GET /stock/movements` (paginé ; `productId`, `type` dont `INITIAL` = stock de départ depuis le 20/10,
`from`/`to` en dates ISO `AAAA-MM-JJ`) ·
`POST /stock/adjustments` (quantité signée : positive = ajout, négative = retrait ; motif obligatoire)

**Inventaires** : `GET|POST /inventories` · `GET /inventories/{id}` · `PATCH /inventories/{id}/lines/{lineId}` ·
`POST /inventories/{id}/validate` · `POST /inventories/{id}/cancel`
(constaté le 18/10 : un seul inventaire en cours par périmètre, sinon 422 sur `categoryId` ; depuis le 21/10, un écart
peut être compté sans motif, le motif n'étant exigé qu'à la validation (422 « n écart(s) sans motif : … ») ; la
validation exige toutes les lignes comptées, sinon 422 sur `lines`, et crée un mouvement `INVENTORY` par écart ;
l'annulation exige un motif (`CancelInventoryDto`, renvoyé dans `cancelReason`) ; un inventaire clos refuse le PATCH ;
`allowDecimals` sur chaque ligne)

**Devis** : `GET|POST /quotes` · `GET|PATCH /quotes/{id}` · `POST /quotes/{id}/send|accept|refuse|cancel|duplicate` ·
`POST /quotes/{id}/convert` (→ commande) · `GET /quotes/{id}/pdf`
(constaté le 19/10, devis de test D-0001 à D-0004) :
- **Liste** : `q` = numéro ou nom du client, `status`, `customerId`, `salesRepId`, `from`/`to` (date du devis, ISO) ; tri
  imposé (plus récent d'abord) ; `totals { count, subtotal, total }` de la sélection (21/10) ; **`counts`** par statut
  (30/10, voir § Compteurs) ; `{id}` non UUID → **400**.
- **Numéro attribué dès la création**, brouillon compris (préfixe des paramètres) ; il reste pris si le devis est annulé.
- **Défauts** : date = aujourd'hui, validité = +30 jours, description / unité / prix = ceux du produit, TVA du produit
  sinon de l'entreprise, **forcée à 0 si l'entreprise n'est pas assujettie** ; commercial = celui du client (un admin
  n'est pas assigné) ; changer de client remet le commercial du nouveau client ; `terms` reste null (le PDF affiche
  alors les conditions générales de l'entreprise).
- **Quantités décimales** acceptées (2,5 ; 0,333) ; prix entiers ≥ 0 ; ligne libre = `description` + `unitPrice` obligatoires.
- **Calculs** (vérifiés au franc près) : brut = arrondi(qté × PU), demi vers le haut ; remise de ligne en % =
  arrondi(brut × % / 100), en montant = sur **toute la ligne** ; `lineSubtotal` = brut − remise ; remise globale en % =
  arrondi(sous-total × %) ; elle est répartie au prorata des lignes et la TVA de chaque ligne est arrondie sur sa base
  remisée ; `total` = sous-total − remise globale + Σ TVA. `lineTotal` = `lineSubtotal` (HT).
- **Acceptés à tort** : remise en montant supérieure à la ligne (ramenée à 0 Ar, sans erreur) ; `discountValue` sans
  `discountType` (ignoré). Un motif fait d'espaces est refusé (422) depuis le 21/10.
- **TVA figée à l'écriture** : un devis garde sa TVA si l'entreprise devient non assujettie (et inversement).
- **Transitions** : brouillon → envoyé (`send`) ; brouillon ou envoyé → accepté ; envoyé → refusé (motif facultatif,
  stocké dans `cancelReason`) ; brouillon / envoyé / accepté → annulé (motif obligatoire) ; refusé ou annulé : plus
  rien, sauf `duplicate` (nouveau brouillon daté du jour, nouveau numéro) ; seul un brouillon se modifie (422 sinon) ;
  `convert` exige envoyé ou accepté (non testé en réel : il crée une commande).
- **Expiration** : un devis envoyé dont la validité est passée garde `status: SENT` avec `isExpired: true` ;
  le filtre `status=EXPIRED` renvoie ces devis depuis le 21/10.
- **Journal** (`activity`) : `created`, `updated` (`details.total`), `status_changed` (`from`, `to`, `reason`).
- **PDF** : `application/pdf`, demande la session (cookie) ; `Content-Disposition` non lisible depuis le front (CORS) ;
  contient le montant en lettres, les conditions et mentions de l'entreprise, un filigrane « ANNULÉ » ; couleurs
  bleues (pas celles de Carais).

**Commandes** : `GET|POST /sales-orders` · `GET|PATCH /sales-orders/{id}` · `POST /sales-orders/{id}/cancel` ·
`POST /sales-orders/{id}/invoice` (→ facture brouillon) · `GET /sales-orders/{id}/pdf` (21/10)
(**testé de bout en bout le 19/10 : fonctionne**, C-0001 à C-0003, BL-0001 à BL-0003) :
- `POST /quotes/{id}/convert` reprend lignes, remises, totaux, notes, référence client ; le devis passe `CONVERTED`
  avec `salesOrder`, la commande garde `quote`. Commande directe (`POST /sales-orders`) : mêmes règles de lignes que
  les devis ; une quantité supérieure au stock est acceptée (aucun blocage avant la livraison).
- Statuts : `CONFIRMED` → `PARTIALLY_DELIVERED` → `DELIVERED`, pilotés par les BL validés ; lignes avec
  `deliveredQuantity`, `preparedQuantity` (BL préparés), `remainingQuantity`. Une commande ne se modifie plus dès
  qu'elle a un BL (même préparé) ; elle ne s'annule plus dès qu'elle est livrée en partie.
- Annulation (motif obligatoire) : le devis d'origine redevient `ACCEPTED` (transformable à nouveau) et **la commande
  perd son lien `quote`** (le journal garde « D-0005 »).
- Facture : `POST /sales-orders/{id}/invoice` → brouillon (`number: null`), échéance selon la condition du client ;
  une seule facture par commande (422 tant qu'un brouillon existe). Depuis le 30/10, la commande (liste et fiche) porte
  **`invoice { id, number | null, status }`**, factures annulées exclues : utilisé par le front depuis le 02/11 (fiche,
  chaîne documentaire, actions « Facturer » et « Annuler »). Une commande avec un brouillon de facture reste
  modifiable ; son annulation est refusée (422 « Supprimez d'abord le brouillon de facture », 21/10).
- Liste : mêmes filtres que les devis, `totals` de la sélection (21/10) ; `total` vaut `null` pour le magasinier.
  PDF de commande disponible depuis le 21/10.

**Bons de livraison** : `GET|POST /delivery-notes` · `GET|PATCH /delivery-notes/{id}` ·
`POST /delivery-notes/{id}/validate` (sortie de stock) · `POST /delivery-notes/{id}/cancel` · `GET /delivery-notes/{id}/pdf`
(filtre `salesRepId` depuis le 21/10 ; création refusée au commercial ;
constaté le 19/10 : BL depuis une commande, partiel ou « tout le reste » sans `lines` ; 422 au-delà du reste à livrer ;
`availableStock` par ligne ; validation = sortie de stock `OUT` liée au BL, refusée sans rien enregistrer si le stock
manque ; un BL livré ne s'annule plus ; annuler un BL préparé libère la quantité)

**Factures** : `GET|POST /invoices` · `GET|PATCH|DELETE /invoices/{id}` (brouillon seulement) ·
`POST /invoices/{id}/validate` (numéro définitif) · `POST /invoices/{id}/cancel` (admin, motif) · `GET /invoices/{id}/pdf`
(`totals` exclut les brouillons et les annulées ; un brouillon ne s'annule pas, il se supprime : 422 sinon, 21/10)

**Paiements** : `GET /payments` · `POST /invoices/{id}/payments` · `POST /payments/{id}/cancel`
(encaisser : administrateur, gestionnaire et commercial ; annuler un paiement : refusé au commercial, 21/10 ; le front le
réserve à l'administrateur depuis le 24/11 ; annuler une facture qui a un paiement actif : refusé, message affiché). Depuis le
02/11, l'écran « Encaisser » ne propose que les moyens acceptés par l'entreprise (`acceptedPaymentMethods` de
`GET /company`, décision de Prince) ; si la route est refusée au rôle, les 7 moyens restent proposés (droit de lecture
de `GET /company` par le commercial et le gestionnaire **non vérifié** : sessions de recette expirées).

**Fournisseurs** (18/10) : `GET /suppliers` (paginé ; `q` nom/tél/NIF/e-mail, `city`, `productId` = fournisseurs d'un
produit, `isActive`, `sort: name|createdAt|city`) · `POST /suppliers` (409 « fournisseur semblable » → `confirmDuplicate`) ·
`GET|PATCH /suppliers/{id}` (`isActive: false` = désactiver, jamais de suppression) · `POST /suppliers/{id}/contacts` ·
`PATCH|DELETE /suppliers/{id}/contacts/{contactId}` · `PUT|DELETE /suppliers/{id}/products/{productId}`
(produit fourni + `supplierReference` ; **aucun prix** sur ce lien ; fiche : `paymentTerm`, `nif`, `stat`, `notes`)

**Demandes de prix** (20/10 ; lecture ouverte au magasinier depuis le 21/10) : `GET|POST /price-requests` (`q` numéro, `status`, `supplierId`,
`productId`) · `GET|PATCH /price-requests/{id}` · `POST …/send` · `POST …/close` · `POST …/cancel` (motif) ·
`PUT …/suppliers/{supplierId}/offer` (`prices[{ lineId, unitPrice }]`, `deliveryDays`, `conditions` ; remplace l'offre
précédente ; produit absent = non proposé) · `POST …/suppliers/{supplierId}/decline` · `GET …/comparison` (`cheapest`,
`fastest`, `bestPerLine` avec un bon de commande par fournisseur, `bestSupplierId` par ligne) ·
`POST …/purchase-orders` (`mode: supplier | best_per_line`, `lineIds`, `expectedDate` → BC brouillons aux prix des
offres) · `GET …/pdf?supplierId=&download=` (PDF **sans prix**, adressé à un fournisseur).
Statuts : `DRAFT | SENT | CLOSED | CANCELLED` ; par fournisseur : `PENDING | ANSWERED | DECLINED`.

**Bons de commande fournisseur** (20/10) : `GET|POST /purchase-orders` (`q`, `status`, `supplierId`, `productId`,
`from`/`to`) · `GET|PATCH /purchase-orders/{id}` (brouillon seulement) · `POST …/send` · `POST …/cancel` (motif, si
rien n'est reçu) · `GET …/pdf`. Statuts `DRAFT | SENT | PARTIALLY_RECEIVED | RECEIVED | CANCELLED` (= cahier). Lignes :
prix par défaut = prix d'achat de référence, TVA par défaut comme les ventes ; `receivedQuantity` / `remainingQuantity`
par ligne. `totals` de la sélection et `counts` par statut sur la liste. **Depuis le 30/10** (front le 02/11) : **lignes
libres** (`productId` absent, `description` et `unitPrice` obligatoires, `unitLabel` facultatif ; `product: null`,
reste à recevoir 0 : jamais reçues en stock), **remise par ligne** et **remise globale** (`discountType` /
`discountValue`, réponse `subtotal`, `discountAmount`, `vatAmount`). Vérifié en réel le 02/11 (BC-2026-0001, annulé
« Test ») : 7 Sac × 30 000 − 12,5 % + transport 45 000 − 5 000 Ar, remise globale 5 % → sous-total 223 750,
remise 11 188 (demi arrondi vers le haut), total 212 562 Ar : mêmes règles que les ventes, au franc près.

**Réceptions** (20/10) : `GET|POST /goods-receipts` (`q`, `status`, `purchaseOrderId`, `supplierId`, `from`/`to`) ·
`GET|PATCH|DELETE /goods-receipts/{id}` (brouillon) · `POST …/validate` (entrée en stock, prix d'achat de référence =
dernier prix payé, BC reçu en partie ou en totalité). Sans `lines` à la création : tout le reste est prérempli ;
`quantityReceived` (0 = rien reçu) + `discrepancyNote` par ligne. Statuts `DRAFT | VALIDATED`.

**Prix d'achat** (20/10) : `GET /purchase-prices` (paginé ; `productId`, `supplierId`, `from`/`to`) ·
`GET /purchase-prices/products/{productId}` (prix de référence + par fournisseur : dernier, min, max, nombre d'achats).

**Recouvrement** (20/10) : `GET /collection/summary` (total dû, en retard, ancienneté `1-30 | 31-60 | 61-90 | 90+`,
promesses en attente / du jour / non tenues sur 30 jours, agenda du jour) · `GET /collection/customers` (**par
client**, pas par facture ; `q`, `salesRepId`, `overdueOnly`, `minDaysOverdue`, tri `overdueAmount | balance |
daysOverdue | lastActionDate | nextActionDate | name` ; dernière action, prochaine action, promesse en attente) ·
`GET /collection/agenda` (`FOLLOW_UP | PROMISE_DUE | PROMISE_BROKEN`, `isLate`) · `GET /invoices/{id}/reminder`
(aperçu du message rempli + `whatsappUrl`, modèle suggéré selon le retard, sans rien enregistrer) ·
`POST /invoices/{id}/reminders` (`channel: WHATSAPP | COPY`, message modifiable, prochaine action ; enregistré dans
l'historique) · `GET|POST /customers/{id}/collection-actions` (appel ou note) · `POST /customers/{id}/payment-promises`
(422 si date passée ou montant > reste dû) · `GET /payment-promises` · `POST /payment-promises/{id}/cancel` (motif).
Promesses : `PENDING | KEPT | BROKEN | CANCELLED`, calculées par l'API. **Modèles de relance** :
`GET|POST /reminder-templates`, `PATCH|DELETE /reminder-templates/{id}` (`minDaysOverdue`, `isActive`, variables
vérifiées : 422 si inconnue). Factures : `isOverdue` + `daysOverdue` (pas de statut « En retard »), filtre `overdue`.
**Par facture** (21/10, utilisé par `/a-encaisser`) : `GET /invoices?overdue=true&minDaysOverdue=&maxDaysOverdue=` +
`collection { reminderCount, lastAction { type, channel, date }, nextActionDate }` par ligne ; `sort` refusé (422).
Depuis le 30/10 (front le 02/11) : **`overdue=false`** = à payer pas encore échues (« À venir » de la maquette 04) et
**`status` multiple** (`?status=ISSUED&status=PARTIALLY_PAID` ou `?status=ISSUED,PARTIALLY_PAID`, les deux vérifiés le
02/11 : « Toutes » les impayées).

**Dashboard** (20/10) : `GET /dashboard?from=&to=` (défaut : mois en cours ; période précédente fournie ; sections
`null` selon le rôle : `sales` pas le magasinier, `margin` administrateur seulement depuis le 21/10 (`top-products?
sort=margin` → 422 pour les autres), `stock` et `purchases` pas le commercial ; le commercial ne voit que ses ventes ;
le magasinier y a accès côté API, le front le renvoie vers le stock (cahier §2.1) ; période en minuit **UTC**, pas
`Indian/Antananarivo` (toujours le 27/10)) · `GET /dashboard/sales-chart` (`granularity: day | week | month`) ·
`GET /dashboard/top-products` (`limit`, `sort: revenue | quantity | margin`) · `GET /dashboard/top-customers` ·
`GET /dashboard/sales-reps` · `GET /dashboard/stock-alerts` (ruptures d'abord, quantité en commande).
Branché le 21/10 (accueil) et vérifié en réel (admin) : `sales`, `margin`, `stock` (dont `dormantCount`), `purchases`
(`ordered` = achats de la période) ; `period.previousFrom/To` = période précédente de même durée ; graphique par mois
avec `margin` pour l'administrateur ; `top-products` renvoie `unit` (nom) ; `sales-reps` a une ligne `salesRep: null`
(ventes sans commercial).

Motifs : `ReasonDto` (`reason` obligatoire) pour l'annulation d'un devis, d'une commande, d'un BL, d'une facture,
d'un paiement, d'une demande de prix, d'un BC et d'une promesse ; `OptionalReasonDto` pour le refus d'un devis ;
`CancelInventoryDto` (motif obligatoire) pour un inventaire.

Historique d'un client : `GET /customers/{id}/timeline` (20/10 ; paginé, `types` séparés par des virgules : `QUOTE,
SALES_ORDER, DELIVERY_NOTE, INVOICE, PAYMENT, REMINDER, CALL, NOTE, PROMISE`, `from`/`to` ; lien vers le document).
Journal d'un document : `activity[]` (`action`, `details`, `user`, `createdAt`) dans la fiche d'un devis, d'une
commande, d'un BL, d'une facture, d'une demande de prix, d'un BC et d'une réception.
Noms d'action constatés le 21/10 (non énumérés par la spec) : `created`, `updated`, `status_changed` (`from`, `to`),
`cancelled` (`reason`) partout ; devis `converted` (`salesOrder`) ; commande `delivered` (`status`, `deliveryNote`) ;
BL `created` avec `invoice` + `automatic: true` quand une facture directe le crée ; facture `validated` (`number`),
`payment_added` / `payment_cancelled` (`amount`, `method`), `reminder_sent` (`channel`, `template`) ; demande de prix
`offer_recorded` / `offer_declined` (`supplier`), `orders_created` (`purchaseOrders: ['BC-0001', …]`) ; BC
`status_changed` avec `goodsReceipt` ; réception `validated`.

### Compteurs par statut (`counts`, spec du 30/10, vérifiés le 02/11)

Devis, commandes, BL, factures et BC renvoient `counts { all, <STATUT>: n }` ; factures en plus `overdue` (en retard) et
`upcoming` (à venir). Constaté sur l'API réelle : les compteurs suivent la recherche (`q`), le commercial, le client et la
période, mais **pas** le filtre d'état (`status`, `overdue`) ni la tranche de retard (`minDaysOverdue`) : ils servent
tels quels aux pastilles. Devis : `SENT` exclut les devis expirés (comptés dans `EXPIRED`). Front : pastilles avec
compteurs sur les 5 listes (02/11), « À encaisser » lit les compteurs par une page d'une ligne.

## Écarts entre l'API et le cahier V1 (état au 02/11/2026)

Historique des vérifications : `docs/reports/2026-10-20-verification-api-v1.md` (toutes les opérations, écritures
comprises, 3 rôles : 11 anomalies, 9 droits différents du cahier) et `docs/reports/2026-10-21-verification-api-v1.md`
(anomalies 2 à 11 corrigées, manques livrés). Le 27/10 (admin, lecture seule, `api.carais.org`) : 35 routes GET et
16 fiches conformes à la spec, 0 écart.

### Spec du 30/10 : intégrée au front le 02/11

Types régénérés le 02/11 (184 opérations, comme le 27/10 ; 22 erreurs de typage corrigées). Intégré : e-mail
obligatoire des membres, compteurs par statut, factures « À venir » et statuts multiples, lien commande → facture,
lignes libres et remises des BC, numérotation annuelle, moyens de paiement acceptés (voir les sections ci-dessus).
Changement de téléphone : le code part à l'e-mail du compte (texte du profil adapté). Dashboard :
`sales.openOrders.amount` est en **TTC** (question du 21/10 réglée).
**Reste à intégrer** : la formule dans `/auth/me` (`company.plan`, `modules`, `allowedRoles`, lisible par tous les
rôles) : menus, accueil et rôles proposés selon la formule (§ Formules).

### Nouveau le 27/10 : formules (à intégrer)

`GET /company` renvoie `plan: ESSENTIAL | PRO | BUSINESS`, `modules` et `allowedRoles` :

| Formule | Modules en plus | Rôles disponibles |
|---|---|---|
| Essentiel | — (ventes, clients, stock, dashboard) | ADMIN, SALES |
| Pro | `COLLECTION` (recouvrement) | + MANAGER |
| Business | + `PURCHASES` (achats et fournisseurs) | + WAREHOUSE |

Le front ne les gère pas encore (menus, accueil, rôles proposés à l'invitation). Questions posées : la formule n'est pas
dans `/auth/me` (qui peut lire `GET /company` ?) ; réponse de l'API pour un module hors formule (403 ? 404 ?) et pour
une invitation avec un rôle non inclus. Entreprise de test : `BUSINESS`.

### Toujours absent

- **Recherche globale**, **notifications** (cloche), **export CSV** : aucun endpoint ; faits côté front le 28/10 (ci-dessous).
- **PDF partageable par lien** : tout PDF exige la session (401 sans cookie) ; partage du fichier seulement.

### Fait côté front avec l'API actuelle (28/10)

- Export CSV : la liste filtrée relue par pages de 100 (5 000 lignes au plus), fichier produit dans le navigateur.
- Recherche globale : requêtes parallèles `q=` (5 résultats) sur clients, produits, fournisseurs, devis, commandes,
  factures, BL et BC, selon le rôle ; une requête par rubrique dès 2 caractères.
- Cloche : `collection/summary` + `products/summary` + `GET /customers?creditStatus=OVER&pageSize=1` (total),
  rechargés toutes les 5 minutes et après chaque écriture.

### Anomalies encore ouvertes

- ~~**`devCode`** (code OTP en clair) renvoyé par la connexion~~ : **n'est plus renvoyé** (constaté le 30/10 sur la
  connexion d'un compte QA). Les comptes de test doivent désormais recevoir leur code ou passer par un appareil reconnu.
- Dashboard : périodes en minuit **UTC** (`2026-10-01T00:00:00.000Z`) au lieu de `Indian/Antananarivo` (ventes de 0 h à
  3 h comptées sur la mauvaise journée).
- Une unité peut devenir « entière » alors que des produits ont un stock décimal (« Pièce » avec 148,5 et 40,5 le
  27/10) : le comptage juste de ces produits devient impossible.
- `POST /auth/me/contact-change/resend` répond 429 juste après l'envoi (délai minimal non documenté).
- Messages 422 dans un ordre trompeur (02/11) : une ligne libre de BC sans désignation renvoie d'abord « 255 caractères
  maximum. », puis « La désignation est obligatoire… » ; un membre sans e-mail, le bon message puis « 255 caractères
  maximum. » et « Adresse e-mail invalide. ». Le front affiche le premier message : il contrôle ces champs avant l'envoi.
- Message de blocage au pluriel approximatif : « Compte bloqué pendant 15 minute(s). ».

### Droits : API et cahier §2.1

Conformes au cahier depuis le 21/10 : BL refusé au commercial, inventaires lisibles par le commercial, demandes de
prix lisibles par le magasinier, marge `null` pour le gestionnaire, annulation d'un paiement ou d'une facture refusée
au commercial, prix d'achat / de vente masqués selon le rôle, commercial limité à ses clients et documents.

Encore plus permissifs que le cahier (le front applique le cahier, à trancher avec l'Associé technique) :
- le commercial peut relancer, noter un appel et créer une promesse (cahier : recouvrement en lecture) ;
- le magasinier a un dashboard (stock et achats) (cahier : aucun accès) ;
- le gestionnaire peut créer des modèles de relance (cahier : paramètres réservés à l'administrateur).

Non décrits par la spec : qui valide ou annule un inventaire (le front : administrateur seulement).

### Autres points à confirmer

- **Photos produit** (24/11) : la liste du stock affiche une vignette de 40 px, mais l'API ne sert que l'image d'origine
  (jusqu'à 2 Mo) : une vignette (`GET /products/{id}/photo?size=…` ou `thumbnailUrl`) éviterait de charger plusieurs Mo
  par page en 3G/4G.
- **Interlocuteurs** (24/11) : le front exige un téléphone ou un e-mail (« Indiquez un téléphone ou un e-mail. ») pour
  les clients **et** les fournisseurs (formulaire commun) ; la spec ne le dit pas : la règle vaut-elle aussi côté API pour
  les fournisseurs ?

- Lien d'invitation construit sur `http://localhost:5173` : en production, il devra pointer vers `app.carais.org`.

## Pièges connus

- **Cookie tiers** : front sur `localhost`, API sur `onrender.com` → le cookie est « tiers ». Si la connexion réussit
  mais que `/auth/me` renvoie 401 (Safari, Firefox strict, navigation privée), activer le proxy Vite
  (`VITE_API_BASE_URL=` vide + `server.proxy['/api']`, voir `docs/architecture.md`). En production : front sur
  `https://app.carais.org` (autorisé par le CORS depuis le 21/10, pas encore en ligne le 27/10) et API sur
  `https://api.carais.org` (même site : cookie « premier partie », `VITE_API_BASE_URL=https://api.carais.org`).
- `localhost` ≠ `127.0.0.1` pour le CORS : toujours ouvrir `http://localhost:5173`.
- Les montants de liste (`totals`) couvrent **toutes** les pages, pas seulement la page affichée.
- `PATCH /customers/{id}` : la spec donne à `type` une valeur par défaut (`COMPANY`), le backend ne l'applique pas
  (vérifié le 17/10) ; les types générés l'exigent, on renvoie donc le `type` actuel. Téléphones renvoyés en E.164 (`+261331234567`) : affichage via `shared/lib/format/phone.ts`.
