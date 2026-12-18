# Backlog – SILAZ

Mis à jour le 18/12/2026. Exigences détaillées : [CAHIER-DES-CHARGES.md](CAHIER-DES-CHARGES.md). Import Jira : [backlog-jira.csv](backlog-jira.csv).

**Statuts :** À faire · En cours · Terminé · Bloqué (avec la raison).
**Estimation :** en points (1 = une petite demi-journée).
**Qui :** Dev (réalisé dans le code), Toi (démarche, compte ou document de ton côté).

## Vue d'ensemble

| ID | Titre | Épopée | Prio | Points | Qui | Statut |
|---|---|---|---|---|---|---|
| SLZ-1 | Suivi de commande sans compte | Après-vente | P1 | 5 | Dev | Terminé |
| SLZ-2 | Page et formulaire Contact | Après-vente | P1 | 3 | Dev | Terminé |
| SLZ-3 | Prix barré sur la fiche produit | Conversion | P1 | 2 | Dev | Terminé |
| SLZ-4 | Mesure d'audience Matomo avec consentement | Mesure | P1 | 3 | Dev | Terminé |
| SLZ-5 | Facture PDF | Après-vente | P1 | 5 | Dev | Terminé (mentions vendeur : SLZ-13) |
| SLZ-6 | Avis clients vérifiés | Conversion | P2 | 8 | Dev | Terminé |
| SLZ-7 | Relance du panier abandonné | Conversion | P2 | 5 | Dev | Terminé |
| SLZ-8 | Apple Pay et Google Pay | Paiement | P2 | 1 | Dev + Toi | Bloqué (domaine) |
| SLZ-9 | Hébergement, domaine, https | Mise en ligne | P1 | 5 | Dev + Toi | Bloqué (choix hébergeur, achat domaine) |
| SLZ-10 | Prestataire d'envoi d'e-mails | Mise en ligne | P1 | 2 | Dev + Toi | Bloqué (domaine) |
| SLZ-11 | Compte Stripe SILAZ en mode réel | Mise en ligne | P1 | 1 | Toi | Bloqué (statut juridique) |
| SLZ-12 | Photos réelles des produits | Mise en ligne | P1 | 2 | Toi + Dev | Bloqué (échantillons) |
| SLZ-13 | Informations légales définitives | Mise en ligne | P1 | 1 | Toi + Dev | Bloqué (SIRET, GPSR, REP, médiateur) |
| SLZ-14 | Retirer l'ancien connecteur CJ (synchro de stock en boucle) | Technique | P2 | 2 | Dev | Terminé |
| SLZ-15 | Mettre Medusa à jour (2.22.1 → 2.24.x) : 21 vulnérabilités « hautes » des dépendances | Technique | P1 | 3 | Dev | À valider |

---

## Épopée Après-vente

### SLZ-1 – Suivi de commande sans compte

**Récit :** en tant que client qui attend un cadeau brodé, je veux voir où en est ma commande, pour savoir quand elle arrivera sans avoir à écrire à la boutique.

**Tâches :**
- [x] SLZ-1.1 Backend : calcul du statut client à partir de la commande et des commandes atelier (`lib/order-tracking.ts`) + tests unitaires.
- [x] SLZ-1.2 Backend : route `POST /store/order-status` (n° + e-mail, réponse 404 identique, limite de 10 par minute).
- [x] SLZ-1.3 Boutique : page `/suivi` (formulaire, frise d'étapes, articles et personnalisation, n° de suivi), préremplie par `?commande=`.
- [x] SLZ-1.4 Liens « Suivre ma commande » : pied de page, menu mobile, page de confirmation, e-mails de confirmation et d'expédition.
- [x] SLZ-1.5 Tests e2e SUIVI-01 à SUIVI-04 ; cahier de tests, architecture et `.env.example` mis à jour.
- [x] SLZ-1.6 Recette ordinateur et téléphones.

**Critères d'acceptation :**
1. Avec un n° et un e-mail corrects (majuscules ignorées), la page affiche la date, les articles avec leur personnalisation et l'étape en cours.
2. Avec un n° ou un e-mail faux, le message est le même dans les deux cas : « Aucune commande ne correspond… ».
3. Commande transmise à l'atelier → « En broderie ». Expédiée → transporteur et n° de suivi affichés. Annulée → « Commande annulée ».
4. L'adresse de livraison n'apparaît jamais.
5. Au-delà de 10 essais par minute depuis la même adresse IP → message « Trop de tentatives » (limiteur couvert par ses tests unitaires).
6. Les e-mails de confirmation et d'expédition contiennent un lien vers `/suivi?commande=<n°>`.
7. Fonctionne à 360 px sans débordement.

### SLZ-2 – Page et formulaire Contact

**Récit :** en tant que visiteur, je veux poser une question à la boutique facilement, pour être rassuré avant ou après mon achat.

**Tâches :**
- [x] SLZ-2.1 Backend : route `POST /store/contact` (validation, champ piège, limite de 5 par minute), e-mail à `CONTACT_INBOX` avec réponse au client, accusé au client.
- [x] SLZ-2.2 Boutique : page `/contact` (coordonnées, délai, réponses rapides, formulaire).
- [x] SLZ-2.3 Liens : pied de page, menu mobile, fiche produit, page de suivi.
- [x] SLZ-2.4 Tests CONT-01 à CONT-03, documentation.

**Critères d'acceptation :**
1. Un message valide arrive dans la boîte de la boutique (Mailpit en local), répondre au mail répond au client.
2. Le client reçoit un accusé de réception et la page confirme l'envoi.
3. Champs manquants ou message trop court → erreur sous le champ concerné.
4. Un robot qui remplit le champ piège reçoit une réponse « envoyé » mais rien n'est transmis.

### SLZ-5 – Facture PDF

**Récit :** en tant que client, je veux télécharger ma facture, pour mes comptes ou un échange.

**Tâches :**
- [x] SLZ-5.1 Module de numérotation chronologique sans trou (séquence en base, n° attribué au paiement).
- [x] SLZ-5.2 Génération PDF (mentions obligatoires, personnalisation, remises, port).
- [x] SLZ-5.3 Facture jointe à l'e-mail de confirmation ; depuis `/suivi`, renvoi à l'e-mail de la commande (pas de téléchargement direct : la facture contient nom et adresse) ; téléchargement depuis l'admin.
- [x] SLZ-5.4 Tests unitaires (numérotation, totaux) et e2e FACT-01, FACT-02.

**Critères d'acceptation :**
1. Deux commandes successives ont des n° de facture qui se suivent, au format `SZ-2026-000001`.
2. Le total de la facture est égal au total payé, remise et port compris.
3. Les mentions vendeur manquantes s'affichent « à compléter » (SLZ-13).

## Épopée Conversion

### SLZ-3 – Prix barré sur la fiche produit

**Tâches :**
- [x] SLZ-3.1 Fiche produit : prix de référence barré, prix réduit, pourcentage, mention « prix le plus bas des 30 derniers jours ».
- [x] SLZ-3.2 Test PRIX-01 avec une liste de prix promotionnelle créée par le test.
- [x] SLZ-3.3 Cache de la boutique vidé sur les événements de listes de prix (promotion visible en moins d'une seconde).

**Critères d'acceptation :**
1. Sans promotion, la fiche est inchangée.
2. Avec promotion, la fiche et la carte produit affichent le même prix de référence et le même pourcentage.

### SLZ-6 – Avis clients vérifiés

**Tâches :**
- [x] SLZ-6.1 Backend : invitation à noter 10 jours après l'expédition (lien signé, à usage unique par article).
- [x] SLZ-6.2 Boutique : page de dépôt d'avis ; affichage sur la fiche (moyenne, nombre, liste, date) ; données structurées.
- [x] SLZ-6.3 Admin : file de modération (publier, refuser avec motif).
- [x] SLZ-6.4 Page « Comment nous contrôlons les avis » ; tests AVIS-01 à AVIS-04.

### SLZ-7 – Relance du panier abandonné

**Tâches :**
- [x] SLZ-7.1 Tâche planifiée : paniers avec e-mail, non payés, inactifs depuis 3 h, jamais relancés.
- [x] SLZ-7.2 E-mail de rappel avec lien de reprise du panier et lien de désinscription.
- [x] SLZ-7.3 Mention d'information sous le champ e-mail du formulaire de commande.
- [x] SLZ-7.4 Tests RELANCE-01 à RELANCE-05.

## Épopée Mesure

### SLZ-4 – Mesure d'audience Matomo avec consentement

**Tâches :**
- [x] SLZ-4.1 Chargement de Matomo conditionné au consentement « Mesure d'audience », retrait à la révocation.
- [x] SLZ-4.2 Événements : ajout au panier, début de commande, paiement, commande confirmée.
- [x] SLZ-4.3 Page Cookies mise à jour ; variables dans `.env.example`.
- [x] SLZ-4.4 Tests MES-01 (refus : aucune requête Matomo), MES-02 (accord : pages vues et événements envoyés), MES-03 (retrait de l'accord).
- [x] SLZ-4.5 Matomo local dans Docker (profil `matomo`) pour la recette.

## Épopée Paiement et mise en ligne

| ID | Ce qu'il faut | De ton côté | Du côté code |
|---|---|---|---|
| SLZ-8 | Apple Pay, Google Pay | Rien de plus que SLZ-9 et SLZ-11 | Enregistrer le domaine chez Stripe, vérifier sur un vrai iPhone et un vrai Android |
| SLZ-9 | Hébergement, domaine | Choisir et payer l'hébergeur et le domaine | Déploiement, variables, sauvegardes, `docs/DEPLOIEMENT.md` |
| SLZ-10 | E-mails réels | Créer le compte chez le prestataire | Branchement SMTP, SPF/DKIM/DMARC, logo des e-mails |
| SLZ-11 | Stripe réel | Ouvrir un compte Stripe au nom de SILAZ | Clés et webhook de production |
| SLZ-12 | Photos | Échantillons de l'atelier, séance photo | Intégration, formats, textes alternatifs |
| SLZ-13 | Légal | SIRET, adresse, GPSR, REP, médiateur | Remplissage des pages, des e-mails et des factures ; politique de confidentialité (vide aujourd'hui) listant commande, suivi, contact, rétractation, mesure d'audience, avis, rappel de panier, avec durées de conservation |
| SLZ-14 | Nettoyage technique | Valider le retrait | Retirer la tâche de stock CJ (appels refusés en boucle, « Too Many Requests »), l'import CJ, le module `size-guide` et `seed-demo` de l'ancienne boutique |

## Journal

| Date | Ticket | Événement |
|---|---|---|
| 18/12/2026 | — | Backlog créé après la recette complète (29/29, 36/36, 5/5, mobile 22/22 × 3) |
| 18/12/2026 | SLZ-1 | Démarré |
| 18/12/2026 | — | Vulnérabilités : 2 critiques corrigées (vite 7.3.8, cross-spawn 7.1.2, mises à jour ciblées), boutique à 0 ; restent 21 hautes et 64 modérées, toutes liées à Medusa 2.22.1 → SLZ-15 |
| 18/12/2026 | SLZ-14 | Terminé : connecteur CJ, import, synchro de stock, module guide des tailles et scripts de démo retirés ; fournisseurs CJ désactivés par migration ; seed-silaz autonome sur base neuve (vérifié sur une base vierge) ; recette 59/59 |
| 18/12/2026 | SLZ-7 | Terminé : RELANCE-01 à 05, unitaires 58/58 ; tâche planifiée vérifiée (4 h relancé, 1 h et 50 h non, pas de doublon, adresse désinscrite respectée) ; e-mail prérempli au retour sur la commande (défaut corrigé) |
| 18/12/2026 | SLZ-6 | Terminé : recette 41/41 dans le cahier (AVIS-01 à 04 par l'écran admin), unitaires 52/52 ; tâche quotidienne vérifiée (11 j invité, 5 j non, pas de relance) |
| 18/12/2026 | SLZ-5 | Terminé : recette 50/50 (FACT-01 à 03), unitaires 49/49, émissions simultanées sans trou ni doublon ; secret de webhook Stripe local resynchronisé avec le relais |
| 18/12/2026 | SLZ-4 | Terminé : MES-01 à 03 + vérification dans Matomo ; page Cookies avec inventaire réel |
| 18/12/2026 | SLZ-3 | Terminé : recette 44/44 (PRIX-01), e2e 5/5 ; port 8001 (ancienne boutique NELOMA) retiré de la configuration |
| 18/12/2026 | SLZ-2 | Terminé : unitaires 42/42, recette 43/43 (CONT-01 à 03) ; ordinateur et 360 px sans débordement |
| 18/12/2026 | SLZ-1 | Terminé : tests unitaires 40/40, cahier 30/30 (SUIVI-01 à 04), personnalisation 10/10, paiement 5/5 ; ordinateur, iPhone 13 et 360 px sans débordement |
