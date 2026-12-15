# Design system — Carais V1

> Les maquettes portent l'ancien nom « Aure » : partout (logo, titres, textes), afficher **Carais**.
> Les maquettes donnent la **structure** des écrans ; les **couleurs** viennent du logo Carais (voir § Tokens).

Source : maquettes validées (`docs/design/screens/*.png`), extraites de `Carais — Design V1.html`
(export groupé de 14 pages, rangé à côté du projet dans `C:\Users\Dell\Carais`). Ce fichier contient exactement les
mêmes 14 écrans : inutile de l'ouvrir. Les fichiers `docs/design/html/*.html` contiennent le
HTML statique de chaque écran avec les styles exacts (couleurs, tailles, espacements) : s'en servir pour les valeurs,
**pas** pour copier le markup (styles inline à convertir en classes Tailwind + composants).

## Principes (les 5 règles d'expérience)
1. **L'argent d'abord** : l'accueil montre ce qui rentre, ce qui manque et quoi faire aujourd'hui.
2. **Une action principale par écran** : un seul bouton orange (`brand`) (Relancer, Encaisser, Commander).
3. **Les mots du commerçant** : « À encaisser » plutôt que « créances » ; « Le client paie sous 30 jours » plutôt que « échéance ».
4. **Un état toujours lisible** : chaque facture, produit ou commande porte un badge écrit en toutes lettres.
5. **Pensé pour le téléphone** : boutons ≥ 44 px, saisie au pouce, écrans légers pour la 3G/4G.

## Tokens (source unique : `src/index.css`, bloc `@theme`)

**Décision du 17/10/2026 (Prince) : les couleurs viennent du logo Carais**, plus des maquettes « Aure ».
Style visé : corporate, sobre, moderne — bordures fines, ombres discrètes, rayons modérés, pas de dégradé ni d'effet
décoratif. Le fichier `src/index.css` fait foi ; ce tableau en est le résumé.

| Token | Valeur | Usage |
|---|---|---|
| `ink` | `#0D2E43` | Bleu du logo : barre latérale, panneau de marque, titres |
| `ink-deep` | `#0D2031` | Bleu profond du logo : voile des fenêtres, fonds pleins |
| `ink-soft` | `#17415C` | Item actif / survol sur fond bleu |
| `ink-muted` | `#B7C4CE` | Texte sur fond bleu (7,6:1) |
| `brand` | `#B84A2E` | **Action principale uniquement** — orange du logo assombri pour le contraste (blanc dessus 5,2:1) |
| `brand-dark` | `#9A3C24` | Survol / appui du bouton principal |
| `brand-tint` | `#FBEEE9` | Fond léger orange |
| `brand-logo` | `#D55B3C` | Orange exact du logo : décoratif seulement (blanc dessus 3,9:1 → jamais pour du texte) |
| `sand` | `#F1A639` | Or du logo : détails sur fond bleu (coches, filet) |
| `sand-light` | `#F6C877` | Libellé actif de la barre latérale |
| `canvas` / `surface` / `surface-alt` | `#F4F6F8` / `#FFFFFF` / `#F8FAFB` | Fond général, cartes et champs, survol |
| `text` / `text-secondary` / `text-tertiary` / `text-disabled` | `#15293A` / `#4E5D6C` / `#5E6B78` / `#98A3AE` | Neutres légèrement bleutés, accordés au logo |
| `border` / `border-strong` / `border-subtle` / `border-alt` | `#E1E6EB` / `#C5CED6` / `#EDF0F3` / `#D3DAE1` | Cartes, champs, séparateurs |
| `success*` `info*` `warning*` `danger*` `neutral*` | voir `index.css` | Statuts : `-bg` fond, `-fg` texte, sans suffixe = point / icône |

Rayons : `rounded-control` 8 px (boutons, champs) · `rounded-card` 12 px · `rounded-item` 6 px · `rounded-pill` 6 px.
Ombres : `shadow-card` (à peine visible) et `shadow-overlay` (menus, fenêtres). Tailles ajoutées : `text-title`
(28 px) et `text-md` (15 px). Utilitaire maison : `pb-safe` (marge de la barre de geste sur mobile).

Police : **DM Sans Variable**, auto-hébergée (`@fontsource-variable/dm-sans`) : aucun appel réseau bloquant.

Remarques Tailwind 4.3 (vérifiées sur Carais-UI) : pas de `tailwind.config.js`, tout passe par `@theme` dans
`src/index.css`. `transparent`, `current` et `inherit` restent disponibles malgré `--color-*: initial`.
`--breakpoint-xl` passe de 1280 à 1200 px ; `sm`, `lg` et `2xl` gardent leurs valeurs par défaut.
Classes uniquement à partir des tokens : ni hexadécimal, ni valeur arbitraire (`bg-[#…]`, `w-[13px]`) ;
l'opacité sur un token est permise (`bg-ink-deep/40`, `ring-ink/12`).

## Logo
Fichiers vectoriels fournis le 17/10/2026, rangés dans `src/assets/brand/` (servis par Vite, mis en cache longue durée) :

| Fichier | Usage |
|---|---|
| `carais-logo.svg` | Symbole + nom, **sans** signature : en-têtes sur fond clair (connexion mobile) |
| `carais-logo-white.svg` | Même chose pour fond bleu (barre latérale, panneau de connexion) |
| `carais-symbole.svg` / `carais-symbole-white.svg` | Icône seule (en-tête mobile, barre latérale réduite, favicon) |
| `carais-logo-horizontal.svg` / `carais-logo-vertical.svg` | Originaux avec signature « Centralise - Accompagne - Rentabilise… » (documents, PDF, écran d'accueil PWA) |

Les variantes sans signature et blanches sont **dérivées** des originaux (groupe `slogan` retiré, bleus remplacés
par du blanc) : si le designer livre une nouvelle version, les régénérer. Le composant `Logo` (`shared/ui/Logo.tsx`)
choisit le fichier (`variant="color" | "white" | "symbol" | "symbolWhite"`). `public/favicon.svg` = le symbole.
Les JPEG d'origine restent dans `docs/design/brand/` comme référence. Icônes PWA (27/10) : `public/pwa-192x192.png`,
`pwa-512x512.png` (fond transparent), `maskable-icon-512x512.png` et `apple-touch-icon-180x180.png` (fond blanc,
symbole dans la zone sûre), générées depuis le symbole par `npm run pwa:icons`.

## Typographie
| Taille | Graisse | Usage |
|---|---|---|
| 28 px | 700 | Titre d'écran |
| 20 px | 700 | Montant clé |
| 16 px | 600 | Titre de bloc |
| 14–15 px | 400–600 | Texte courant, tableaux, boutons (15/600) |
| 12–13 px | 400 | Légendes, texte secondaire (`text-secondary`) |
Grands montants des cartes KPI : 30–32 px / 700, suffixe « Ar » plus petit.

## Espacements
Échelle : 8 · 12 · 16 · 22 · 28 · 40 px. Rayons : 8 px (contrôles), 12 px (cartes).

## Composants (`src/shared/ui/`)

Déjà en place (17/10/2026) : `Button`, `TextField` (libellé, aide, erreur, `labelAside`), `PasswordField`,
`PasswordStrengthMeter`, `Checkbox`, `Alert`, `Logo`, `PageHeader`, `PageTitle`, `TextLink`, `Spinner`, `Skeleton`,
`ErrorState`, `ForbiddenState`, `FullPageLoader`, `StatusBanners` (hors connexion + réveil du serveur), `FormSection` (titre + explication facultative),
`FormSkeleton`, `BackLink`, `ChoiceCards` (un choix parmi quelques-uns, en cartes titre + explication : TVA),
`SectionNav` (sections d'une page en pastilles, la section active défile en vue sur mobile), `RowActions` (menu « … »
des actions secondaires d'une ligne), `UserAvatar` (initiales, variante `muted` pour un compte désactivé).
`SelectField` accepte une aide (`hint`) comme `TextField`. `TextField` : `hideLabel` (libellé réservé aux lecteurs
d'écran, pour un champ dans une ligne déjà titrée : quantités d'un BL). Badges des BL (`DELIVERY_BADGE`), des
factures (`invoiceBadge` : « En retard » d'après `isOverdue`, l'API n'a pas ce statut) et des paiements
(`paymentRecorded` / `paymentCancelled`) dans `shared/ui/status/sales-status.ts`.
`ConfirmDialog` : `requireReason` (annulation) ou `optionalReason` (refus d'un devis). Badges des devis et commandes :
`shared/ui/status/sales-status.ts` (`quoteBadge` affiche « Expiré » à partir de `isExpired`). Formats ajoutés :
`formatPercent` (« 12,5 % »), `amountInWords` (« Mille huit cents ariary »). `TextField` : le suffixe (unité, devise, bouton) est placé à côté du texte, jamais par-dessus.
`DataTable` : colonnes secondaires `visibleFrom: 'xl'` (masquées sur tablette), lien de ligne facultatif.
Ajouts du 20/10 : `Button` tailles `icon` (44 × 44) et `iconSm` (44 × 38) pour les boutons-icônes (ne pas écrire
`w-11 px-0` : `cn` ne fusionne pas les classes, le padding de la taille l'emporte) ; `StatusBadge` accepte `detail`
(« Manque 30 ») ; `PriceBars` (petit graphique de prix, valeurs reprises dans un tableau pour les lecteurs d'écran) ;
`PagedListBody` (4 états d'une liste paginée) ; `ActivityTimeline` (journal d'un document) ; `PdfPreviewButton` +
`pdfRowActions` avec `usePdfFile` ; `DuplicateWarning` (409 client ou fournisseur) ; `shared/contacts/ContactList`.
Badges des achats : `shared/ui/status/purchase-status.ts`.
Ajouts du 21/10 : `ImageUploadField` (image envoyée à l'API : aperçu fourni, contrôle PNG / JPEG 2 Mo avant l'envoi via
`shared/lib/image-file`, remplacement, retrait confirmé ; logo et photo produit) ; `SelectionTotals` (pied de liste : totaux de toute la sélection, calculés par l'API) ; `Switch` (interrupteur oui / non accessible, `role="switch"`, libellé + explication : « Quantités à
virgule » des unités) ; quantités : `parseQuantityInput(texte, allowDecimals)` et `quantityInputMode` (clavier sans
virgule pour une unité entière), message commun `quantity.integerOnly` (celui de l'API). `TextField` / `MoneyInput` option `large` (64 px, texte 24 px : montant clé, « Montant reçu » de la
maquette 09) ; `StatusBadge` ne s'étire plus dans une colonne flex (`w-fit`). Dans un panneau étroit, disposer selon
la largeur du conteneur (`@container` + `@md:`), pas celle de l'écran. Tableaux sur tablette : au plus 5 colonnes
visibles, les autres en `visibleFrom: 'xl'`.
Ajouts du 24/11 : `TextField` `invalid` (bordure rouge et `aria-invalid` sans message intégré : message affiché
ailleurs et relié par `aria-describedby`, comme sous une ligne de réception) ; fond gris en lecture seule
(`readOnly`, ex. « Commercial responsable » du commercial) ; `ProductPhoto` taille `xs` (40 px, vignette de liste,
`decorative`, chargée à l'approche de l'écran). Accueil : « Choisir les indicateurs » (`KpiChooserDialog`, cases par
section).
Ajouts du 02/11 : `StatusChips` (pastilles d'état d'une liste avec le nombre de documents de chacune, `counts` de l'API ;
« Tous » en premier ; défilent sur une ligne sur téléphone, passent à la ligne sur ordinateur) : devis, commandes, BL,
factures, BC, demandes de prix, réceptions ; la liste des paiements garde un menu (mode de paiement). Moyens de
paiement : ordre et libellés communs (`shared/lib/payment-methods`, `common:paymentMethods`). `Switch` : l'explication
est une description (`aria-describedby`), plus une partie du nom. `LinkedDocuments` : date facultative. `NoBreakNumbers` :
un numéro de document reste sur une ligne dans un titre (`PageHeader` et en-têtes des fiches).
Libellés de montants (03/11, comme les PDF de l'API) : « HT » et « TTC » seulement si l'entreprise est assujettie ou si
le document porte de la TVA ; sinon « Sous-total », « Total », « Prix unitaire » (variante `_vat` des clés i18next,
`shared/lib/vat-context`) : devis, commandes, factures, éditeur, BC, offres fournisseurs, accueil.
Création rapide (27/10, cahier §7) : lien « Absent ? Créer… » sous les résultats d'une recherche, formulaire court
**dans la même fenêtre** que la recherche (pas de fenêtre empilée), l'élément créé est choisi aussitôt. Client :
`sales/QuickCustomerDialog` ; produit : `shared/products/QuickProductForm` + `QuickProductLink` (rôles `stock.edit`) ;
fournisseur : `purchases/QuickSupplierForm` + `QuickSupplierLink`. Doublon 409 : « Choisir » l'existant ou « Créer
quand même ».
Typographie : espaces insécables devant `? : ! ;`, dans « … », entre une quantité et son unité (`formatQuantityWithUnit`).

| Composant | Spécification |
|---|---|
| `Button` | Variantes `primary` (`brand`, texte blanc), `secondary` (blanc, bordure `border-strong`), `ghost` ; liens texte = `TextLink`. Hauteur 44 px (38 px en ligne de liste), rayon 8, 15/600. État `loading` → désactivé + spinner. |
| `StatusBadge` | Pastille 7 px + libellé, fond/texte selon le ton (`success`, `info`, `warning`, `danger`, `neutral`), rayon 6, 13/600. Le libellé vient de la table centralisée `shared/ui/status/status-map.ts`. |
| `MoneyInput` | Champ grand format (20/700), suffixe « Ar », espaces de milliers automatiques, pas de décimales, négatif interdit par défaut. Valeur exposée = entier en plus petite unité. |
| `Card` / `KpiCard` | Fond blanc, bordure `border`, rayon 12, `shadow-card`. KPI « à encaisser » mis en avant en fond bleu nuit (`highlight`), détail en `sand-light`. KPI cliquable → liste détaillée (le libellé est le lien, étendu à la carte). `unit` en plus petit (« Ar ») ; `compactValue` sur téléphone (« 18,4 M Ar ») ; `cta` = bouton visuel de même destination (« Voir et relancer », maquette 08). `KpiCardSkeleton` pour le chargement. |
| `TodoRow` (« À faire ») | Icône/point de couleur + « un fait + un bouton » (ex. « Épicerie Soa doit 1 200 000 Ar » + Relancer). |
| `DataTable` | En-têtes 13 px secondaires, lignes séparées par `border-subtle`, tri, pagination serveur, filtres en « chips », cartes sur mobile. |
| `PeriodChips` | Sélecteur de période en pilules (actif = fond bleu nuit, texte blanc) : `features/dashboard/components/PeriodPicker` (`FilterChip` 44 px, dates « Du / Au » pour « Personnalisée »). |
| `SearchSelect` | Recherche à la frappe (debounce 300 ms) + création rapide. |
| `ConfirmDialog` | Radix Dialog ; champ motif obligatoire pour une annulation. |
| `EmptyState`, `ErrorState`, `Skeleton`, `StatusBanners` | États obligatoires ; listes paginées : `PagedListBody` les enchaîne. |
| Icônes | `lucide-react`, 20 px, trait 1.8. |

## Ton des statuts
| Ton | Exemples |
|---|---|
| success | Payée, Accepté, Livré, En stock, Reçu |
| info | À venir, Envoyé, Émise, Confirmée, Préparé |
| warning | Stock bas, Partiellement payée / livrée / reçu, Promesse |
| danger | En retard, Rupture, Refusé, Annulée, Expiré |
| neutral | Brouillon, Inactif |

## Navigation (maquettes)
- **Ordinateur (≥ 1200 px)** : barre latérale bleue (`ink`) 240 px ; **tablette (768–1199 px)** : icônes seules (72 px) — logo, Accueil, Ventes, À encaisser (compteur rouge), Clients, Stock,
  Achats ; en bas Paramètres, Aide. Item actif : fond `ink-soft`, texte `sand-light`. Topbar : recherche globale
  (« Rechercher un client, un produit, une facture… »), cloche avec compteur, avatar initiales + nom + « Entreprise · Rôle ».
- **Mobile** : en-tête (logo + nom de l'entreprise + cloche), barre basse Accueil · Ventes · Clients · Stock · Plus
  (actif en `brand`), bouton flottant « + » `brand` 60 px (`app/layouts/shell/QuickCreate`, maquette 08) : panneau
  « Créer » avec Nouveau devis, Nouvelle facture, Nouveau client et Encaisser selon le rôle ; masqué sur les
  formulaires (`…/nouveau`, `…/modifier`…) et si le rôle ne peut rien créer.
- Recherche globale (`features/search`, 28/10) : champ de la barre du haut (Ctrl K), loupe dans l'en-tête mobile ;
  fenêtre de résultats groupés par rubrique selon le rôle, Entrée ouvre le premier. Écart avec la maquette 02 : le
  champ ouvre une fenêtre (même comportement sur téléphone) au lieu d'une liste déroulante sous le champ.
- Cloche (`features/alerts`, 28/10) : bouton 44 px bordé, compteur rouge = nombre d'alertes non vides (« 9+ »),
  menu de liens vers les listes filtrées. « Aide » : pas de contenu, non affichée.
- Export CSV (28/10) : `ExportCsvButton` (secondaire, avant l'action principale), `useCsvExport` et `useCsvFormat`
  (`shared/lib/csv` : « ; », BOM, montants sans espaces, formules neutralisées), sur les 13 listes principales.
- `shared/products/ProductPickerDialog` : sélecteur de produits commun aux ventes et aux achats (libellés, détail et
  prix fournis par le module). `Modal` : `initialFocus` ; `SearchInput` : `ref`, `onKeyDown`.
- Les entrées s'affichent selon le rôle (ex. WAREHOUSE : pas d'Accueil ni d'À encaisser).

## Index des maquettes
| Fichier | Écran |
|---|---|
| 01-principes-et-charte | Principes, couleurs, typo, composants |
| 02-accueil-ordinateur | Dashboard (ordinateur) |
| 03-ventes-nouvelle-facture | Éditeur de facture + chaîne documentaire |
| 04-recouvrement-a-encaisser | Recouvrement |
| 05-clients-fiche-client | Fiche client |
| 06-stock | Liste produits / stock |
| 07-achats-comparer-les-offres | Comparatif des demandes de prix |
| 08-mobile-accueil | Dashboard (mobile) |
| 09-mobile-encaisser-un-paiement | Encaissement (mobile) |
| 10-ventes-tous-les-documents | Liste des documents de vente |
| 11-achats-reception-de-marchandise | Réception d'achat |
| 12-stock-inventaire | Inventaire |
| 13-connexion | Connexion |
| 14-parametres | Paramètres |

Écrans sans maquette (OTP, mot de passe oublié, profil, listes clients, fiche produit…) : les composer avec les mêmes
composants et le même langage visuel, puis demander validation.
