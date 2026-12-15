# Rapport de recette — Carais V1 (frontend)

Recette du 29/10/2026 · référentiel : cahier des charges frontend V1 (v1.0 du 01/01/2026, « MadaBusiness OS » = Carais)
· front `Carais-UI` en local (`http://localhost:5173`, dossier sans dépôt git) · API réelle
`https://carais-api.onrender.com` (entreprise « Entreprise Test », formule BUSINESS) · navigateur Chromium (Playwright).

## Verdict : GO AVEC RÉSERVES

L'application est solide là où une V1 casse d'habitude : la matrice des droits est respectée sur les 48 écrans pour les
4 rôles, sans fuite de prix d'achat, de marge ou de montant de vente (écran, DOM, réponses de l'API, export CSV), la chaîne
devis → commande → BL → facture → paiement fonctionne sur l'API réelle avec des totaux exacts, et les 4 états de chaque
écran sont en place. Elle n'est pourtant **pas ouvrable telle quelle à des testeurs externes** : elle n'est hébergée
nulle part (l'API n'accepte que `localhost:5173` et `app.carais.org`), l'API renvoie encore le code SMS en clair, et
cinq anomalies majeures (S2) restent ouvertes, dont une performance mobile très en dessous du seuil (46–50 sur les
pages connectées). Aucune anomalie bloquante (S1) n'a été trouvée : après la liste courte de la section 7, on peut
ouvrir aux testeurs en leur annonçant les limites connues.

### Suivi des corrections (30/10/2026)

| Condition (section 7)                            | État                                                                  | Preuve                                                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1. Hébergement sur `app.carais.org`              | ouvert (reporté par Prince)                                           | —                                                                                                                   |
| 2. `devCode` coupé côté API                      | **résolu côté API** : absent de la réponse de connexion               | appel de connexion d'un compte QA le 30/10                                                                          |
| 3. Identifiants réels retirés des tests (QA-003) | **corrigé** ; reste à changer le mot de passe du compte admin de test | `grep` : 0 occurrence dans `src/`                                                                                   |
| 4. Fiche commande à 768 px (QA-002)              | **corrigé** (12 grilles en `grid-cols-1`)                             | `evidence/phase5/fix-order-detail-768.png` ; 7 fiches × 4 largeurs sans débordement                                 |
| 5. Inactivité partagée entre onglets (QA-009)    | **corrigé** (`src/shared/auth/idle-timer.ts`)                         | 8 tests unitaires ; `auth.spec` « deux onglets » vert, rouge sans le correctif (`evidence/phase7/fix-idle-run.log`) |

Après correction : 3 anomalies S2 front restent ouvertes (QA-001 performance, QA-004 sélection de colonnes ; QA-003
en partie, tant que le mot de passe n'est pas changé). Traçabilité : 139 vérifiées, 37 partielles, 3 en échec.

## 1. Tableau de bord

| Indicateur                                                                                | Valeur                                                                                |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Exigences atomiques tracées (`qa/traceability.csv`)                                       | **194**                                                                               |
| Vérifiées (conformes, preuve à l'appui)                                                   | **136** (70 %)                                                                        |
| Partiellement vérifiées                                                                   | 38 (20 %)                                                                             |
| En échec                                                                                  | **5** (3 %)                                                                           |
| Non testées                                                                               | 7 (4 %)                                                                               |
| Non testables dans cet environnement                                                      | 2 (1 %)                                                                               |
| Non livrées                                                                               | 6 (3 %)                                                                               |
| **Couverture du cahier** (exigences avec un résultat observé : vérifié, partiel ou échec) | **179 / 194 = 92 %**                                                                  |
| Anomalies (`qa/anomalies.csv`)                                                            | 35 : **0 S1 · 5 S2 · 16 S3 · 12 S4** côté front + 2 côté API (1 S2, 1 S3 à confirmer) |
| Écrans × rôles × largeurs balayés                                                         | 48 écrans × 8 passages = 384 vues, 0 écart d'accès                                    |
| Tests automatisés écrits pour la recette                                                  | 8 fichiers dans `qa/e2e` (rejouables, API réelle)                                     |

Exécutions de la recette (journaux dans `qa/evidence/`) :

| Suite                                            | Résultat                                                                         | Commentaire                                                            |
| ------------------------------------------------ | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| typecheck · lint · Vitest · build · size-limit   | ✅ · ✅ · ✅ 586/586 · ✅ · ✅ 207,6 Ko                                          | Prettier : 4 fichiers non formatés                                     |
| `crawl.spec` (accès, débordements, console, axe) | 384 vues, 0 écart d'accès                                                        | 1 débordement (768 px), 1 erreur console, 2 violations axe             |
| `nav.spec` + `roles-data.spec`                   | ✅ 18/18                                                                         |                                                                        |
| `states.spec`                                    | ✅ 36/36 états d'écran, ✅ 401, 403, 500, serveur lent                           | 404 : 4/5 (identifiant mal formé)                                      |
| `sales-chain.spec`                               | ✅ toutes les étapes (dernière étape rejouée à la main après correction du test) |                                                                        |
| `modules.spec`                                   | ✅ 7/12 + 4 vérifiés à la main                                                   | 1 anomalie S4 (période)                                                |
| `auth.spec`                                      | ✅ 10/12                                                                         | 1 anomalie S2 confirmée (deux onglets), 1 attente de test trop stricte |
| `pwa-a11y.spec`                                  | ✅ PWA                                                                           | focus non rendu (S3), 47 cibles tactiles < 44 px (S3)                  |
| Lighthouse mobile (3 passages × 4 pages)         | ❌ performance 46–73, ✅ accessibilité 100                                       |                                                                        |

## 2. Top 10 des risques pour l'ouverture aux testeurs externes

| #   | Risque                                                                                                                                                                                                                                        | Impact                                                                            | Réf.                  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------- |
| 1   | **Rien n'est hébergé.** L'API n'accepte que `http://localhost:5173` et `https://app.carais.org`. Hébergé ailleurs, rien ne marche ; sans API sur le même site (`api.carais.org`), Safari et Firefox bloquent le cookie et la connexion échoue | testeurs bloqués dès la connexion                                                 | R-191, docs/api.md    |
| 2   | **Lenteur sur téléphone en 3G/4G** : pages connectées à 46–50 (LCP ≈ 5,5 s, blocage du fil principal ≈ 1 s en 4G simulée), plus ~1 min de réveil du serveur gratuit après 15 min de pause                                                     | première impression « l'application rame », abandon sur Android d'entrée de gamme | QA-001                |
| 3   | **Code SMS renvoyé en clair par l'API** (`devCode`) : le mot de passe seul suffit à entrer dans un compte                                                                                                                                     | prise de compte d'un testeur                                                      | API-001               |
| 4   | **Un onglet oublié déconnecte l'onglet où l'on travaille** au bout de 30 min, saisie en cours perdue                                                                                                                                          | perte de saisie, incompréhension                                                  | QA-009                |
| 5   | **Mot de passe réel du compte admin de test dans un test versionné** : avec le point 3, accès admin à l'entreprise de test pour quiconque lira le dépôt                                                                                       | fuite dès la publication du dépôt                                                 | QA-003                |
| 6   | **Fiche commande cassée sur tablette** (768 px) : les totaux sortent de l'écran                                                                                                                                                               | lecture fausse ou impossible des montants                                         | QA-002                |
| 7   | **Cibles tactiles trop petites** (47 éléments de 36 à 43 px, pastilles de filtre, pagination) pour des utilisateurs peu habitués                                                                                                              | erreurs de toucher                                                                | QA-032                |
| 8   | **Blocage après échecs compté par connexion (IP)** côté API : des testeurs d'un même opérateur ou bureau peuvent se bloquer mutuellement 15 min                                                                                               | connexion impossible pour plusieurs testeurs                                      | API-002 (à confirmer) |
| 9   | **Saisie aberrante = plantage** de l'éditeur de document (montant de ligne > 9 × 10^15 Ar), avec un message trompeur « nouvelle version »                                                                                                     | document perdu                                                                    | QA-005                |
| 10  | **Aucun dépôt git ni sauvegarde distante** du code ; pas de relecture par PR                                                                                                                                                                  | perte de code, régressions non relues pendant la phase de tests                   | QA-017                |

## 3. Anomalies détaillées

Liste complète, étapes de reproduction et correctifs : `qa/anomalies.csv`. Fiches des anomalies S2 et des S3 les plus
visibles :

**QA-001 · S2 · Performance mobile sous le seuil (§3.2).** Build de production servi en local avec proxy de l'API,
Lighthouse 13.5 mobile, machine au repos, médiane de 3 : connexion **73** (72/73/80, LCP 3,7 s), accueil **46**
(LCP 5,3 s, TBT 1,06 s, 4,3 s de travail du fil principal), clients **50**, nouvelle facture **46** ; accessibilité 100,
bonnes pratiques 96–100. Le 27/10, l'équipe mesurait 82–85 sur la connexion (port 5173) : l'écart tient au poste et au
proxy, mais les pages connectées, jamais mesurées avant, sont nettement sous 80. Preuve : `evidence/lighthouse/idle/`.
Correctif : alléger le JS exécuté au premier rendu des pages connectées, différer les requêtes secondaires de l'accueil,
remesurer sur l'hébergement réel.

**QA-002 · S2 · Fiche commande à 768 px (§3.1).** Débordement de 140 px ; colonne « Prix unitaire » coupée ;
sous-total, TVA et TTC sans montant visible. Preuve : `evidence/phase4/crawl/admin-768/_ventes_commandes_….jpg`.
Correctif : 2 colonnes seulement à partir de `xl`, défilement confiné au tableau.

**QA-003 · S2 · Secret dans le code (§4.1, §8).** `src/features/auth/pages/ProfilePage.test.tsx:129` contient le vrai
mot de passe de l'administrateur de test. Correctif : valeur fictive (le client API y est simulé) et changement du mot
de passe du compte.

**QA-004 · S2 · Sélection de colonnes absente (§7).** `DataTable` n'offre aucun choix de colonnes (13 listes).
Correctif : menu « Colonnes », ou faire acter l'abandon de l'exigence.

**QA-009 · S2 · Inactivité non partagée entre onglets (§5.2, §8).** Confirmé par `auth.spec` : onglet A inactif,
travail dans l'onglet B, l'onglet A appelle `POST /auth/logout` à 30 min et l'onglet B se retrouve sur `/connexion`.
Preuve : `evidence/phase7/idle-two-tabs-active-tab.png` ; `src/shared/auth/useIdleLogout.ts:12-51`. Correctif :
partager l'horodatage de dernière activité entre onglets (BroadcastChannel) avant de se déconnecter.

**QA-005 · S3 · Plantage sur montant aberrant.** Ligne libre, quantité 100 000 000 × prix 100 000 000 :
`RangeError: Montant non entier : 10000000000000000` dans `DocumentLineFields`, page d'erreur « Une nouvelle version de
l'application est peut-être disponible », devis perdu. Preuve : `evidence/phase4/big-amount-editor.png`.

**QA-030 · S3 · Réception : surplus annoncé puis refusé.** Saisir 12 reçus pour 10 commandés : l'écran affiche
« Surplus 2 » et « +12 → 109 », la confirmation passe, puis l'API répond 422 « Il ne reste que 10 à recevoir : le
surplus se traite par un ajustement de stock. ». Rien n'est enregistré, le message est clair, mais il arrive trop tard.

Autres S3 : axe « zone défilante non focalisable » sur les fiches commande et BC (QA-007), état vide sans bouton
d'action sur 5 listes (QA-008), montant collé « 1 250 000 Ar » ignoré sans message (QA-010), fournisseur du BC sans
recherche (QA-011), « Créer quand même » actif hors connexion (QA-012), pas de CSP (QA-013), variable d'API facultative
(QA-014), pas de MSW (QA-015), E2E du dépôt sur API simulée (QA-016), pas de dépôt git (QA-017), README périmé (QA-018),
focus non rendu au déclencheur après Échap (QA-031), cibles tactiles (QA-032), clé React en double dans l'agenda
(QA-006).

## 4. Résultats par phase

### Phase 1 — Cartographie

55 routes livrées couvrant les 6 modules, l'authentification et les paramètres, plus la recherche globale, la cloche et
l'export CSV : `qa/00-cartographie.md`. Non livrés : sélection de colonnes (§7), environnement de maquette (§5.2),
dépôt GitHub et branches (§4.1, §10), déploiement recette et production (§10). Écarts assumés et documentés : bouton
« Préparez des promos » désactivé, relances par WhatsApp ou copie (pas d'e-mail), commandes lisibles par le magasinier.
Marque : « Carais » partout, 0 occurrence de « MadaBusiness » ou « Aure ».

### Phase 2 — Qualité du code

| Contrôle                                                 | Résultat                                                                          | Preuve                          |
| -------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------- |
| Typage (`tsc -b`)                                        | ✅ 0 erreur                                                                       | `evidence/phase2/typecheck.log` |
| Lint (ESLint strictTypeChecked, jsx-a11y, règles maison) | ✅ 0 erreur                                                                       | `lint.log`                      |
| Formatage                                                | ❌ 4 fichiers (QA-020)                                                            | `format.log`                    |
| Tests unitaires                                          | ✅ 94 fichiers, 586 tests ; toutes les fonctions de formatage et d'aperçu testées | `unit-tests.log`                |
| Build                                                    | ✅ sans avertissement, 0 source map, précache PWA 249 entrées                     | `build.log`                     |
| JS initial                                               | ✅ 207,6 Ko gzip pour 300                                                         | `size.log`                      |
| Client API unique, URL et clés en dur                    | ✅ 0 `fetch` hors `shared/api`, 0 URL d'API en dur                                | `static-review.md`              |
| Échappement                                              | ✅ 0 `dangerouslySetInnerHTML` / `innerHTML`                                      | idem                            |
| Stockage navigateur                                      | ✅ 0 usage de `localStorage` / `sessionStorage`                                   | idem                            |
| i18n                                                     | ✅ 0 texte en dur dans le JSX ; 23 chaînes mineures hors i18n (QA-026)            | idem                            |
| TypeScript hors tests                                    | ✅ 0 `any`, 0 `as`, 0 `!`, 0 `eslint-disable`, 0 import entre features            | idem                            |
| Confirmations, double soumission                         | ✅ couvertes partout (sauf 2 désactivations réversibles)                          | idem                            |
| Secrets                                                  | ❌ mot de passe réel dans un test (QA-003)                                        | idem                            |
| Git, branches, PR                                        | ❌ pas de dépôt (QA-017)                                                          |                                 |
| README                                                   | partiel (QA-018)                                                                  |                                 |

Architecture : une feature par module, composants transverses factorisés (DataTable dans 13 listes, StatusBadge et
table des statuts unique, ConfirmDialog, MoneyInput, sélecteur de produits commun, journal d'activité, aperçu PDF),
aucune réécriture écran par écran repérée. Dette mineure : 8 fichiers de plus de 300 lignes, pages de devis doublant
les pages génériques. Le code est d'un niveau nettement supérieur à ce qu'on voit d'habitude en V1.

### Phase 3 — Banc de test

Comptes créés depuis Paramètres › Équipe (le premier par l'interface : invitation, lien, mot de passe), connexions
par l'écran de code (`devCode`, accord de Prince). Jeu de données `QA-` : 26 clients, 25 produits, 3 fournisseurs, une
demande de prix à 2 offres, 9 factures dont 8 échelonnées sur les bornes 30/31/60/61/90/91 jours. Journal :
`qa/data-log.md`. Constat de préparation : l'invitation refuse un mot de passe de moins de 8 caractères, montre la
robustesse et refuse un lien déjà utilisé.

### Phase 4 — Parcours fonctionnels

**4.1 Authentification** : connexion par téléphone (admin) et par e-mail (QA), espaces et majuscules tolérés ; mot de
passe faux et compte inconnu donnent exactement le même message ; « mot de passe oublié » identique pour un compte
existant ou non ; arrivée selon le rôle (commercial → Ventes, magasinier → Stock, gestionnaire → Accueil) ; retour sur
la page demandée ; redirections externes refusées (`//`, `/\`, `https:`, `%09`) ; « Rester connecté » : cookie 30 jours,
sinon cookie de session ; déconnexion à 31 min et pas à 29 ; profil (nom, mot de passe actuel faux signalé sur le
champ) ; « tous les appareils » ferme la session d'un second navigateur et oublie l'appareil ; compte désactivé refusé ;
blocage après 5 échecs avec le message de l'API. Défaut : deux onglets (QA-009).

**4.2 Matrice des droits** : 48 routes × 4 rôles, par URL directe : **0 écart** avec le cahier §2.1 (« Accès réservé »
propre, jamais d'écran blanc). Menus conformes par rôle (barre latérale, barre basse, bouton « + »). Données sensibles :
le commercial ne reçoit `purchasePrice = null` et `margin = null` de l'API, ne voit ni colonne, ni valeur, ni champ CSV
de prix d'achat ou de marge ; le magasinier ne reçoit `salePrice = null`, ne voit aucun montant de vente (stock, fiche,
commandes, BL, CSV) et n'a pas d'accueil ; le gestionnaire n'a pas la marge et lit les clients sans les modifier ; le
commercial B ne trouve ni n'ouvre les clients et factures du commercial A ; l'API refuse en 403 les écritures interdites
au commercial (produit, entreprise, équipe, achats). Écart assumé : commandes lisibles par le magasinier, sans montants.

**4.3 Clients** : liste paginée côté serveur, recherche à 300 ms, cartes mobiles, export CSV ; fiche (Appeler `tel:`,
WhatsApp `wa.me`, reste à payer, retard, plafond) ; formulaire (téléphone et e-mail invalides signalés, `+261 …`
accepté, doublon 409 puis « Créer quand même ») ; historique avec liens. Non rejoués : tri de chaque colonne,
interlocuteurs.

**4.4 Ventes** : devis QA (2 articles, remise de ligne 10 %, ligne libre, réordonnancement, remise globale 5 %) :
aperçu 47 300 / 44 935 Ar et « Quarante-quatre mille neuf cent trente-cinq ariary », identiques à la réponse de l'API ;
**un seul enregistrement malgré le double clic** ; envoyé → accepté → transformé (lignes, remises et totaux repris) ;
livraison partielle (1 sur 3), stock de QA-P04 −1 dans l'API, commande « Partiellement livrée », mention de signature ;
facture depuis la commande, validée, plus de « Modifier », URL `/modifier` sans formulaire ; paiement : montant
supérieur au reste refusé, référence MVola exigée, « -50abc » ramené à « 50 », un seul paiement malgré le double clic,
facture « Partiellement payée » (10 000 / 44 935 Ar) et encours client mis à jour par l'API. Non rejoués : aperçu et
partage PDF, duplication, annulations avec motif, échéance selon les conditions de paiement, statuts Refusé / Payée /
Annulée.

**4.5 Stock** : statuts « En stock / Stock bas / Rupture » libellés ; ajustement refusé sans motif (aucune requête),
accepté avec motif, visible dans les mouvements avec date, quantité, stock après, motif et auteur ; photo GIF ou de
3 Mo refusée avant l'envoi. Non rejoué en réel : inventaire (création, comptage, validation réservée à l'admin).

**4.6 Achats** : comparatif avec « Meilleur prix », « Commander chez QA-Fournisseur Alpha » → BC-0011 prérempli aux prix
des offres ; réception partielle validée (QA-P02 +20, QA-P04 +10, BC « Partiellement reçu », écarts « Manque » affichés) ;
surplus refusé trop tard (QA-030).

**4.7 Recouvrement** : tranches d'ancienneté exactes aux bornes (30 j → 1–30 ; 31 et 60 j → 31–60 ; 61 et 90 j → 61–90 ;
91 j → +90), identiques à l'API ; panneau de relance prérempli selon le retard ; « Copier » copie le message et
enregistre la relance, visible dans l'historique du client ; promesses non tenues listées au tableau de bord et dans
« À encaisser » ; aucune relance automatique.

**4.8 Dashboard** : 6 périodes, 8 indicateurs cliquables vers la liste filtrée, marge pour l'administrateur seul,
graphique 12 mois, tops 5, alertes cliquables (4 types) ; période « fin avant début » refusée avec un message générique
(QA-033).

**4.9 Composants transverses** : recherche globale (Ctrl K, numéro de facture, Entrée ouvre le document, « Aucun »
résultat) ; cloche avec compteur ; badges libellés et centralisés ; journal « auteur · date · heure » ; champ montant
(milliers automatiques, négatif et lettres refusés). Manques : sélection de colonnes (QA-004), fournisseur du BC sans
recherche (QA-011), collage d'un montant formaté (QA-010).

### Phase 5 — Affichage, responsive, états

- 360 px : 48 écrans sans débordement ; 390 px (commercial, magasinier) : idem ; 768 px : 1 écran cassé (QA-002) ;
  1440 px : conforme. Barre basse à 5 entrées et bouton « + » selon le rôle.
- 4 états sur 18 écrans × 2 largeurs : squelettes 36/36, jamais d'écran blanc ; erreur 500 → message et « Réessayer »
  qui relance réellement la requête 36/36, aucun JSON brut ; hors connexion → bandeau et 0 écriture active 36/36,
  saisie conservée pendant la coupure ; vide → message, mais sans action sur 5 listes (QA-008).
- Erreurs de l'API : 401 → connexion avec la page demandée ; 403 → message clair ; 404 → « introuvable » + retour
  (sauf identifiant mal formé, QA-019) ; 422 → erreur sur le champ ; serveur lent → bandeau « Le serveur démarre… ».
- Formats : `44 935 Ar`, `29/10/2026`, `11:12`, `+261 34 00 100 01` ; navigateur réglé sur Los Angeles : dates
  inchangées (fuseau d'Antananarivo respecté).

### Phase 6 — Performance et PWA

JS initial 207,6 Ko gzip ✅ ; découpage par page ✅ ; pagination serveur (`page=2&pageSize=20`) ✅ ; recherche :
12 caractères tapés = 1 requête, même avec un processeur 6 fois plus lent ✅. Lighthouse : voir QA-001 ❌.
PWA ✅ : manifeste « Carais », icônes 192/512 + maskable, `standalone`, **installable sans erreur** (Chrome),
244 fichiers en cache dont 0 appel `/api`, écran de connexion affiché hors connexion. Non testé : mise à jour du
service worker en conditions réelles, liste de 500 éléments, éditeur à 30 lignes.

### Phase 7 — Sécurité

Cookies `carais_sid` et `carais_device` : HttpOnly, Secure, SameSite=None ; `localStorage` et `sessionStorage` vides
pour les 5 comptes. Charges `<img src=x onerror=…>`, `<script>`, `"><img…>`, `{{7*7}}`, émojis et accents affichés
littéralement (fiche, liste, recherche globale), 0 exécution. CSV : `=1+1` exporté `'=1+1`. Double soumission bloquée
(devis, paiement). Seuls `localhost` et l'API sont contactés. Restent : QA-003 (secret), QA-009 (onglets), QA-013 (CSP),
API-001 (`devCode`). En-têtes HTTPS du front déployé : non testables (pas de déploiement).

### Phase 8 — Accessibilité et ergonomie

axe WCAG 2.1 AA sur 48 écrans (admin 1440 et 360, commercial 390, magasinier 390, gestionnaire 1440) : 0 violation
de contraste ni de libellé ; 2 violations sérieuses « zone défilante non focalisable » (QA-007). Lighthouse
accessibilité 100. Clavier : ordre de tabulation logique, focus visible, focus piégé dans les fenêtres, mais non rendu
au déclencheur après Échap (QA-031). Cibles tactiles : 47 éléments sous 44 px (QA-032). Statuts toujours libellés ;
vocabulaire du commerçant ; confirmation avant chaque suppression ou annulation.

## 5. Qualité du code et dette technique

Voir phase 2. Dette à traiter : sélection de colonnes, MSW (ou abandon acté), tests des hooks critiques
(`useIdleLogout`, `server-waking`, `form-errors`, `usePendingLock`), E2E sur l'API réelle (base : `qa/e2e`), CSP,
variable d'API obligatoire en production, README.

## 6. Écarts de périmètre (demandé, non livré)

Sélection de colonnes des tableaux (§7) · environnement de maquette (§5.2) · dépôt GitHub, branches et PR (§4.1, §10)
· application déployée en recette et en production (§10). Partiels du fait de l'API : numérotation avec année,
remises et lignes libres des BC, liste des impayées non échues, PDF partageable par lien.

## 7. Conditions de levée

**Avant d'ouvrir aux testeurs externes** (dans cet ordre) :

1. Héberger le front en HTTPS sur **`app.carais.org`** et utiliser l'API sur **`api.carais.org`** (même site : cookie
   accepté par Safari et Firefox), avec `VITE_API_BASE_URL` fourni au build, renvoi vers `index.html` et `no-cache` sur
   `index.html` et `sw.js` (R-191).
2. Faire couper `devCode` (`OTP_DEV_EXPOSE=false`) par l'Associé technique et confirmer la règle de blocage par IP
   (API-001, API-002).
3. Retirer le mot de passe réel de `ProfilePage.test.tsx` et changer celui du compte admin de test (QA-003).
4. Corriger la fiche commande à 768 px (QA-002).
5. Partager l'inactivité entre onglets avant toute déconnexion (QA-009).
6. Plafonner quantités et prix dans les éditeurs (QA-005).
7. Créer le dépôt git et pousser le code avant que les retours des testeurs n'entraînent des corrections (QA-017).

**En parallèle des tests, annoncé aux testeurs** : lenteur au premier chargement et au réveil du serveur (QA-001 :
optimisation et mesure sur l'hébergement réel), cibles tactiles (QA-032).

**Peut attendre la V1.1** : sélection de colonnes (ou abandon acté, QA-004), états vides avec action (QA-008), focus et
zones défilantes (QA-007, QA-031), surplus de réception (QA-030), collage de montant (QA-010), recherche du fournisseur
du BC (QA-011), CSP (QA-013), README, Prettier et les S4.

## 8. Données de test créées

`qa/data-log.md` : 6 comptes QA, 26 clients, 25 produits, 1 catégorie, 3 fournisseurs, DP-0009, BC-0011, 3 chaînes
devis → facture (D-0021 à D-0023, C-0012 à C-0014, F-0025, F-0026), 9 factures directes (F-0016 à F-0024), 1 paiement,
1 relance, 1 ajustement. Paramètres de l'entreprise remis à l'état d'origine (vérifié). QA-Desactive désactivé, QA-Verrou
déconnecté de tous ses appareils.

## 9. Ce qui n'a pas été testé, et pourquoi

| Point                                                                               | Raison                                                                                          |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Firefox, Safari iOS, Edge, Android réel                                             | seul Chromium est disponible ici ; à faire par les testeurs (Safari : cookie, voir condition 1) |
| Vrai téléphone d'entrée de gamme en vraie 3G                                        | seule la simulation (Lighthouse, CPU ×6) a été faite                                            |
| Inventaire en réel (comptage, validation admin, refus magasinier)                   | parcours couvert seulement par les E2E du dépôt sur API simulée                                 |
| Aperçu, téléchargement et partage des PDF                                           | non ouverts pendant la recette                                                                  |
| Annulations avec motif, duplication, refus de devis, facture payée en totalité      | non rejoués en réel (contrôlés par lecture du code et tests unitaires)                          |
| Échéance selon 15 / 30 / 45 / 60 jours / fin de mois                                | le client du parcours paie comptant                                                             |
| Tri par colonne, totaux de la sélection qui suivent les filtres                     | non rejoués                                                                                     |
| Création rapide client / produit / fournisseur depuis un éditeur                    | couverte par les E2E simulés seulement                                                          |
| Mise à jour du service worker vers une nouvelle version                             | nécessite deux déploiements successifs                                                          |
| En-têtes HTTP, HTTPS et redirection du front                                        | aucun déploiement                                                                               |
| Produits dormants                                                                   | aucun produit dormant dans l'entreprise de test                                                 |
| Réinitialisation complète du mot de passe par code, lien d'invitation expiré (72 h) | code d'un tiers, délai non simulable                                                            |

## 10. Auto-contrôle

1. _Tout ce qui est déclaré vérifié a-t-il été exécuté ?_ Oui, sauf les lignes appuyées sur la lecture du code, signalées
   comme telles dans la traçabilité (« static-review », « permissions.ts ») : validation d'inventaire réservée à
   l'admin, absence de relance automatique, colonnes masquées pour le gestionnaire. Les 4 cas de `modules.spec` et la
   dernière étape de `sales-chain.spec` en échec de test ont été rejoués à la main dans le navigateur, preuves jointes.
2. _Chaque « vérifié » a-t-il une preuve ?_ Oui : chemin de capture, JSON de résultat, journal ou fichier source.
3. _32 cases de la matrice ?_ Oui, par URL directe (48 routes × 4 rôles) et par menus ; écritures réelles jouées surtout
   avec l'administrateur, accès et lecture avec les 3 autres rôles.
4. _4 états sur chaque écran principal ?_ Oui pour 18 écrans (14 listes + 4 fiches) à 2 largeurs ; pas pour les
   formulaires (vérifiés hors connexion seulement sur le formulaire client, plus la revue de code).
5. _Cas limites ?_ Zéro et négatif (montant), très grand (plantage trouvé), doublon (client, référence), caractères
   spéciaux et injection, coupure réseau en pleine saisie, double clic, bornes d'ancienneté, fuseau différent.
6. _Non testé ?_ 7 exigences non testées et 2 non testables, listées en section 9 ; assumé.
7. _Qu'est-ce qui bloquera l'associée en premier sur un Android d'entrée de gamme en 3G ?_ D'abord l'absence d'URL
   (condition 1), puis la lenteur du premier chargement et du réveil du serveur (QA-001), puis des pastilles de filtre
   difficiles à toucher (QA-032). Les trois sont dans ce rapport.
