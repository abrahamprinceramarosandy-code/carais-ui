# Avancement

Mettre à jour à la fin de chaque fonctionnalité (date, ce qui est fait, ce qui reste, écarts avec l'API).
Légende : ⬜ à faire · 🟨 en cours · 🟪 sur maquette MSW · ✅ terminé (Définition de « terminé » §9.1 respectée)

## Fondations

| Élément                                                                                          | État | Notes                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dépôt git (`git init`, branches `main` / `develop`)                                              | ⬜   | **Fait par Prince lui-même** (ne pas l'initialiser automatiquement)                                                                                                                                                                     |
| Nettoyage du template (App.tsx, `src/assets/`, `index.html` `lang="fr"` + titre, favicon Carais) | ✅   | Titre = `VITE_APP_NAME`, favicon = symbole SVG                                                                                                                                                                                          |
| Script `typecheck` (`tsc -b`)                                                                    | ✅   |                                                                                                                                                                                                                                         |
| Migration oxlint → ESLint                                                                        | ✅   | ESLint 10 flat config, _strictTypeChecked_, react-hooks, jsx-a11y-x, TanStack Query, règles maison (pas de `fetch`, pas de `dangerouslySetInnerHTML`, pas d'import entre features)                                                      |
| Outillage | 🟨 | Prettier + plugin Tailwind, Vitest + Testing Library (pool `threads`), Playwright 1.63 + axe (E2E sur le build, API simulée), size-limit (`npm run size` : JS initial 207,6 Ko gzip le 28/10, budget 300) : ✅. Reste : husky + lint-staged (après le dépôt git), MSW |
| Tokens Tailwind + police DM Sans                                                                 | ✅   | **Couleurs du logo** (décision du 17/10, ADR 0002), DM Sans Variable auto-hébergée                                                                                                                                                      |
| Logo SVG + icônes PWA | ✅ | SVG fournis et rangés dans `src/assets/brand/` (+ variantes dérivées). Icônes PWA PNG 192 / 512 / maskable / Apple générées le 27/10 (`npm run pwa:icons`) |
| Client API + types générés + ApiError                                                            | ✅   | `schema.d.ts` régénéré le 02/11 (spec du 30/10 : 140 chemins, 184 opérations), parseur d'erreurs tolérant testé, bandeau « Le serveur démarre… »                                                                                                            |
| i18n (fr) | ✅ | Clés typées (`common`, `auth`, `customers`, `stock`, `settings`, `sales`, `purchases`, `collections`, `dashboard`) |
| Router + layouts | 🟨 | Routes lazy (`lazyPage` : page d’erreur au lieu d’une page blanche si un fichier ne se charge pas), gardes (session, invité, rôle), coquille : barre latérale (icônes en tablette), barre du haut, en-tête + barre basse mobile, panneau « Plus », menu du compte, bouton « + » mobile (nouveau devis, nouvelle facture, nouveau client, encaisser). Recherche globale et cloche le 28/10 (`features/search`, `features/alerts`). Reste : menus selon la formule |
| Session (`useSession`, gardes, permissions, déconnexion auto)                                    | ✅   | Matrice §2.1 testée, redirection selon le rôle, déconnexion après 30 minutes d'inactivité (fixe, cahier §5.2)                                                                                                                                  |
| Composants de base | ✅ | Button, ButtonLink, TextField, PasswordField, SelectField, TextareaField, MoneyInput, Checkbox, Alert, StatusBadge (table centralisée), DataTable (cartes sur mobile), Pagination, SearchInput, FilterChip, Tabs, Modal, ConfirmDialog (motif), EmptyState, ErrorState, Skeleton, Toaster / notify, ChoiceCards (choix en cartes), SectionNav (sections en pastilles), RowActions (menu « … » de ligne), UserAvatar (déplacé de app/), aide sous SelectField, KpiCard, PagedListBody, SelectionTotals, ImageUploadField, Switch, PriceBars, ActivityTimeline, PdfPreviewButton (liste complète : docs/design-system.md). Création rapide (cahier §7) : client (ventes), produit (`shared/products`, ventes et achats), fournisseur (achats), 27/10. Reste (cahier §7) : sélection de colonnes et export CSV des tableaux |
| PWA (manifeste, icônes, service worker) | ✅ | 27/10 : vite-plugin-pwa 2.0.0, manifeste aux couleurs du logo, précache de la coquille seulement (aucune réponse de l’API), invite « Nouvelle version », navigation hors connexion vers un écran jamais ouvert. E2E `pwa.spec.ts`. Reste : en-têtes de cache de l’hébergement (README § Déploiement) |
| MSW (mode maquette)                                                                              | ⬜   |                                                                                                                                                                                                                                         |

## Modules

| Module                                                                           | API                          | Front | Notes                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------- | ---------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentification : connexion + OTP, mot de passe oublié, invitation, déconnexion | ✅ prête                     | ✅    | Testé sur l'API réelle (17/10) : erreurs 401, validation, redirection `?redirect=`, invitation expirée, code faux, connexion complète avec OTP + appareil de confiance. Profil (18/10, API réelle) : identifiants de connexion (19/10 : changer ou ajouter téléphone et e-mail, mot de passe puis code envoyé sur la nouvelle valeur), nom (20/10 : le délai de déconnexion n'est plus réglable, 30 min pour tous, cahier §5.2), changement de mot de passe, « Se déconnecter de tous les appareils » (motif affiché à la connexion ; testé par Vitest seulement, pour ne pas oublier l'appareil de confiance). Lien d'invitation au format de l'API (`/invitation?token=`) accepté. E2E (19/10) : connexion avec code, code faux, mot de passe faux, retour à la page demandée, page d’arrivée de chaque rôle |
| Paramètres (entreprise, TVA, numérotation) | ✅ prête | ✅ | 02/11 : moyens de paiement acceptés (cases à cocher, au moins un) dans Factures et TVA, numérotation annuelle oui / non par type de document (aperçu `F-2026-0001`). Logo de l'entreprise (envoi PNG / JPEG 500 Ko, retrait) et « reprendre au numéro » (vers le haut seulement, numéros sautés annoncés) le 19/10. Fait (18/10, API réelle, 1440 / 768 / 390 px) : `/parametres/<section>` en pastilles. Entreprise (identité, informations légales, coordonnées, licence), Factures et TVA (assujettissement en cartes, taux entier 0–100, mentions de pied de facture, conditions générales, coordonnées bancaires et mobile money), numérotation des 8 types de documents (préfixe obligatoire, 1 à 10 chiffres, aperçu du prochain numéro). Chaque bloc s'enregistre seul (endpoints distincts), boutons actifs seulement s'il y a une modification. Messages de relance (20/10) : `/parametres/relances`, création, modification, variables insérées par bouton (inconnues refusées avant l'envoi), activation, suppression confirmée |
| Équipe (utilisateurs, invitations, rôles) | ✅ prête | ✅ | Fait (18/10, API réelle) : liste (vous en premier, badge Actif / Invitation envoyée / Désactivé, ce que chaque rôle peut faire), rôle modifiable dans la ligne (confirmation pour nommer un administrateur ; son propre rôle n'est pas modifiable), invitation (nom, téléphone ou e-mail, rôle) puis lien à envoyer (WhatsApp si téléphone, copier le message ou le lien), renvoi d'invitation ou lien de nouveau mot de passe, modification des coordonnées, désactivation avec confirmation / réactivation. Membre de test créé puis désactivé : « Membre test Carais ». 02/11 : e-mail obligatoire (en premier, il reçoit les codes de connexion), téléphone facultatif (identifiant, invitation WhatsApp) |
| Listes de base (catégories, unités, conditions de paiement) | ✅ prête | ✅ | Fait (18/10, API réelle) : conditions de paiement (actives et désactivées, échéance dans les mots du commerçant, « Proposer par défaut », désactivation / réactivation, création et modification avec aperçu), catégories et unités (nombre de produits, ajout, renommage, suppression impossible si des produits l'utilisent, doublon signalé sur le champ) |
| Clients (liste, recherche, filtres, fiche, encours, contacts) | ✅ prête | ✅ | Contrôle visuel sur l'API réelle refait le 21/10 (1440 / 768 / 390 px). Fait (17/10) : liste paginée (recherche 300 ms, filtres commercial / ville / encours / retard / statut, tri nom et ville, état dans l'URL, cartes mobiles avec téléphone cliquable), fiche (Appeler, WhatsApp, encours, retard, plafond, onglets Informations / Contacts / Historique), création avec doublons (409), modification, désactivation / réactivation, contacts (ajout, modification, suppression). Rôles : écriture ADMIN et SALES, lecture MANAGER. 21 tests. « Nouveau devis » (client prérempli) et onglet Historique avec les devis du client (19/10). 21/10 : historique complet (`timeline` : documents, paiements, relances, appels, notes, promesses ; filtres par famille et page dans l'URL ; lien vers le document), filtre « Plafond dépassé », tris par commercial et statut. **Reste** (transversal V1) : export CSV, sélection de colonnes |
| Produits + Stock (liste, filtres d'état, fiche, création, modification, mouvements, ajustements, inventaires) | ✅ prête | ✅ | Fait et testé sur l'API réelle (18/10, 1440 / 768 / 390 px) : liste (compteurs Tous / À commander / Rupture, catégorie, statut, recherche 300 ms, tri nom / référence / stock, état dans l'URL, jauge + badge, colonnes de prix selon le rôle, colonnes secondaires masquées sur tablette, cartes mobiles), fiche (stock, prix, valeur, onglets Informations / Mouvements / Prix d'achat), création (stock de départ, aperçu de marge) et modification, désactivation / réactivation, ajustement (ajout / retrait, motifs fréquents, aperçu du stock, refus d'un stock négatif), page Mouvements (filtres type et période) avec saisie manuelle et choix du produit (cahier §6.5). Inventaires (18/10, parcours complet sur l'API réelle) : liste filtrée par statut, création par périmètre (tous les produits ou une catégorie), comptage au pouce (enregistré à la sortie du champ, Entrée = produit suivant), écarts avec motif obligatoire (motifs fréquents ou libre), progression, validation par l'admin avec confirmation (mouvement « Inventaire » créé, stock corrigé), annulation (admin), lecture seule une fois clos. 16 tests dédiés aux inventaires (règles de comptage + écran). Onglet Prix d'achat (20/10) : prix de référence, plus bas, par fournisseur (dernier, plus bas, plus haut, nombre d'achats), petit graphique des derniers prix, « Créer une demande de prix ». Contrôle visuel sur l'API réelle le 21/10 (1440 / 768 / 390 px). Dormants (21/10) : pastille « Dormants (n) » (`dormant=true`), badge « Dormant », dernière vente sur la fiche, délai 30 / 60 / 90 jours dans Paramètres > Catégories et unités. Photo produit (21/10). **Reste** : alerte dormants au dashboard et dans la cloche (avec le dashboard) |
| Devis | ✅ prête | ✅ | Fait (19/10, API réelle, 1440 / 768 / 390 px) : `/ventes/devis` (onglets « Ventes » ; recherche 300 ms, état, commercial, période, URL ; cartes mobiles ; « Expiré » affiché depuis `isExpired`), éditeur (client recherché ou prérempli depuis la fiche, dates, commercial, référence ; lignes produit ou libres, quantités décimales, remise % ou montant, TVA si assujetti, réordonnancement ; stock affiché avec avertissement sans blocage ; aperçu des totaux fidèle à l'API au franc près et montant en lettres ; 422 reportées ligne par ligne), fiche (étapes, journal, PDF : aperçu, téléchargement, partage du fichier sur mobile), envoi / acceptation / refus (motif facultatif) / annulation (motif obligatoire) / duplication / transformation en commande, fiche commande en lecture seule. Création rapide d’un client depuis l’éditeur (19/10 : nom, téléphone, ville ; doublon 409 → choisir le client existant ou créer quand même ; pas pour le gestionnaire). Totaux de la sélection et filtre « Expirés » (21/10). 02/11 : pastilles d'état avec compteurs (`counts`) au lieu du menu « État ». **Reste** : envoi du PDF par lien (le PDF exige la session) |
| Commandes, BL, factures, paiements, PDF | ✅ annoncée (20/10), vérifiée en réel de bout en bout le 20/10 | ✅ | Fait (20/10) : listes Commandes, Livraisons, Factures (totaux de la sélection), Paiements (total encaissé), état dans l'URL, cartes mobiles ; éditeur commun devis / commande / facture (échéance « Le client paie » en pastilles, maquette 03) ; commande directe, modification, annulation (motif), facturation ; « Préparer la livraison » (quantités partielles, stock affiché), fiche BL (valider = sortie de stock, annuler, modifier les quantités, PDF) ; facture directe ou depuis la commande, validation, suppression du brouillon, annulation (admin, motif ; refus de l'API affiché s'il reste un paiement, 24/11), PDF ; « Encaisser un paiement » (maquette 09 : tout ou partie, 7 modes, référence exigée pour mobile money et chèque), annulation d'un paiement (motif) ; « + » mobile : Nouvelle facture, Encaisser ; « Nouvelle facture » sur la fiche client ; magasinier : onglets Commandes et Livraisons. Tests : 30 unitaires + 14 de composants, parcours E2E client → devis → commande → BL → facture → paiement (ordinateur et mobile), axe sur 11 nouveaux écrans (0 violation). Contrôle visuel sur l'API réelle le 21/10 (1440 / 768 / 390 px). 21/10 : PDF de commande, totaux de la sélection (devis, commandes), filtre « Expirés » des devis, filtre commercial des BL. 02/11 : pastilles d'état avec compteurs (commandes, BL, factures ; factures « À venir » et « En retard »), facture de la commande lue sur la commande (`invoice`, plus de requête de contournement), encaissement limité aux moyens de paiement acceptés. |
| Achats (fournisseurs, demandes de prix, comparatif, BC, réceptions, prix d'achat) | ✅ annoncée (20/10), vérifiée en réel le 20/10 | ✅ | Fait (20/10, `features/purchases`, `/achats`) : **fournisseurs** (liste filtrée, fiche avec Informations / Contacts / Produits fournis / Historique, création avec doublons 409, modification, désactivation) ; **demandes de prix** (produits et quantités, plusieurs fournisseurs, date limite ; envoi par fournisseur en WhatsApp prérempli, PDF à son nom ou message copié ; saisie des réponses, « Pas d'offre », clôture, annulation avec motif) ; **comparatif** (maquette 07 : cartes « Meilleur prix » / « Le plus rapide », prix par produit, commande au meilleur prix par produit, historique des prix payés) ; **bons de commande** (création directe ou depuis le comparatif, prix et TVA par ligne, aperçu des totaux, envoi, PDF, annulation avec motif) ; **réceptions** (maquette 11 : tout reçu par défaut, − / + au pouce, contrôle Complet / Manque / Surplus, ce qui entre en stock, validation confirmée, brouillon modifiable ou supprimable). Rôles : administrateur et gestionnaire ; magasinier en lecture (BC, fournisseurs et, depuis le 27/10, demandes de prix et comparatif) et en réception ; commercial sans accès. Tests : 5 fichiers unitaires, 2 écrans, E2E « réception d'achat → entrée en stock » (cahier §9) + magasinier, axe sur 13 écrans. Noms d'action du journal non énumérés par la spec (lecture tolérante). Contrôle visuel sur l'API réelle le 21/10 (1440 / 768 / 390 px). 02/11 : **BC** avec lignes libres (transport, frais : jamais proposées à la réception), remise par ligne et remise globale (aperçu fidèle à l'API au franc près), pastilles d'état avec compteurs. |
| Recouvrement (synthèse, agenda, relances, modèles, promesses, actions) | ✅ annoncée (20/10), vérifiée en réel le 20/10 | ✅ | Fait (20/10) : `/a-encaisser` (maquette 04) : synthèse « À encaisser » et ancienneté (1–30, 31–60, 61–90, 90+ jours, « pas encore dû »), agenda du jour (relances prévues, promesses dues ou non tenues), liste « À relancer » : **factures en retard** par défaut (21/10, cahier §6.7 : client, numéro, échéance, retard, reste dû, dernière / prochaine action, nombre de relances, commercial ; tranches exactes 1–30 / 31–60 / 61–90 / 90+ ; « Relancer » ouvre le client avec la facture choisie, `?facture=`), **clients en retard** (`vue=clients`) et **tous les clients qui doivent** (`vue=tous`), filtres retard, commercial, tri (clients), état dans l'URL ; panneau du client (`?client=`, à droite sur ordinateur, plein écran sur mobile) : factures ouvertes, relance avec modèle proposé selon le retard et message modifiable, envoi **WhatsApp** (lien wa.me de l'API) ou **copie** (pas d'e-mail en V1), prochaine relance, promesse de paiement (≤ reste dû, annulation avec motif), appel ou note, historique. Commercial : lecture seule (cahier §2.1). Tests : 3 fichiers unitaires, 5 tests de page, E2E « relance d'une facture en retard » (cahier §9), axe sur 2 écrans. Contrôle visuel sur l'API réelle le 21/10 (1440 / 768 / 390 px). 02/11 (maquette 04) : « Factures impayées » en pastilles En retard / À venir / Toutes avec compteurs (`overdue=false`, statuts multiples), vues par client conservées. |
| Dashboard (indicateurs, graphique, tops, commerciaux, alertes stock) | ✅ vérifiée en réel le 21/10 (admin) | ✅ | Fait (21/10) : `/` (maquettes 02 et 08, cahier §6.8) : période en pastilles (aujourd'hui, semaine, mois, mois précédent, année, personnalisée ; `?periode=&du=&au=`), indicateurs cliquables (ventes HT avec évolution, à encaisser en bleu nuit avec « Voir et relancer » sur mobile, marge brute pour l'administrateur seulement, à réapprovisionner, valeur du stock, achats de la période, commandes à livrer, devis), « À faire aujourd'hui » (relances et promesses du jour, devis acceptés, produits à commander), Alertes (factures en retard, sous le seuil, promesses non tenues, plafonds dépassés, produits dormants avec « Préparez des promos pour cet article » **désactivé**, sans action en V1), ventes HT sur 12 mois comparées à l'année précédente (valeurs dépliables en tableau), meilleurs clients et produits, ventes par commercial (admin, gestionnaire). Magasinier renvoyé vers le stock. E2E 4 rôles + axe. |
| Historique client (`/customers/{id}/timeline`) | ✅ vérifiée en réel | ✅ | Branché le 21/10 (onglet Historique de la fiche client, voir Clients) |
| Formules (`plan`, `modules`, `allowedRoles` de `GET /company`) | 🟨 spec du 27/10 | ⬜ | Masquer Recouvrement (hors Pro / Business), Achats (hors Business) et les rôles non inclus (invitation, changement de rôle). En attente : lecture de la formule par les rôles non administrateurs (absente de `/auth/me`), réponse de l'API pour un module hors formule |
| Recherche globale, cloche, export CSV | ⬜ absente (composées côté front) | 🟨 | 28/10 : recherche (8 rubriques selon le rôle), cloche (6 alertes), export CSV de 13 listes. Testé avec l'API simulée (unitaires, E2E, captures 390 / 1440 px), **pas encore sur l'API réelle** (« terminé » au sens §9.1 après ce contrôle). Reste : sélection des colonnes des tableaux (cahier §7) |

## Audits

| Audit | Résultat (19/10/2026) | Notes |
| --- | --- | --- |
| Lighthouse mobile, `/connexion`, build de production servi en 5173 (5 passages, 27/10) | Performance 82–85 · Accessibilité 100 · Bonnes pratiques 96 | Cibles §8 tenues (≥ 80 / ≥ 90). FCP 3,0–3,1 s, LCP 3,2 s, TBT 170–270 ms, CLS 0 (« 4G lente » simulée, CPU × 4). Avant (19/10, port 4173) : 82–83, LCP 3,5 s ; le 27/10 avant optimisation : 77–81, LCP 3,6–3,9 s. Gains : traductions des modules hors du JS initial (−20 Ko gzip), préchargement de l’écran de connexion, `/auth/me` dès le démarrage, `preconnect`. **« 1er chargement < 3 s »** : FCP ≈ 3 s, LCP 3,2 s (le titre attend ~200 Ko gzip de JS au total). Mesurer en 5173 : en 4173 le CORS refuse `/auth/me` (nouvel essai, LCP faussé). Rapport : `docs/reports/2026-10-27-lighthouse-connexion-mobile.html` (médiane, 83). PWA : catégorie retirée de Lighthouse 13 ; installabilité vérifiée par `pwa.spec.ts` |
| axe (WCAG 2.1 A + AA), Playwright | 0 violation sur 47 écrans × 2 largeurs (20/10) | Écrans connectés (impossibles à auditer avec Lighthouse : CORS limité à 5173) : listes, fiches, formulaires, paramètres, profil, connexion, mot de passe oublié |
| Hors connexion | Écritures désactivées partout | Vérifié écran par écran dans le navigateur (11 pages + 4 fiches). Corrigé : déconnexion bloquée hors connexion, page blanche en ouvrant un écran pas encore chargé. Un écran dont les données ne sont pas en cache reste en squelette jusqu'au retour du réseau, puis se charge seul |

## Écarts et questions pour l'Associé technique

État au 27/10. Anomalies de l'API, droits et manques : **docs/api.md § « Écarts entre l'API et le cahier V1 »** (source
unique, à tenir à jour là-bas). Ici : décisions prises et questions propres au front.

**Décisions (appliquées dans le front)**
- Mot de passe oublié **par code** (`challengeId` + code), pas par lien : l'écran suit l'API (ADR 0002).
- `sessionTimeoutMinutes` ignoré : déconnexion après 30 minutes pour tous (cahier §5.2, décision de Prince du 20/10).
- Invitations, relances et partages **par WhatsApp ou copie**, jamais par e-mail (décision du 19/10).
- « Préparez des promos pour cet article » (cahier §6.5) affiché mais **désactivé** : aucune action en V1 (21/10).
- Droits : le front applique la matrice du cahier §2.1 là où l'API est plus permissive (relances du commercial,
  dashboard du magasinier, modèles de relance du gestionnaire) ; validation et annulation d'inventaire réservées à
  l'administrateur ; annulation d'un paiement : **administrateur seulement** depuis le 24/11 (retour du testeur ;
  administrateur et gestionnaire du 27/10 au 24/11, l'API l'accepte aussi du gestionnaire).
- Facture validée : « Annuler la facture » proposé même avec des paiements ; l'API refuse tant qu'un paiement est actif
  et son message s'affiche dans la fenêtre (24/11).
- Fiche client : le commercial voit « Commercial responsable » en lecture seule ; seul l'administrateur confie un client
  à un autre commercial (`customers.assignSalesRep`, 24/11).
- Accueil : cartes choisies par chaque personne, gardées **dans le navigateur de l'appareil** (noms de cartes seulement ;
  décision de Prince du 24/11, aucun endpoint de préférences).
- Une commande facturée n'est pas annulable depuis le front (facture lue sur la commande, `invoice`, depuis le 02/11).
- Encaissement : seuls les moyens de paiement acceptés par l'entreprise sont proposés (Prince, 02/11) ; les 7 si le
  rôle ne peut pas lire `GET /company`.

**Questions ouvertes**
- **Formules** (27/10) : lecture de la formule par les rôles non administrateurs, réponse d'un module hors formule,
  invitation avec un rôle non inclus (détail dans docs/api.md).
- **Production** : `devCode` coupé (constaté le 30/10). Mise en ligne de `app.carais.org` par Prince, après les
  tests utilisateurs sur le terrain (décision du 29/10 ; hébergeur à choisir entre Netlify, Render et Vercel, sa
  configuration sera ajoutée au dépôt à ce moment-là). Lien d'invitation : construit par l'API sur
  `http://localhost:5173/invitation?token=…`, réglage côté API à changer à la mise en ligne. URL de recette : plus tard.
- **Comptes de test par rôle** : les droits réels du commercial, du magasinier et du gestionnaire ont été vérifiés le 20
  et le 21/10 avec des membres fictifs connectés par le `devCode`. Une fois le `devCode` coupé, ces membres (créés
  depuis Paramètres › Équipe) devront avoir un téléphone ou un e-mail dont Prince reçoit les codes : rien à demander
  à l'associé technique.
- À la création d'un client sans `salesRepId`, l'API n'assigne le créateur que s'il est commercial (un admin crée un
  client sans commercial) : comportement voulu ?
- **TVA décimale** (voulue, 19/10) : arrondi d'un taux décimal non vérifié sur l'API réelle depuis le 19/10.
- Devis : une désignation vide sur une ligne produit donne un 422 « …pour une ligne libre » (message trompeur) ; une
  remise globale en montant supérieure au sous-total est ramenée au sous-total sans erreur ; PDF aux couleurs bleues,
  pas celles de Carais.
- Commandes : l'annulation retire le lien vers le devis d'origine (le journal garde le numéro).
- **Encaissement par le commercial et le gestionnaire** (02/11) : peuvent-ils lire `GET /company` (moyens de paiement
  acceptés) ? Non vérifié (sessions de recette expirées) ; sinon, le front propose les 7 moyens.
- Écran de connexion : numéro du contact commercial (« Contactez-nous au … ») à fournir (`VITE_SUPPORT_CONTACT`).

## Journal

<!-- AAAA-MM-JJ — fait / reste / questions pour l'Associé technique -->


- 2026-10-17 — Kit Claude Code installé et vérifié contre Carais-UI (React 19.2, Vite 8, TS 6.0, Tailwind 4.3, npm,
  Node 22). Ajoutés : script `typecheck`, lignes du `.gitignore`, `.env` (copie de `.env.example`), logos dans
  `docs/design/brand/`. Reste : fondations. Question design : couleurs du logo ou tokens des maquettes ?
- 2026-10-17 — Couleurs du logo retenues. Fondations posées (outillage, tokens, API, i18n, session, gardes, coquille)
  et module Authentification branché sur l'API réelle. typecheck + lint + 45 tests OK ; build OK, JS initial
  137 Ko gzip. Poste : Node 24.10 (et non 22).
- 2026-10-17 — Module Clients branché sur l'API réelle (liste, fiche, création avec doublons, modification, contacts)
  et composants de base du design system. typecheck + lint + 83 tests OK ; JS initial 148 Ko gzip. Contrôle visuel
  des écrans connectés en attente (connexion par SMS).
- 2026-10-18 — Module Stock (produits, fiche, création / modification, ajustements, mouvements) puis revue complète :
  formulaires affichés seulement quand leurs listes sont chargées (produit et client), prix vide = 0, écran rendu dès
  l'écriture confirmée, saisie manuelle d'un mouvement depuis la page Mouvements (exigence §6.5 manquante), compteurs
  masqués quand ils seraient faux, suffixe d'unité qui chevauchait la saisie (TextField), tableau adapté à la tablette,
  typographie française (espaces insécables), place réservée au résumé (pas de décalage). Produits de test créés :
  Ciment 50 kg, Eau minérale 1,5 L, Fer à béton 10 mm (test). 130 tests OK ; JS initial 151 Ko gzip.
- 2026-10-17 — Contrôle visuel sur l'API réelle (1440, 768, 390 px) : connexion OTP + appareil de confiance, shell,
  liste (recherche, filtres, état vide, URL), fiche, création avec doublon, contacts, modification, désactivation /
  réactivation, 404, déconnexion et retour à la page demandée. 9 corrections faites (filtres repliables sur mobile,
  focus sur l'avertissement de doublon, bouton rouge des confirmations destructives…). Client de test créé dans
  « Entreprise Test » : « Client test Carais ». 84 tests OK.
- 2026-10-18 — Inventaires (fin du module Stock) : liste, création, comptage, écarts et motifs, validation admin,
  annulation, lecture seule. Parcours réel : INV-0002 (Eau minérale 132 → 130, motif « Produit abîmé ou cassé »),
  mouvement « Inventaire » vérifié ; INV-0001 annulé. Contrôlé en 390, 820 et 1440 px. 148 tests OK ; JS initial
  152 Ko gzip.
- 2026-10-18 — Revérification complète de l'API : seule nouveauté, le module **Fournisseurs** (5 chemins, 9 opérations).
  Aucun champ, paramètre ou enum modifié ailleurs ; réponses réelles des 27 routes GET conformes à la spec. Points
  signalés toujours ouverts (422 en anglais, tris limités, motif d'annulation d'inventaire). Types régénérés.
- 2026-10-18 — Paramètres (entreprise, factures et TVA, numérotation, équipe, conditions de paiement, catégories et
  unités) et Profil, branchés sur l'API réelle et contrôlés en 1440, 768 et 390 px. Corrigé en route : lien d'invitation
  de l'API (`?token=`) introuvable dans le front. Toutes les valeurs modifiées pendant les tests sont revenues à leur
  état d'origine ; « Membre test Carais » (magasinier) créé puis désactivé. 195 tests OK ; JS initial 156 Ko gzip.
- 2026-10-18 — Relecture des Paramètres et du Profil. Corrigé : erreur affichée deux fois (bandeau + champ) dans
  7 formulaires, téléphone ou e-mail d'un membre vidé puis ignoré sans prévenir (l'API ne sait pas l'effacer : refus
  explicite), ancien rôle affiché pendant l'enregistrement, lien d'invitation sans jeton (appel inutile à l'API),
  lien WhatsApp accepté seulement en https, « % » sorti du JSX, 2 clés de traduction inutilisées. Vérifié sur l'API
  réelle. 199 tests OK.
- 2026-10-19 — Revue de l'API des devis avant développement (spec, cahier §6.4, maquettes 03 et 10, appels réels) :
  règles de calcul relevées, transitions de statut, PDF. 4 devis de contrôle créés puis clos (D-0001 à D-0004) ;
  entreprise repassée temporairement en « assujettie » pour mesurer la TVA, puis remise en l'état.
- 2026-10-19 — Commandes et BL testés de bout en bout sur l'API réelle (devis → commande → BL partiel → BL du reste →
  livrée ; commande directe ; annulations ; facture brouillon depuis une commande). Restent dans l'entreprise de test :
  D-0005 et D-0006 annulés, C-0001 et C-0002 annulées, C-0003 livrée, BL-0001 annulé, BL-0002 et BL-0003 livrés. Stock
  de l'eau rétabli à 130 par un ajustement de +2 ; factures brouillons de test supprimées.
- 2026-10-19 — Module Devis branché sur l'API réelle : liste, éditeur, fiche, actions, PDF, transformation en commande
  et fiche commande en lecture seule ; « Nouveau devis » et historique des devis sur la fiche client. Ajoutés dans
  `shared` : aperçu des montants (`lib/calc/document-totals`, règles de l'API, BigInt), montant en lettres,
  pourcentages, dates ISO, `useUrlListState` (déplacé de stock), badges des devis et commandes, motif facultatif dans
  `ConfirmDialog`. Parcours réel : D-0007 créé, envoyé, accepté, transformé en C-0004, puis les deux annulés (données
  de test) ; aucun mouvement de stock. 299 tests OK ; JS initial 159 Ko gzip.
- 2026-10-19 — Relecture complète du module Devis. Corrigé : double clic qui créait deux devis (bloqué dès le clic,
  test à l'appui), partage du PDF inopérant sur iPhone (PDF préchargé, partage dans le geste), valeur de remise gardée
  en changeant de type (10 % devenait 10 Ar), remise globale supérieure au sous-total acceptée, désignation vide sur une
  ligne produit (422 de l'API), commercial effacé en modification sous le libellé « Commercial du client » (libellé
  « Aucun commercial »), chargement sans fin sur `?client=` vide, impossibilité de revenir au client d'origine,
  historique client périmé 30 s, journal « Action « cancelled » » et livraisons de commande non traduites. Vérifié sur
  l'API (D-0008 créé puis annulé). 317 tests OK.
- 2026-10-19 — Reprise des modules existants (8 points). Double soumission bloquée dans 17 formulaires (`isSubmitting`)
  et dans les confirmations (`usePendingLock`), tests qui échouent sans le correctif. Hors connexion vérifié écran par
  écran : corrigé la déconnexion qui restait en attente et la page blanche à l'ouverture d'un écran non chargé (forme
  objet de `lazy` de React Router). Erreur affichée deux fois dans 5 formulaires de plus (connexion, mot de passe
  oublié, invitation, interlocuteur, ajustement). Ajoutés : bouton « + » mobile, création rapide d'un client depuis
  l'éditeur de devis (vérifiée sur l'API réelle par le chemin du doublon, aucun client créé), Playwright + 14 parcours
  et 42 audits axe (API simulée, build de production sur 4173), audit Lighthouse, `robots.txt`, dimensions du logo.
- 2026-10-19 — API mise à jour (74 chemins, 103 opérations) : types régénérés, contournements retirés (`type`,
  `alertThreshold`, `endOfMonth` / `isDefault` ne sont plus renvoyés d'office). Branchés : changement de téléphone ou
  d'e-mail dans le profil (code sur la nouvelle valeur), logo de l'entreprise (envoyé, affiché puis retiré sur l'API réelle),
  « reprendre au numéro » dans la numérotation, effacement du téléphone ou de l'e-mail d'un membre. Vérification des
  réponses du dev back : voir « Réglé le 19/10 » ci-dessus.
- 2026-10-20 — L'Associé technique annonce la V1 terminée. Spec : 112 chemins, 151 opérations (+38 chemins : demandes
  de prix, BC, réceptions, prix d'achat, recouvrement, modèles de relance, promesses, dashboard, historique client) ;
  aucun supprimé. Sur l'existant : corps d'erreur décrits, tris clients et produits élargis, type de mouvement
  `INITIAL`, motif d'annulation d'inventaire, `devCode` (code OTP renvoyé sur un serveur de test). Types régénérés,
  front adapté (tris, « Stock initial », motif). typecheck + lint + 356 tests OK. Revue **sur la spec** : réponses
  réelles des nouveaux modules non vérifiées. Écarts restants avec le cahier : docs/api.md § « Écarts ».
- 2026-10-20 — Vérification en réel (admin, lecture seule) : `api.carais.org` = même backend que Render. 47 réponses
  conformes à la spec ; filtres non documentés refusés ; 422 en français ; PDF sans session = 401 ; signature sur le
  BL ; `devCode` exposé par la connexion ; CORS limité à localhost:5173. Achats, recouvrement, paiements : aucune
  donnée de test, comportements non vérifiés. Détail : docs/api.md § « Vérifié sur l'API réelle le 20/10 ».
- 2026-10-20 — Vérification complète de l'API réelle, écritures comprises : ~1 100 requêtes, 150 opérations sur 151,
  ~330 règles métier, droits des 3 rôles (membres fictifs « test V1 », code via `devCode` avec l'accord de Prince).
  Réponses conformes à la spec ; 11 anomalies métier, 9 droits différents du cahier, manques V1 confirmés.
  Rapport : `docs/reports/2026-10-20-verification-api-v1.md`. Paramètres de l'entreprise remis en l'état ; données
  de test « test V1 » laissées dans l'entreprise de test.
- 2026-10-20 — Ventes, suite de la chaîne : commandes, bons de livraison, factures, paiements (voir le tableau des
  modules). L'éditeur de devis devient commun aux trois documents (`DocumentEditorForm`, `document-schema`). Décisions
  (matrice du cahier §2.1 appliquée côté front en attendant la réponse de l'Associé technique) : BL créés et validés par
  l'administrateur et le magasinier seulement (l'API les accepte aussi du commercial) ; le magasinier lit les commandes
  pour les livrer ; encaissement : administrateur, gestionnaire et commercial ; annulation d'une facture validée :
  administrateur. Contournements d'anomalies de l'API : une commande facturée n'est plus annulable depuis le front
  (sinon sa facture reste validable), la commande est relue avant chaque BL (identifiants de lignes régénérés), « En
  retard » = filtre `overdue` (pas de statut). Échéance d'une facture : aperçu par condition de paiement (`due-date`,
  « fin de mois » = dernier jour du mois atteint, à confirmer sur l'API). typecheck + lint + 423 tests + 80 E2E OK ;
  JS initial 165 Ko gzip.
- 2026-10-20 — Retour à la règle du cahier §5.2 : déconnexion après 30 minutes d'inactivité pour tous
  (`IDLE_TIMEOUT_MINUTES`), choix retiré du profil ; marge du formulaire produit réservée à l'administrateur
  (`margins.view`). Recouvrement (`features/collections`, `/a-encaisser`) et messages de relance
  (`/parametres/relances`) branchés sur l'API réelle (voir le tableau des modules). Fausse API E2E étendue (recouvrement,
  modèles). typecheck + lint + 445 tests + 84 E2E OK.
- 2026-10-20 — Achats complets (`features/purchases`, voir le tableau des modules) et onglet Prix d'achat de la fiche
  produit. Remontés dans `shared/` pour éviter les imports entre features : PDF (`usePdfFile`, `PdfPreviewButton`,
  `pdfRowActions`), corps de liste paginée (`PagedListBody`), journal (`ActivityTimeline`), interlocuteurs
  (`shared/contacts`), avertissement de doublon (`DuplicateWarning`), graphique `PriceBars`. Corrigé : les boutons-icônes
  `w-11 px-0` gardaient le padding de leur taille (`cn` ne fusionne pas les classes) et l'icône était écrasée à 2 px
  (compteur de réception, lignes de devis, contacts, pagination…) : tailles `icon` et `iconSm`. typecheck + lint +
  478 tests + 113 E2E OK ; JS initial 110 Ko gzip (fichier principal).
- 2026-10-21 — Contrôle visuel sur l'API réelle (admin, appareil de confiance encore reconnu : pas de code SMS) des
  ventes, achats, recouvrement, clients et stock, à 1440, 768 et 390 px, avec les données « test V1 » du 20/10. Montants
  recoupés (encours, retards, tranches d'ancienneté, total encaissé). Corrigé : badges d'état étirés dans une colonne
  (`StatusBadge` en `w-fit`) ; montant reçu en grand format (maquette 09 : `MoneyInput large`, l'`inputClassName` de la
  page était écrasé) ; journaux « Action enregistrée » (`payment_added`, `reminder_sent`, `orders_created`, BL créé
  automatiquement par une facture) ; pluriels « réponse(s) » ; unités manquantes (BC, réception) ; tableau du BC trop
  serré (TVA sous le prix, seulement si une ligne en porte) ; note de la demande de prix sans libellé ; en-têtes des
  fiches client et fournisseur (nom écrasé par six boutons : actions sous l'identité) ; panneau « À encaisser »
  (lignes de facture et filtres selon la largeur du panneau : container queries) ; tablette : filtres à 4 colonnes
  tronqués (2 colonnes), colonnes secondaires masquées (échéance des factures, ville et commercial des clients, stock
  après et auteur des mouvements), badge « Plafond dépassé » qui sortait de sa carte ; motif de mouvement répété.
  typecheck + lint + 487 tests + E2E OK. Reste vu en route : historique client limité aux devis (timeline à brancher).
- 2026-10-21 — Revérification complète de l'API réelle après l'annonce « tout est OK » de l'Associé technique
  (~550 requêtes, 151 opérations + 4 nouvelles, admin et 3 rôles, écritures comprises) : rapport
  `docs/reports/2026-10-21-verification-api-v1.md`. Anomalies 2 à 11 corrigées, `devCode` toujours exposé ; nouveautés
  livrées (quantités entières par unité, dormants, photo, totaux, PDF de commande, recouvrement par facture, plafonds,
  achats au dashboard). Spec protégée par mot de passe : types non régénérés (identifiant à demander). Le front n'utilise
  encore aucune de ces nouveautés.
- 2026-10-21 — Types régénérés (spec protégée : identifiants dans `.env.local`, `scripts/api-types.mjs`). **Quantités
  entières par unité** : interrupteur « Quantités à virgule » dans les paramètres des unités (`Switch`) ; la règle
  `allowDecimals` est appliquée avant l'envoi partout où l'on saisit une quantité (stock de départ et seuil d'alerte,
  ajustement, comptage d'inventaire, lignes de devis / commande / facture, BL, demande de prix, BC, réception), avec le
  message de l'API et un clavier sans virgule. Lignes de vente : unité lue sur le produit ; lignes d'achat : par le nom
  de l'unité (`useUnitByName`), les documents d'achat ne renvoyant pas `allowDecimals`. **Inventaire** : un comptage
  avec écart est enregistré aussitôt (plus de comptage « en attente » perdu en quittant la page), le motif est exigé
  avant la validation (bouton bloqué, compteur des motifs manquants). Vérifié sur l'API réelle (unité basculée puis
  remise, ajustement refusé, inventaire INV-0009 compté puis annulé). typecheck + lint + 494 tests + E2E OK.
  À signaler : l'API accepte de rendre entière une unité dont des produits ont un stock décimal (Produit A : 148,5
  Pièce) ; un comptage juste de ce produit devient impossible.
- 2026-10-21 — Suite du plan : **historique client** branché sur `GET /customers/{id}/timeline` (remplace la liste des
  devis) ; **liste des clients** : filtre « Plafond dépassé » (`creditStatus=OVER`, badge sur la ligne), tris par
  commercial et statut ; **corrigé** : les en-têtes triables Téléphone / Encours (clients) et Prix / État (produits),
  annoncés le 20/10, ne réagissaient pas au clic (garde limitée à nom / ville / référence / stock) ; **logo** jusqu'à
  2 Mo ; **devis** : filtre « Expirés » ; **BL** : filtre par commercial (admin, gestionnaire) ; **totaux de la
  sélection** sur devis, commandes et BC (`SelectionTotals`, aussi pour les factures) ; **PDF de commande** (aperçu,
  téléchargement, partage ; pas pour le magasinier, préchargement désactivé). Vérifié sur l'API réelle. typecheck +
  lint + 505 tests + 113 E2E OK.
- 2026-10-21 — **Produits dormants** : pastille « Dormants (n) » dans le stock (filtre `dormant=true`, compteur
  `dormantCount`), badge « Dormant » (liste, cartes, fiche), dernière vente et type d'unité sur la fiche, réglage
  « Produit dormant après 30 / 60 / 90 jours » (Paramètres > Catégories et unités, rafraîchit le stock). Vérifié sur
  l'API réelle (aucun produit dormant dans l'entreprise de test). typecheck + lint + 507 tests + 113 E2E OK.
- 2026-10-21 — **Photo produit** (cahier §6.5, « photo facultative ») : envoi, remplacement et retrait dans l'onglet
  Informations de la fiche (rôles qui modifient le stock), vignette dans l'en-tête, PNG / JPEG de 2 Mo au plus contrôlés
  avant l'envoi. Mécanisme commun au logo remonté dans `shared` (`ImageUploadField`, `shared/lib/image-file`). Routes de
  la photo ajoutées à l'API simulée E2E. Typographie : 65 textes français corrigés (espace insécable devant `: ? ! ;` et
  dans « … », règle du projet). Vérifié sur l'API réelle (photo envoyée, affichée à 1440 et 390 px, puis retirée).
  typecheck + lint + 512 tests + 113 E2E OK.
- 2026-10-21 — **Recouvrement par facture** (cahier §6.7, maquette 04) : la liste « À relancer » de `/a-encaisser`
  montre par défaut les factures en retard (`GET /invoices?overdue=true`, suivi `invoice.collection`), tranche exacte
  (`minDaysOverdue` + `maxDaysOverdue`), recherche client ou numéro, commercial ; « Relancer » ouvre le panneau du client
  avec la facture choisie. Les vues par client restent (« Clients en retard », « Tous les clients qui doivent »).
  Panneau ouvert : colonnes réduites (sans commercial ni bouton) pour tenir dans la largeur. **Corrigé** : une facture
  validée, un paiement ou une annulation côté ventes ne rafraîchissaient pas « À encaisser » (cache `collections`).
  Limites de l'API : pas de filtre « factures impayées » (un seul statut à la fois : les pastilles « À venir » et
  « Toutes » de la maquette restent impossibles sans deux requêtes non paginables ensemble) et pas de tri de la liste
  des factures (le plus petit retard d'abord). Vérifié sur l'API réelle à 1440, 768 et 390 px. typecheck + lint +
  516 tests + E2E relance et axe OK.
- 2026-10-21 — **Dashboard** (cahier §6.8, maquettes 02 et 08) : `features/dashboard`, remplace l'accueil provisoire.
  Six endpoints `/dashboard*` + résumé et agenda du recouvrement, devis acceptés, produits dormants. Sections masquées
  selon le rôle (valeurs `null` de l'API) ; la marge, renvoyée aussi au gestionnaire, n'est affichée qu'à
  l'administrateur (cahier §2). Graphique en barres maison (24 mois demandés pour comparer à l'année précédente,
  étiquette sur le dernier mois, bulle au survol, tableau dépliable). Nouveaux : `KpiCard`, `formatAmount`,
  `formatMoneyCompact` (« 18,4 M Ar »), `formatLongDate`, `formatMonth`. Bouton « Préparez des promos pour cet
  article » posé sans action (désactivé). Vérifié sur l'API réelle (admin) à 1440, 768 et 390 px, période
  personnalisée comprise (juin–septembre : 91 000 Ar, cohérent avec le graphique). typecheck + lint + 534 tests +
  123 E2E OK. À confirmer avec l'Associé technique : montant des « commandes à livrer » (HT ou TTC ? 2 000 Ar pour
  deux commandes de test) ; période en minuit UTC (déjà signalé).
- 2026-10-27 — Vérification de la spec et de l'API réelle avant la suite (PWA, cloche, recherche, CSV). Spec :
  140 chemins, 184 opérations (+2 `/platform/*`) ; nouveauté côté commerçant : **formules** (`plan`, `modules`,
  `allowedRoles` sur `GET /company`, absents de `/auth/me`). Réel (admin, lecture seule, `api.carais.org`) : 35 routes
  GET + 16 fiches conformes à la spec (0 écart), entreprise de test en `BUSINESS`, CORS ouvert à
  `https://app.carais.org`. Inchangés : `devCode` renvoyé, dashboard en minuit UTC, « Pièce » entière avec des stocks de
  148,5 et 40,5, pas de lien commande → facture, ni recherche, ni notifications, ni CSV. Types régénérés, fixtures
  complétées (`plan`, `modules`, `allowedRoles`). typecheck + lint + 534 tests OK (E2E non relancés).
- 2026-10-27 — Audit du front face au cahier et à l'API, puis corrections. **Droits** : annulation d'un paiement
  réservée à l'administrateur et au gestionnaire (`payments.cancel` ; le bouton s'affichait pour le commercial, que
  l'API refuse) ; **demandes de prix et comparatif ouverts en lecture au magasinier** (cahier §2.1, API depuis le
  21/10 : onglet, fiche, comparatif, historique fournisseur, lien depuis un BC ; création, envoi, réponses, clôture,
  annulation et commande masquées). Nettoyage : 3 clés i18n inutilisées, commentaire périmé. **Documentation** remise
  à jour : `docs/api.md` (endpoints au 27/10, section « Écarts » réécrite : formules, toujours absent, anomalies
  ouvertes, droits), section « Écarts et questions » ci-dessus, couleurs PWA de `docs/architecture.md`,
  `docs/design-system.md`. typecheck + lint + 536 tests + 123 E2E OK (5 tests de rôles prévus sur ordinateur seulement ; parcours
  magasinier mis à jour).
- 2026-10-27 — **Création rapide d’un produit et d’un fournisseur** (cahier §7, « sans quitter le formulaire »).
  Produit : `shared/products/QuickProductForm` (nom, référence, unité, prix visibles du rôle ; prix vide = 0 ; TVA,
  catégorie, seuil et stock aux valeurs par défaut de l'API ; référence en double = erreur sur le champ), dans la même
  fenêtre que la recherche d'article (devis, commande, facture) et de produit (demande de prix, BC) ; réservée aux rôles
  qui créent des produits (`stock.edit` : administrateur, magasinier ; pas le commercial ni le gestionnaire, stock en
  lecture). Fournisseur : `QuickSupplierForm` (raison sociale, téléphone, ville ; 409 → choisir le fournisseur existant
  ou créer quand même), dans la recherche de fournisseurs de la demande de prix et sous le champ Fournisseur du BC.
  Corrigé en route : le fournisseur créé n'était pas sélectionné dans le BC (valeur posée avant l'apparition de
  l'option). Fausse API E2E : `POST /products`. Tests : schéma (5), E2E création rapide (5 scénarios × 2 largeurs, axe
  sur les deux fenêtres). typecheck + lint + 541 tests + 133 E2E OK ; JS initial 112 Ko gzip. Non contrôlé sur l'API
  réelle (création de données de test, code SMS nécessaire).
- 2026-10-27 — **PWA** (cahier §3.1) : vite-plugin-pwa 2.0.0 (+ workbox-window 7.4.1), manifeste (nom de
  `VITE_APP_NAME`, couleurs du logo, `standalone`), icônes PNG 192 / 512 / maskable / Apple générées depuis le symbole
  avec le Chromium de Playwright (`npm run pwa:icons`, aucune dépendance de plus), précache de la coquille (243
  fichiers, 1,8 Mo bruts), aucun `runtimeCaching`, bandeau « Une nouvelle version… » (`UpdatePrompt`, rappel
  d'enregistrer la saisie). Effet de bord utile : un écran jamais ouvert s'affiche hors connexion. **Performance**
  (Lighthouse mobile) : mesurée à 77–81 avant optimisation (LCP 3,6–3,9 s), 82–85 après (LCP 3,2 s, CLS 0) : textes des
  modules hors du JS initial (`loadAppNamespaces`, JS principal 112 → 90 Ko gzip), `modulepreload` de l'écran de
  connexion (plugin `preloadFirstScreen`), `/auth/me` lancé dès le démarrage, `preconnect` vers l'API. JS du premier
  écran : 202 Ko gzip (budget 300). Constat : mesurer en 5173 (en 4173, le CORS refuse `/auth/me` et l'API endormie
  affiche le bandeau de réveil, ce qui fausse LCP et CLS). E2E : service worker bloqué sauf `pwa.spec.ts` (2 tests).
  typecheck + lint + 541 tests + 135 E2E OK (un test unitaire a échoué une fois sous forte charge machine, non
  reproduit sur trois passages suivants). Reste : en-têtes de cache de l'hébergement, « 1er chargement < 3 s » au sens
  strict (LCP 3,2 s en 4G lente simulée).
- 2026-10-28 — Relecture de tout le code. Corrigé : la suppression d'un brouillon de facture (204 sans corps) affichait
  une erreur alors qu'elle avait réussi (`unwrapEmpty`) ; `ConfirmDialog` gardait le motif saisi d'une ouverture à
  l'autre quand la fenêtre était fermée par « Annuler » ou par l'écran après succès (deux paiements annulés de suite).
  Tests : suppression du brouillon, `ConfirmDialog` (2). typecheck + lint + 544 tests + 135 E2E OK. Reste de la
  relecture (non corrigé) : `safeRedirect` accepte une tabulation (`/%09/…`), lien WhatsApp des relances non filtré en
  `https://`, duplications entre modules (paramètres d'URL, sélecteur de produits, clés de cache en dur).
- 2026-10-28 — Suite de la relecture, corrigé : `safeRedirect` juge l'URL telle que le navigateur la lira (tabulation,
  saut de ligne, antislash) ; liens externes par `shared/lib/external-link` (`isHttpsUrl`, fenêtre ouverte sans
  `opener`) pour la relance WhatsApp, l'aperçu PDF et l'invitation ; racines de cache communes (`QUERY_ROOTS`) et
  accueil + cloche rafraîchis après chaque écriture (`invalidateSummaries`) ; paramètres d'URL des listes factorisés
  (`shared/lib/url-list`) ; un seul sélecteur de produits (`shared/products/ProductPickerDialog`, ventes et achats).
  **Recherche globale** (`features/search`) : champ de la barre du haut (Ctrl K) et loupe mobile, fenêtre de résultats
  par rubrique selon le rôle (clients, produits, fournisseurs, devis, commandes, factures, BL, BC), « Voir les N
  résultats » vers la liste filtrée, Entrée ouvre le premier. **Cloche** (`features/alerts`) : factures en retard,
  promesses non tenues, relances du jour, stock à commander, plafonds dépassés, dormants ; compteur = alertes non
  vides, rechargé toutes les 5 minutes. **Export CSV** des 13 listes principales (clients, produits, mouvements, devis,
  commandes, BL, factures, paiements, fournisseurs, demandes de prix, BC, réceptions, « À encaisser ») : liste filtrée
  relue par pages de 100, « ; » + BOM pour Excel, montants sans espaces, prix masqués selon le rôle, formules
  neutralisées, téléphones au format national. API simulée E2E : `products/summary` compte désormais stock bas,
  ruptures et dormants. Tests : 9 fichiers ajoutés (CSV, export par pages, URL de liste, liens externes, alertes,
  recherche, cloche…). typecheck + lint + 575 tests + 135 E2E OK. Non contrôlé sur l'API réelle (code SMS).
- 2026-10-28 — Nettoyage de la relecture. **size-limit** : `npm run size` (build puis JS chargé par `index.html`,
  écran de connexion compris) = 207,6 Ko gzip pour 300. Commentaires : retirés les 35 commentaires datés (« constaté
  le 21/10 », « depuis le 19/10 »…) et la plupart des renvois « maquette NN » / « cahier §x » qui ne justifiaient rien
  (79 → 17 : restent ceux qui expliquent un écart avec l'API, les 30 minutes, le budget) ; commentaire faux de
  `formatMoney` corrigé ; `DuplicateRecord` dérivé de la spec (`DuplicateCustomerDto`, TODO levé). `useSalesCache`
  typé (`cache.order(order)`, `cache.invoice(invoice, { stock })`… au lieu de `(clé, data: unknown)`). Variables
  inutilisées `VITE_ENABLE_MOCKS` et `VITE_TIMEZONE` retirées (env, `.env.example`, README). Découpage :
  `DocumentEditorForm` 412 → 329 lignes (`lib/document-editor` : aperçu des montants et lignes, testé ;
  `DocumentOptionsFields`), `InventoryDetailPage` 407 → 208 (`InventoryHeader`, `InventoryProgressCard`,
  `InventoryCountingCard`, `useInventoryCounting`), `PriceRequestComparisonPage` 367 → 227 (`lib/comparison`, testé ;
  `ComparisonByProduct`, `ProductPriceHistory`), `CollectionCustomerList` 343 → 218 (`CollectionListFilters`),
  `ReceiptForm` 337 → 223 (`ReceiptRow`, `ReceiptStockPreview`). Tests unitaires : pool `threads` (233 s → 120 à 155 s
  selon la charge) et Testing Library chargé seulement par les tests jsdom ; essayés sans gain : `isolate: false`
  (56 échecs, `vi.mock` partagés), projets séparés, `userEvent` sans délai. typecheck + lint + 586 tests + 135 E2E OK.
- 2026-10-29 — **Recette QA complète** sur l'API réelle (`qa/RAPPORT_RECETTE_CARAIS_V1.md`) : 194 exigences tracées
  (136 vérifiées, 38 partielles, 5 en échec, 6 non livrées), 35 anomalies (0 S1, 5 S2), suite Playwright sur l'API
  réelle dans `qa/e2e` (comptes QA-* par rôle, adresses @example.com). Verdict : GO avec réserves.
- 2026-10-30 — Corrections issues de la recette. **Inactivité partagée entre onglets** (QA-009) : `shared/auth/idle-timer`
  (BroadcastChannel, horodatages seulement ; avant de déconnecter, l'onglet demande aux autres leur dernière activité),
  8 tests unitaires (faux minuteurs, faux canal) qui échouent sans le partage ; E2E réel « deux onglets » vert, rouge
  sans le correctif. **Fiche commande à 768 px** (QA-002) : les grilles des fiches et formulaires à colonnes
  (`grid-cols-1`, 12 écrans) ne s'élargissent plus au contenu du tableau ; vérifié à 390, 768, 1024 et 1440 px sur
  7 fiches. **Identifiants réels retirés des tests** (QA-003) : mot de passe et téléphone de l'admin de test remplacés
  par des valeurs fictives (4 fichiers). Constaté : l'API ne renvoie plus `devCode`. typecheck + lint OK ; Vitest
  594 tests : 593 OK, 1 à 2 échecs selon le passage dans `CollectionPage.test.tsx` (panneau pas encore chargé au bout
  d'une seconde quand toute la suite tourne ; 6/6 relancé seul) : instabilité à corriger (attente plus longue). Reste : changer le mot de passe
  du compte admin de test (il a été versionné dans un test), hébergement sur `app.carais.org`.
- 2026-10-30 — **Vérification de l'API après l'annonce « code OTP par e-mail »** (appels réels + spec comparée à celle
  du 27/10). Confirmé : code par e-mail pour un compte qui a un e-mail, par SMS pour un compte sans e-mail (dont l'admin
  de test) ; `devCode` absent ; e-mail obligatoire pour inviter un membre et impossible à effacer (422). Le front affiche
  l'erreur sur le champ E-mail mais présente encore le téléphone comme moyen de recevoir les codes : à adapter. La spec
  apporte aussi compteurs par statut, lien commande → facture, remises et lignes libres des BC, numérotation annuelle,
  moyens de paiement, formule dans `/auth/me` (détail : docs/api.md § « Spec du 30/10 »). Types **non** régénérés
  (24 erreurs de typage à traiter avec l'adaptation) ; typecheck vert.
- 2026-10-30 — **Mise en ligne sur Netlify** (site `carais-app`, compte de Prince) : `netlify.toml` (build, variables,
  renvoi vers `index.html`, cache `immutable` sur `assets/`, CSP et en-têtes de sécurité, type du manifeste). Build de
  production vérifié avant publication avec l'émulateur Netlify sur 5173 et `api.carais.org` : connexion, 6 écrans,
  aperçu PDF, service worker, 0 violation de CSP. Production publique sur `https://carais-app.netlify.app` (protection
  « Netlify login » limitée aux versions de test), en-têtes vérifiés sur le vrai serveur. Domaine `app.carais.org`
  déclaré ; reste le CNAME chez Gandi (`app → carais-app.netlify.app`), puis le certificat HTTPS. À faire côté API :
  liens d'invitation encore construits sur `http://localhost:5173`.
- 2026-10-30 — **`https://app.carais.org` en ligne** (CNAME Gandi → `carais-app.netlify.app`, certificat Let's Encrypt).
  Test de fumée réel (`qa/e2e/deploy-smoke.spec.ts`) : connexion par `api.carais.org` (cookie HttpOnly + Secure,
  même site), 6 écrans, PDF 200 `application/pdf`, service worker, installable, 0 violation de CSP de l'application ;
  `http://` → 301 `https://`, `carais-app.netlify.app` → 301 `app.carais.org`. Constat : l'offre gratuite de Netlify
  injecte un badge « Powered by Netlify » que la CSP bloque (décision à prendre : l'autoriser, offre payante ou autre
  hébergeur). Reste côté API : liens d'invitation sur `http://localhost:5173`.
- 2026-10-30 — **Création de compte testée sur la production** (`https://app.carais.org`) : invitation par l'admin
  (201), lien ouvert sur téléphone, mot de passe (204), première connexion → code **reçu par e-mail** (Gmail) ; code faux
  refusé avec « Code incorrect ou expiré. », bon code → arrivée sur Ventes (commercial), cookies HttpOnly + Secure
  30 jours, membre « Actif » côté admin. Constaté : lien d'invitation de l'API encore sur `http://localhost:5173` (à
  corriger à la main avant envoi) ; formulaire d'invitation présentant encore le téléphone pour les codes SMS (laissé
  tel quel à la demande de Prince). Captures : `qa/evidence/deploy/invitation/`.
- 2026-11-02 — **Retours de l'associée après la mise en ligne** (spec du 30/10). Types régénérés (22 erreurs de typage
  corrigées). **Compteurs par statut** : pastilles d'état avec leur nombre (`counts`) sur les devis, commandes, BL,
  factures et BC, à la place du menu « État » (composant `StatusChips`, défilement sur téléphone) ; paiements : menu des
  modes conservé. **Factures « À venir »** : pastille de la liste des factures (`overdue=false`) et, dans « À encaisser »
  (maquette 04), Factures impayées En retard / À venir / Toutes (`status=ISSUED&status=PARTIALLY_PAID`) avec compteurs ;
  les factures ouvertes d'un client et le choix de la facture à encaisser en une seule requête. **Moyens de paiement
  acceptés** : cases à cocher dans Paramètres > Factures (section « Paiement » avec coordonnées bancaires et mobile
  money) ; l'encaissement ne propose que ceux-là (décision de Prince). **Numérotation annuelle** : interrupteur par type
  de document, aperçu avec l'année, conseil pour repasser en continue (l'API exige alors un numéro plus grand), mention
  « Annuelle / Continue » dans la liste. **BC** : lignes libres, remise par ligne et globale, erreurs 422 reportées ligne
  par ligne, fiche (ligne libre « n'entre pas en stock », remises, sous-total et remise de l'API) ; réception sans les
  lignes libres. **E-mail obligatoire** pour inviter un membre, téléphone facultatif ; texte du changement de numéro du
  profil (code envoyé à l'e-mail du compte). En plus (accord de Prince) : facture de la commande lue sur la commande
  (`invoice`). Mis en commun : libellés et ordre des moyens de paiement (`shared/lib/payment-methods`), lecture des
  remises (`shared/lib/discount-input`), réglages de l'entreprise lus hors paramètres (`useCompanySettings`). Corrigé en
  route : `Switch` incluait son explication dans son nom accessible ; clé React en double dans l'agenda d'« À encaisser ».
  Vérifié sur l'API réelle (admin) : compteurs (suivent la recherche, pas le filtre d'état), `overdue=false`, statuts
  multiples, `invoice` des commandes, 422 (moyens de paiement vides, ligne libre sans désignation, membre sans e-mail,
  numérotation continue sans nouveau numéro), BC de test BC-2026-0001 (calcul identique au franc près, puis annulé
  « Test ») ; captures à 1440 et 390 px de 9 écrans. typecheck + lint + 607 tests Vitest + 135 E2E OK (un test de rôles
  instable une fois sous charge, vert relancé seul ; parcours « relance », audit « Factures et TVA » et création rapide
  du BC adaptés aux nouveaux libellés). Reste : formule dans
  `/auth/me` (menus selon l'offre).
- 2026-11-02 — Titres des fiches et des pages de modification : un numéro de document (`BC-2026-0001`) n'est plus
  coupé après un tiret sur téléphone (`shared/ui/NoBreakNumbers`, aussi dans `PageHeader`). typecheck + lint +
  609 tests Vitest + 135 E2E OK. **Publié en production** (`https://app.carais.org`, netlify-cli 27.16.1) puis contrôlé
  avec la session admin : pastilles et compteurs (devis, factures « À venir », BC), « À encaisser », fiche BC avec
  ligne libre et remises, facture de la commande, moyens de paiement des paramètres, encaissement sans « Autre ».
  Seule alerte : le badge « Powered by Netlify » bloqué par la CSP (déjà connu).
- 2026-11-03 — Retour de l'associée : **entreprise non assujettie à la TVA**, plus de « HT » ni de « TTC » (comme les
  PDF de l'API) : « Sous-total », « Total », colonnes « Prix unitaire » et « Total » sur les devis, commandes, factures
  (fiches et éditeur), BC (fiche, formulaire, liste, export CSV), offres et comparatif des demandes de prix, accueil
  (« Chiffre d'affaires », détails des cartes). La mention reste quand l'entreprise est assujettie ou que le document
  porte de la TVA (même règle que la ligne « TVA »). Variante `_vat` des clés (`vatContext`). Vérifié sur l'API réelle
  (F-0024, D-0020 en modification, C-0014, BC-2026-0001, accueil). Test : `DocumentTotals.test.tsx`.
  typecheck + lint + 611 tests Vitest + 135 E2E OK. Publié en production le 03/11 ; contrôlé sur `app.carais.org` :
  aucun « HT » ni « TTC » sur la facture F-0024, le devis D-0020, la commande C-0014, le BC et l'accueil.
- 2026-11-24 — **Retours du testeur** (8 points). **Paiement** : bouton « Annuler » visible sur chaque paiement de la
  facture (était une simple croix), motif obligatoire, **administrateur seulement** (le gestionnaire ne l'a plus).
  **Facture** : « Annuler la facture » (administrateur, motif) proposé aussi avec des paiements ou payée ; l'API refuse
  tant qu'un paiement est actif et son message s'affiche dans la fenêtre. **Mouvements** : filtre « Produit » (recherche
  parmi les produits actifs et désactivés, `?produit=`, compris dans l'export CSV ; absent de l'onglet de la fiche
  produit). **Accueil** : 9 indicateurs ajoutés, tous lus dans `GET /dashboard` (CA TTC, nombre de factures, panier
  moyen, encaissé avec évolution, clients au-delà du plafond, produits actifs, achats reçus, bons de commande à
  recevoir, réceptions validées), bouton « Choisir les indicateurs » (cases par section, selon le rôle ; CA TTC proposé
  seulement s'il diffère du CA) ; par défaut, les 8 cartes du cahier ; choix gardé par personne sur l'appareil
  (`localStorage`, noms de cartes seulement, décision de Prince). **Fiche client** : « Commercial responsable » en
  lecture seule pour le commercial (création et modification), non envoyé à l'API. **Réception d'achat** : au-delà du
  reste à recevoir, erreur sous la ligne dès la saisie (« Il ne reste que N à recevoir : le surplus se traite par un
  ajustement de stock. », texte de l'API), « + » s'arrête au reste, l'aperçu du stock ignore la ligne, le résumé le
  signale au lieu de « Tout est arrivé », validation bloquée (QA-030). **Stock** : vignette de la photo produit dans la liste et les cartes mobiles (chargée à l'approche
  de l'écran). **Interlocuteurs** (clients et fournisseurs, formulaire commun) : « Indiquez un téléphone ou un e-mail. »
  sous le téléphone avant l'envoi. Composants : `TextField` `invalid` (erreur affichée ailleurs) et fond gris en
  lecture seule ; `ProductPhoto` taille `xs`. typecheck + lint + 639 tests Vitest + 135 E2E OK (au second passage, « PWA hors connexion » resté sur « Chargement… » sous charge, vert relancé seul) ; captures à 1440 et
  412 px sur l'API simulée (accueil et choix des indicateurs, stock, mouvements, réception, facture, client du
  commercial) : fenêtre de choix passée sur deux colonnes, résumé de réception corrigé. **Non fait** : types non
  régénérés (commande refusée dans cette session), aucun contrôle sur l'API réelle (à faire : message de l'API pour une
  facture avec paiement, règle téléphone ou e-mail côté fournisseurs). **Publié en production** le 24/11
  (`https://app.carais.org`, netlify-cli 27.20.1) : même fichier principal que le build local, nouveaux textes servis.
  Contrôle avec l'API réelle non fait (session admin de la recette expirée). Poste : Vitest échoue
  (« failed to find the current suite ») si le dossier courant a la lettre de lecteur en minuscule ; lancer depuis
  « C: » en majuscule.
