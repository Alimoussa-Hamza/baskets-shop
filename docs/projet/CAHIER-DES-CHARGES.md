# Cahier des charges – SILAZ, services boutique avant lancement

Version 1.0 – 18/12/2026. Suivi d'avancement : [BACKLOG.md](BACKLOG.md). Tests : [../qa/CAHIER-DE-TESTS.md](../qa/CAHIER-DE-TESTS.md).

## 1. Contexte

SILAZ vend des cadeaux de naissance brodés au prénom, réalisés à la commande par un atelier partenaire (Duo Crèche & Bain 59,90 €, pochon 14,90 €, carte 3,90 €, lingettes 12,90 €). Le site (Next.js + Medusa 2) couvre déjà le parcours d'achat complet : catalogue, personnalisation avec aperçu, panier, codes promo, commande sans compte, paiement Stripe, e-mails de confirmation et d'expédition, rétractation en ligne, pages légales, bandeau cookies, administration et fiche atelier.

La recette du 18/12/2026 l'a confirmé : 29/29 tests unitaires, 36/36 cas du cahier de tests, 5/5 tests de paiement, et un parcours complet réussi sur iPhone 13, Pixel 7 et un écran de 360 px.

Ce document décrit les **services qu'un client attend d'une boutique en ligne** (référence : ce qu'offre Shopify de base) et qui manquent encore.

## 2. Objectifs

1. **Rassurer** : un cadeau brodé met plusieurs jours à arriver. Le client doit pouvoir suivre sa commande et joindre la boutique sans chercher.
2. **Respecter les obligations** : facture, prix de référence en cas de promotion, consentement avant toute mesure d'audience.
3. **Mesurer et convertir** : connaître la fréquentation, relancer un panier oublié, montrer les avis.
4. **Mettre en ligne** : domaine, hébergement, e-mails et paiement réels.

## 3. Principes communs (s'appliquent à chaque ticket)

| Thème | Exigence |
|---|---|
| Sans compte | Tout service client fonctionne avec **n° de commande + e-mail**, comme la rétractation. Réponse identique si la commande n'existe pas ou si l'e-mail ne correspond pas (pas de découverte de commandes). |
| Anti-abus | Formulaires publics limités à 10 envois par minute et par adresse IP. Les formulaires ouverts à tous ont un champ piège invisible pour les robots. |
| Mobile | Utilisable à 360 px, sans débordement horizontal ; cibles tactiles d'au moins 44 px. |
| Accessibilité | Champs étiquetés, erreurs annoncées (`role="alert"`), navigation au clavier. |
| Vie privée | Aucun traceur avant consentement ; aucun pixel dans les e-mails transactionnels ; données minimales. |
| Ton | Textes en français, vouvoiement, phrases courtes, à l'image du reste du site. |
| Qualité | Chaque ticket livre : code, tests automatisés (identifiants ajoutés au cahier de tests), mise à jour de la documentation, recette mobile + ordinateur. |
| Secrets | Aucune clé dans git ; nouvelles variables documentées dans `.env.example`. |

## 4. Exigences fonctionnelles

### EF-1 – Suivi de commande (ticket SLZ-1)

Le client ouvre « Suivre ma commande » (pied de page, page de confirmation, e-mails), saisit son n° de commande et son e-mail.

**Il voit :**
- la date de commande ;
- les articles, avec la personnalisation (prénom, motif, écriture) ;
- une frise d'étapes :
  1. **Commande reçue** (paiement validé) ;
  2. **En broderie** (commande transmise à l'atelier) ;
  3. **Expédiée** (transporteur et n° de suivi, lien vers le site du transporteur quand il est connu) ;
  4. **Livrée**.
- Une commande annulée l'indique clairement.
- La date estimée d'arrivée : date de commande + délai annoncé (4 à 6 jours ouvrés), tant que le colis n'est pas expédié.

L'adresse de livraison n'est **pas** affichée (le n° de commande et l'e-mail peuvent circuler, l'adresse reste privée).

Les e-mails de confirmation et d'expédition contiennent un lien direct vers ce suivi, avec le n° de commande prérempli.

### EF-2 – Page Contact (SLZ-2)

- Page `/contact` : e-mail de la boutique, délai de réponse annoncé, réponses rapides (délai, prénom, rétractation) qui renvoient vers la FAQ.
- Formulaire : nom, e-mail, n° de commande (facultatif), sujet (question avant achat, ma commande, un souci avec un article, autre), message de 10 à 2 000 caractères.
- À l'envoi : e-mail à la boutique (`CONTACT_INBOX`), avec réponse directe possible au client. Le client reçoit un accusé de réception. La page affiche une confirmation.
- La boutique est joignable en un clic depuis le pied de page, le menu mobile, la fiche produit et la page de suivi.

### EF-3 – Prix barré sur la fiche produit (SLZ-3)

- Quand une variante a un prix de référence (liste de prix promotionnelle), la fiche affiche le prix barré, le nouveau prix et le pourcentage, comme les cartes produit.
- Le prix de référence est le **prix le plus bas pratiqué dans les 30 jours** avant la réduction (article L112-1-1 du Code de la consommation), déjà calculé par le backend (`price-reference`).
- Mention sous le prix : « Prix de référence : prix le plus bas des 30 derniers jours ».

### EF-4 – Mesure d'audience avec consentement (SLZ-4)

- Matomo, chargé **uniquement** si le visiteur a accepté « Mesure d'audience » dans le bandeau cookies, et retiré immédiatement s'il retire son accord.
- Pages vues, plus 4 étapes de conversion : ajout au panier, début de commande, paiement, commande confirmée (montant, sans donnée personnelle).
- Activé par configuration (`NEXT_PUBLIC_MATOMO_URL`, `NEXT_PUBLIC_MATOMO_SITE_ID`) ; sans configuration, rien n'est chargé.
- Page Cookies mise à jour (nom des cookies, durée, finalité).

### EF-5 – Facture PDF (SLZ-5)

- Facture générée pour chaque commande payée, téléchargeable depuis la page de suivi et jointe ou liée dans l'e-mail de confirmation.
- Mentions obligatoires : identité du vendeur (raison sociale, SIRET, adresse, n° TVA ou mention « TVA non applicable, art. 293 B du CGI »), n° de facture **unique et chronologique**, date, client, désignation et personnalisation, quantités, prix unitaires, remises, frais de port, total.
- Les informations du vendeur viennent de la configuration : tant qu'elles manquent, la facture affiche « à compléter » et le ticket SLZ-13 reste bloquant pour le lancement.

### EF-6 – Avis clients (SLZ-6)

- E-mail d'invitation 10 jours après l'expédition, avec un lien personnel pour laisser une note (1 à 5) et un texte.
- Seuls les acheteurs peuvent noter (« Achat vérifié »). Chaque avis est **modéré dans l'admin** avant publication.
- Fiche produit : note moyenne, nombre d'avis, liste des avis publiés ; données structurées pour Google.
- Règles DGCCRF : afficher la date de chaque avis, indiquer que les avis sont contrôlés et comment, ne jamais supprimer un avis négatif au seul motif de sa note.

### EF-7 – Relance du panier abandonné (SLZ-7)

- Si un client a saisi son e-mail à l'étape 1 de la commande puis n'a pas payé : un seul e-mail de rappel 3 heures plus tard, avec un lien qui recharge son panier et la personnalisation saisie.
- Information à la saisie de l'e-mail (« nous pourrons vous envoyer un rappel si vous ne terminez pas votre commande ») et lien de désinscription dans le rappel.
- Aucune relance si la commande a été passée entre-temps.

### EF-8 – Apple Pay et Google Pay (SLZ-8)

- Proposés dans le bloc de paiement Stripe dès que le domaine du site est validé chez Stripe. Aucune modification du parcours.
- Dépend de la mise en ligne (domaine en https).

### EF-9 – Mise en ligne (SLZ-9 à SLZ-13)

- **SLZ-9 Hébergement et domaine** : hébergement de la boutique et du backend, domaine, https, sauvegardes de la base.
- **SLZ-10 E-mails** : prestataire d'envoi (SPF, DKIM, DMARC), logo des e-mails hébergé.
- **SLZ-11 Stripe** : compte dédié à SILAZ, en mode réel, webhook de production.
- **SLZ-12 Photos réelles** : à partir des échantillons de l'atelier.
- **SLZ-13 Informations légales** : SIRET, adresse, responsable de la sécurité des produits (GPSR), identifiants REP, médiateur, finalisation des CGV et mentions légales.

## 5. Hors périmètre pour cette version

- Comptes clients avec mot de passe (le suivi sans compte couvre le besoin).
- Recherche (4 produits).
- Newsletter, cartes cadeaux, liste d'envies, programme de fidélité.
- Pixels publicitaires Meta et TikTok : à ajouter quand une campagne est décidée, derrière le consentement « Publicité » déjà présent dans le bandeau.

## 6. Ordre de réalisation

| Ordre | Ticket | Pourquoi maintenant |
|---|---|---|
| 1 | SLZ-1 Suivi de commande | Première question d'un client qui attend une broderie |
| 2 | SLZ-2 Contact | Sans contact visible, la boutique ne paraît pas fiable |
| 3 | SLZ-3 Prix barré | Obligation dès la première promotion (NOEL10, soldes) |
| 4 | SLZ-4 Mesure d'audience | Indispensable avant toute dépense publicitaire |
| 5 | SLZ-5 Facture | Obligation à la vente ; dépend en partie de SLZ-13 |
| 6 | SLZ-6 Avis | Preuve sociale, utile dès les premières commandes |
| 7 | SLZ-7 Panier abandonné | Gain de conversion une fois du trafic présent |
| 8 | SLZ-8 à SLZ-13 | Mise en ligne, en partie de ton côté (comptes, documents, photos) |

## 7. Définition de « terminé »

Un ticket est terminé quand :
1. tous les critères d'acceptation du backlog sont vérifiés ;
2. ses tests automatisés passent, ainsi que toute la suite existante (`npm run qa`, `npm run e2e`, tests unitaires) ;
3. il fonctionne sur ordinateur et sur téléphone (iPhone, Android, 360 px), sans erreur JavaScript ;
4. la documentation est à jour (cahier de tests, architecture, `.env.example`) ;
5. il est committé sur sa branche, avec un message clair.
