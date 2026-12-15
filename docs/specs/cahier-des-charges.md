# MadaBusiness OS – Cahier des charges frontend V1

> Conversion fidèle en Markdown du PDF `Cahier_des_charges_Frontend_V1_MadaBusiness.pdf` (v1.0, 01/01/2026).
> Le PDF original est dans ce dossier. En cas de doute, le PDF fait foi.
> **Nom définitif de l'application : Carais** (remplace « MadaBusiness OS »).

## 1. Présentation du projet

### 1.1 Contexte
MadaBusiness OS (nom commercial définitif à confirmer) est un logiciel de gestion en ligne (SaaS) destiné aux
petites et moyennes entreprises malgaches, principalement dans le commerce et la distribution. Il permet au
dirigeant de gérer ses clients, ses ventes, son stock, ses achats et son recouvrement depuis une seule
application, et de suivre la santé de son entreprise sur un tableau de bord.

### 1.2 Objectif de la V1
Livrer en trois (3) mois une application web installable (PWA), utilisable sur ordinateur et sur téléphone,
couvrant six modules : Clients, Ventes, Stock, Achats, Recouvrement et Dashboard, ainsi que
l'authentification et les paramètres de l'entreprise.

### 1.3 Périmètre du présent document
Uniquement l'application frontend : écrans, parcours, composants, règles d'affichage, intégration avec l'API
backend, qualité et livrables. Le backend (API, base de données, calculs de référence, génération des PDF,
sécurité serveur) est réalisé par l'Associé technique.

### 1.4 Hors périmètre V1
- Application mobile native (Android / iOS) : la V1 est une PWA uniquement.
- Paiement mobile money intégré, relances automatiques WhatsApp/SMS, assistant IA : prévus en V2.
- Gestion multi-dépôt, comptabilité générale, paie et RH.
- Interface en malgache (prévoir l'internationalisation, mais seul le français est livré).

## 2. Utilisateurs et rôles

Chaque utilisateur appartient à une seule entreprise cliente en V1. Le frontend adapte les menus et les
boutons au rôle de l'utilisateur connecté ; le backend reste seul garant des droits.

| Rôle (code API) | Description |
|---|---|
| Administrateur / patron (`ADMIN`) | Accès complet, y compris paramètres, utilisateurs, marges et dashboard complet. |
| Commercial (`SALES`) | Clients, devis, commandes, factures de ses clients, consultation du stock. Pas d'accès aux prix d'achat ni aux marges. |
| Magasinier (`WAREHOUSE`) | Produits, mouvements de stock, inventaires, réceptions d'achats, bons de livraison. Pas d'accès aux montants de vente. |
| Gestionnaire – comptable / recouvrement (`MANAGER`) | Factures, paiements, recouvrement, achats, consultation du dashboard. |

### 2.1 Matrice des droits (L = lecture, E = écriture, — = aucun accès)

| Module | ADMIN | SALES | WAREHOUSE | MANAGER |
|---|---|---|---|---|
| Dashboard | E | L (ses chiffres) | — | L |
| Clients | E | E | — | L |
| Ventes (devis, commandes, factures) | E | E | L (BL) | E |
| Bons de livraison | E | L | E | L |
| Stock et produits | E | L (sans prix d'achat) | E | L |
| Achats et fournisseurs | E | — | L / E (réceptions) | E |
| Recouvrement | E | L (ses clients) | — | E |
| Paramètres et utilisateurs | E | — | — | — |

## 3. Exigences générales

### 3.1 Plateforme et compatibilité
- PWA : installable depuis le navigateur (manifeste, icônes 192 et 512 px, service worker). Mise en cache de
  l'interface (coquille applicative) ; les données sont toujours chargées en ligne.
- Responsive, mobile first : largeur minimale 360 px. Trois points de rupture : mobile (< 768 px),
  tablette (768–1199 px), ordinateur (≥ 1200 px).
- Navigateurs : Chrome et Edge (2 dernières versions), Firefox, Safari iOS 16+, navigateur Android récent.

### 3.2 Performance (connexions 3G/4G à Madagascar)
- Premier chargement < 3 s en 4G, poids JavaScript initial < 300 Ko compressé (chargement différé des modules).
- Pagination côté serveur pour toutes les listes (20 éléments par page par défaut).
- Recherche avec temporisation (300 ms) pour limiter les appels réseau.
- Score Lighthouse : Performance ≥ 80 sur mobile, PWA et Accessibilité ≥ 90.

### 3.3 Langue et formats
- Langue : français. Tous les textes passent par un fichier de traduction (i18n) pour permettre l'ajout du malgache plus tard.
- Monnaie : Ariary, sans décimales, séparateur de milliers espace, suffixe « Ar » (exemple : 1 250 000 Ar).
- Dates : jj/mm/aaaa ; heures : HH:mm. Fuseau horaire : Indian/Antananarivo (UTC+3).
- Téléphones : format malgache +261 XX XX XXX XX, saisie tolérante (034…, 032…, 033…, 038…).

### 3.4 Accessibilité et ergonomie
- Contraste minimal 4,5:1 pour le texte, cibles tactiles d'au moins 44 × 44 px.
- Navigation complète au clavier sur ordinateur, libellés sur tous les champs.
- Les statuts ne sont jamais signalés par la couleur seule : toujours un libellé (exemple : « En retard »).
- Utilisateurs peu habitués à l'informatique : vocabulaire simple, actions principales toujours visibles,
  confirmation avant toute suppression ou annulation.

## 4. Stack technique et conventions
Le développeur est libre de choisir son stack mais doit prévenir avant de commencer (voir `docs/decisions/0001-stack-frontend.md`).

### 4.1 Conventions
- Code hébergé sur le dépôt GitHub de la société dès le premier jour ; aucune copie hors de ce dépôt.
- Branches : `main` (production), `develop` (recette), une branche par fonctionnalité ; fusion par pull request
  relue par l'Associé technique.
- Configuration par variables d'environnement uniquement (`.env` non versionné, `.env.example` versionné).
  Aucune URL ni clé écrite en dur dans le code.
- Aucun secret dans le code frontend : tout ce qui est dans le navigateur est public.
- README à jour : installation, lancement, variables d'environnement, déploiement.

## 5. Architecture de l'interface

### 5.1 Structure générale
- Ordinateur : barre latérale gauche (logo, modules, paramètres), barre supérieure (recherche globale, nom de
  l'entreprise, notifications d'alertes, menu utilisateur).
- Mobile : barre de navigation basse avec 5 entrées (Dashboard, Ventes, Clients, Stock, Plus) et un bouton
  d'action rapide « + » (nouveau devis, nouvelle facture, nouveau client, encaisser).

### 5.2 Intégration avec l'API
- API REST JSON fournie par le backend, documentée en OpenAPI (Swagger). Le contrat d'API est figé module par
  module avant le développement de l'écran correspondant.
- Authentification par jeton de session en cookie httpOnly sécurisé (pas de jeton dans localStorage).
  Déconnexion automatique après [30] minutes d'inactivité.
- Un client API unique centralise : URL de base (`VITE_API_BASE_URL`), gestion des erreurs, redirection vers la
  connexion en cas d'erreur 401, message clair en cas d'erreur 403, 404, 422 (erreurs de validation champ par
  champ) et 500.
- Les calculs de référence (totaux, TVA, encours, valeur du stock) sont faits par le backend. Le frontend calcule
  uniquement des aperçus pendant la saisie et affiche ensuite les valeurs renvoyées par l'API.
- Un environnement de maquette permet d'avancer sur un écran avant que l'API correspondante soit prête.

### 5.3 États obligatoires de chaque écran
- Chargement (squelettes de contenu, pas d'écran blanc).
- Vide (message et bouton d'action, exemple : « Aucun client. Créer votre premier client »).
- Erreur (message compréhensible et bouton « Réessayer »).
- Hors connexion (bandeau « Pas de connexion internet », actions d'écriture désactivées).

## 6. Spécifications fonctionnelles par écran

### 6.1 Authentification et compte
**Écrans**
- Connexion : e-mail ou téléphone, mot de passe, case « Rester connecté », lien « Mot de passe oublié ».
- Mot de passe oublié : saisie de l'e-mail, message de confirmation neutre (ne pas révéler si le compte existe).
- Réinitialisation et premier accès (lien d'invitation) : nouveau mot de passe (8 caractères minimum, indicateur
  de robustesse), confirmation.
- Profil : nom, e-mail, téléphone, changement de mot de passe.

**Règles**
- Après 5 tentatives échouées, afficher le message de blocage temporaire renvoyé par l'API.
- Après connexion, rediriger vers la page demandée initialement, sinon vers le Dashboard (ou vers Ventes pour un
  commercial, Stock pour un magasinier).

### 6.2 Paramètres (administrateur uniquement)

| Section | Contenu |
|---|---|
| Entreprise | Raison sociale, forme juridique, adresse, téléphone, e-mail, logo (PNG/JPG, 2 Mo max), NIF, STAT, RCS, régime fiscal, assujettissement à la TVA (oui / non) |
| Documents | Préfixes et numérotation (DEV-2026-0001, CMD-, BL-, FAC-, BC-), mentions de pied de facture, conditions générales, coordonnées bancaires et mobile money affichées sur les factures |
| Taxes | Taux de TVA (20 % par défaut), activation ou non selon l'assujettissement |
| Conditions de paiement | Liste modifiable : comptant, 15 jours, 30 jours, 45 jours, 60 jours, fin de mois |
| Utilisateurs | Liste, invitation par e-mail, choix du rôle, désactivation (pas de suppression) |
| Catégories | Catégories de produits, unités (pièce, kg, litre, carton…) |

### 6.3 Module Clients
**Liste des clients**
- Colonnes : nom ou raison sociale, téléphone, ville, commercial responsable, encours (montant dû), statut (actif / inactif).
- Recherche par nom, téléphone, NIF ; filtres : commercial, ville, avec encours, en retard de paiement.
- Tri sur chaque colonne, pagination, export CSV.
- Sur mobile : affichage en cartes (nom, téléphone cliquable, encours).

**Fiche client**
- En-tête : nom, type (entreprise / particulier), statut, encours total et montant en retard (mis en évidence),
  boutons « Nouveau devis », « Nouvelle facture », « Appeler », « WhatsApp » (lien wa.me).
- Onglet Informations : coordonnées, NIF, STAT, adresse, commercial responsable, conditions de paiement, plafond
  d'encours (alerte si dépassé), notes.
- Onglet Contacts : liste des interlocuteurs (nom, fonction, téléphone, e-mail), ajout et modification.
- Onglet Historique : chronologie des devis, commandes, livraisons, factures, paiements et relances, avec lien
  vers chaque document.

**Formulaire client**
- Champs obligatoires : nom, téléphone. Contrôles : format de téléphone, format d'e-mail, doublon de nom ou de
  téléphone (avertissement renvoyé par l'API, création possible après confirmation).

### 6.4 Module Ventes
Chaîne documentaire : **Devis → Commande → Bon de livraison → Facture → Paiement**. Chaque document peut être
créé à partir du précédent (reprise automatique des lignes) ou directement (exemple : facture directe pour une
vente au comptoir).

**Statuts**

| Document | Statuts possibles |
|---|---|
| Devis | Brouillon, Envoyé, Accepté, Refusé, Expiré, Transformé en commande |
| Commande | Confirmée, Partiellement livrée, Livrée, Annulée |
| Bon de livraison | Préparé, Livré |
| Facture | Brouillon, Émise, Partiellement payée, Payée, En retard, Annulée |

**Éditeur de document (devis, commande, facture)**
- En-tête : client (sélecteur avec recherche et création rapide), date, date de validité (devis) ou d'échéance
  (facture, calculée selon les conditions de paiement du client), commercial, référence client.
- Lignes : produit (recherche par nom ou référence) ou ligne libre, description, quantité, unité, prix unitaire,
  remise en % ou en montant, TVA (si assujetti), total de la ligne. Ajout, suppression, réordonnancement des lignes.
- Indication du stock disponible à côté de chaque produit, avec avertissement si la quantité dépasse le stock
  (sans blocage sur le devis).
- Pied : total hors taxe, remise globale, total TVA, total TTC, montant en lettres, notes et conditions.
- Actions : enregistrer en brouillon, valider, aperçu PDF, télécharger PDF, partager (e-mail ou lien WhatsApp vers
  le PDF), dupliquer, transformer en document suivant, annuler (avec motif).
- Une facture émise n'est plus modifiable : sa correction passe par une annulation (avec motif) puis une nouvelle facture.

**Bons de livraison**
- Création depuis une commande : choix des quantités livrées (livraison partielle possible). La validation du bon
  déclenche la sortie de stock côté backend.
- Impression du bon avec emplacement de signature du client.

**Paiements**
- Bouton « Enregistrer un paiement » sur la facture : date, montant (paiement partiel possible), mode (espèces,
  chèque, virement, MVola, Orange Money, Airtel Money, autre), référence de transaction, note.
- Le statut de la facture et l'encours du client se mettent à jour à partir de la réponse de l'API.

**Listes**
- Une liste par type de document avec filtres : statut, client, commercial, période ; totaux de la sélection
  affichés en bas de liste.

### 6.5 Module Stock
**Produits**
- Liste : référence, nom, catégorie, stock actuel, unité, prix de vente, prix d'achat (selon rôle), statut du stock
  (normal, sous le seuil, en rupture), avec libellé et couleur.
- Fiche produit : référence, code-barres (facultatif), nom, description, catégorie, unité, prix d'achat, prix de
  vente, TVA, seuil d'alerte, photo (facultative), actif / inactif ; onglet Mouvements (historique) ; onglet Prix
  d'achat (historique par fournisseur).

**Mouvements de stock**
- Liste chronologique : date, produit, type (entrée, sortie, ajustement, inventaire), quantité, motif, document lié, utilisateur.
- Saisie manuelle d'un mouvement : produit, type, quantité, motif obligatoire (casse, perte, don, correction…).

**Inventaire**
- Création d'un inventaire (tous les produits ou une catégorie), saisie des quantités comptées (adaptée au
  téléphone), affichage des écarts, validation par l'administrateur, qui génère les ajustements.

**Alertes**
- Liste des produits sous le seuil ou en rupture, accessible depuis le dashboard et la cloche de notifications,
  avec bouton « Créer une demande de prix ».
- Alerte pour les produits dormants, accessible depuis le dashboard et la cloche de notification, avec bouton
  « Préparez des promos pour cet article ».

### 6.6 Module Achats
**Fournisseurs**
- Liste et fiche fournisseur : raison sociale, contacts, téléphone, e-mail, NIF, STAT, adresse, conditions de
  paiement, produits fournis, notes ; onglet Historique (demandes de prix, commandes, réceptions).

**Demandes de prix**
- Création : produits et quantités, un ou plusieurs fournisseurs, date limite de réponse. Export PDF ou partage
  par e-mail / WhatsApp.
- Saisie des réponses reçues (prix, délai, conditions) pour chaque fournisseur.
- Tableau comparatif des réponses (prix unitaire, total, délai), avec mise en évidence de la meilleure offre
  (libellé « Meilleur prix »), et bouton « Commander chez ce fournisseur ».

**Bons de commande fournisseur**
- Statuts : Brouillon, Envoyé, Partiellement reçu, Reçu, Annulé. Mêmes principes d'édition que les documents de vente.

**Réceptions**
- Depuis un bon de commande : quantités reçues (réception partielle possible), écarts signalés. La validation
  déclenche une possibilité d'entrée en stock côté backend.

**Historique des prix**
- Par produit : évolution du prix d'achat par fournisseur (tableau et petit graphique), dernier prix et prix le plus bas.

### 6.7 Module Recouvrement
- Vue d'ensemble : total des créances, montant en retard, répartition par ancienneté (0–30, 31–60, 61–90, plus de 90 jours).
- Liste des factures impayées : client, numéro, date d'échéance, jours de retard, montant restant, dernière action,
  prochaine action prévue ; filtres par tranche de retard, client, commercial.
- Relance : génération d'un message de relance pré-rempli (modèles modifiables dans les paramètres), à copier ou à
  envoyer par e-mail ou par lien WhatsApp. La relance est enregistrée dans l'historique du client.
- Promesse de paiement : date promise, montant, commentaire. Les promesses dont la date est dépassée sans paiement
  apparaissent dans les alertes.
- Historique des actions de recouvrement par client (appel, relance, promesse, paiement).
- Les relances automatiques sont prévues en V2 ; en V1, toutes les relances sont déclenchées par l'utilisateur.

### 6.8 Dashboard
- Sélecteur de période : aujourd'hui, cette semaine, ce mois, mois précédent, cette année, période personnalisée.
- Indicateurs (cartes) : chiffre d'affaires, marge brute (administrateur uniquement), créances (dont en retard),
  valeur du stock, achats de la période, commandes en cours, alertes.
- Graphique du chiffre d'affaires mensuel sur 12 mois, comparé à l'année précédente si disponible.
- Top 5 clients et top 5 produits de la période.
- Bloc Alertes : factures en retard, produits sous le seuil, promesses dépassées, plafonds d'encours dépassés,
  chacune cliquable vers la liste concernée.
- Chaque indicateur est cliquable et mène à la liste détaillée correspondante.
- Le commercial voit uniquement ses propres chiffres ; le magasinier n'a pas accès au dashboard.

## 7. Composants transverses

| Composant | Exigences |
|---|---|
| Tableau de données | Tri, pagination serveur, recherche, filtres, sélection de colonnes, export CSV, affichage en cartes sur mobile |
| Champ montant | Saisie en Ariary avec séparateur de milliers automatique, pas de décimales, valeurs négatives interdites sauf indication |
| Sélecteur avec recherche | Client, produit, fournisseur : recherche à la frappe, création rapide sans quitter le formulaire |
| Badge de statut | Libellé + couleur, liste de statuts centralisée |
| Notifications | Messages courts de succès ou d'erreur (toasts), cloche des alertes dans la barre supérieure |
| Confirmation | Fenêtre de confirmation pour suppression, annulation, validation définitive ; motif obligatoire pour une annulation |
| Aperçu PDF | Affichage du PDF généré par le backend, téléchargement et partage |
| Recherche globale | Recherche dans clients, produits, fournisseurs et numéros de documents depuis la barre supérieure |
| Journal d'activité | Sur chaque document : création, modifications, changements de statut, auteur et date |

## 8. Sécurité côté frontend
- Jeton de session en cookie httpOnly ; aucune donnée sensible dans localStorage ou sessionStorage.
- Masquage des menus, colonnes et boutons selon le rôle (prix d'achat, marges, paramètres), sachant que le backend
  refuse de toute façon les accès non autorisés.
- Protection contre les doubles soumissions (bouton désactivé pendant l'envoi).
- Échappement systématique des contenus saisis par les utilisateurs (pas d'injection HTML).
- Déconnexion automatique après inactivité et déconnexion de toutes les sessions depuis le profil.

## 9. Qualité, tests et recette
- Tests unitaires sur les fonctions de formatage et de calcul d'aperçu (montants, TVA, remises, dates).
- Tests de bout en bout (Playwright) sur les parcours critiques : connexion ; création client → devis → commande →
  bon de livraison → facture → paiement ; réception d'achat → entrée en stock ; inventaire ; relance d'une facture en retard.

### 9.1 Définition de « terminé » pour un écran
- Conforme au présent cahier des charges et aux maquettes validées.
- Fonctionnel sur mobile et ordinateur, avec les états chargement, vide, erreur et hors connexion.
- Branché sur l'API réelle (et non plus sur les données de maquette).
- Code relu et fusionné, sans erreur de lint ni de typage, tests associés passants.

## 10. Livrables
- Code source complet sur le dépôt GitHub de la société, branche `main` à jour.
- Application déployée en recette et en production.
- README (installation, variables d'environnement, build, déploiement) et documentation des composants principaux.
- Rapport Lighthouse et rapport d'exécution des tests de bout en bout.
