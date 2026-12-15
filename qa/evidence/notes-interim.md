# Notes de recette (au fil de l'eau, 29/10/2026)

## Phase 2 (commandes) — qa/evidence/phase2/*.log

- typecheck OK (35 s) · lint OK · `format:check` KO : 4 fichiers (scripts/api-types.mjs, tests/e2e/accessibilite.spec.ts,
  tests/e2e/relance.spec.ts, tsconfig.e2e.json) · Vitest 94 fichiers / 586 tests OK (181 s) · build OK, 0 source map,
  précache PWA 249 entrées · size-limit 207,64 Ko gzip / 300.
- Revue statique : qa/evidence/phase2/static-review.md (mot de passe admin en clair ProfilePage.test.tsx:129 revérifié ;
  inactivité non synchronisée entre onglets revérifiée).

## Phase 3

- Invitation par l'UI (QA-Commercial A) : lien, mot de passe < 8 refusé, robustesse (trop court / faible / bon /
  excellent), confirmation différente refusée, 204 puis /connexion?motif=compte-active ; lien réutilisé ou faux →
  « Lien expiré ou déjà utilisé ». Captures phase3/.
- Connexion des 5 comptes QA par l'UI avec écran OTP (canal e-mail, destination masquée « q•••@example.com »),
  identifiant « ␣␣QA-Sales-B@Example.com␣ » accepté. Arrivée : SALES → /ventes/devis, WAREHOUSE → /stock, MANAGER → /.
- Cookies : carais_sid + carais_device, HttpOnly, Secure, SameSite=None, 30 jours avec « Rester connecté ».
  localStorage / sessionStorage vides après connexion (5 comptes).

## Phase 4

- crawl.spec (48 écrans × admin 1440/768/360, commercial 1440/390, magasinier 1440/390, gestionnaire 1440) :
  0 écart d'accès par URL directe ; écran « Accès réservé » propre ; 404 « introuvable ».
  Débordement : /ventes/commandes/:id à 768 px (+140 px, totaux hors écran). Console : clé React en double
  (agenda PROMISE_BROKEN) sur / et /a-encaisser. axe : scrollable-region-focusable (serious) sur fiche commande et fiche BC.
  Commercial : devis/commande d'un autre commercial → « introuvable » (404 API).
- nav + roles-data : 18/18 OK (menus, barre basse 5 entrées, « + » selon rôle ; commercial sans prix d'achat écran/DOM/
  API/CSV, sans marge ; magasinier sans prix de vente écran/DOM/API/CSV, sans dashboard, commandes et BL sans montant ;
  gestionnaire sans marge, clients en lecture ; cloisonnement A/B par recherche et URL ; 403 API sur écritures interdites).
- sales-chain : D-0023 → C-0014 → BL partiel → F-0026 (aperçu 47 300 / 44 935 Ar exact, montant en lettres, 1 seul POST
  au double clic, totaux = API, réordonnancement, stock QA-P04 −1, « Partiellement livrée », facture validée sans
  « Modifier », URL /modifier sans formulaire, paiement : montant > reste refusé « Le montant dépasse le reste à payer »,
  référence MVola exigée, « -50abc » → « 50 », double clic → 1 POST, PARTIALLY_PAID 10 000/44 935, encours client 79 870).
  Chaînes de test laissées : D-0021/C-0012/BL-0028, D-0022/C-0013/F-0025, D-0023/C-0014/F-0026 (voir data-log).
- Dashboard admin : 8 indicateurs avec lien (factures du mois, stock à commander, BC de la période, commandes
  confirmées, devis…), alertes (14 factures en retard, 13 sous le seuil, 4 promesses non tenues, 2 plafonds).
- À encaisser : tranches 1–30 / 31–60 / 61–90 / +90 + « pas encore dû », promesses non tenues listées.

## Phase 5

- states.spec : 18 écrans × 2 largeurs : squelette 36/36, jamais blanc, erreur 500 → « Réessayer » qui recharge 36/36,
  pas de JSON brut, hors connexion bandeau 36/36, 0 écriture active. Vide sans bouton d'action : livraisons, paiements,
  réceptions, mouvements, À encaisser. /clients/pas-un-uuid → « Identifiant invalide » + « Réessayer » (pas « introuvable »).

## Phase 7

- XSS : nom `<img src=x onerror=alert(1)>`, notes `<script>`, adresse `"><img…>` affichés littéralement (fiche, liste,
  recherche globale), 0 dialogue, 0 img injectée. CSV : BOM, « ; », ville `=1+1` exportée `'=1+1`.
- Hôtes contactés : localhost:5173 et carais-api.onrender.com uniquement.
- Recherche 300 ms : 12 caractères tapés → 1 requête (3 vitesses, CPU ×6). Une fois sous forte charge machine :
  saisie tronquée « QA » (non reproduit ensuite).
- Pagination serveur : `page=2&pageSize=20`, URL `?page=2`, 23 résultats → 3 lignes en page 2.

## Phase 6

- Lighthouse 1er passage (machine chargée, non retenu) : connexion 78, accueil 44, clients 50, facture 48 ; a11y 100 ;
  `label-content-name-mismatch` sur les pages connectées.
