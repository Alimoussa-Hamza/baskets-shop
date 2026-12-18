# Cahier de tests – SILAZ, maison de naissance

Version 2.7 – 18/12/2026. Périmètre : boutique SILAZ `http://localhost:8000` (Next.js, `npm run dev` dans `apps/storefront`) et backend Medusa `http://localhost:9000`.

Chaque cas porte un identifiant. Le même identifiant est le nom du test automatisé : `e2e/qa/cahier.spec.ts` (sections 1 à 7) et `e2e/qa/personnalisation.spec.ts` (section 8). Les tests s'exécutent dans un navigateur visible : le curseur se déplace, clique et tape comme un client.

## Comment lancer

| Commande (dossier `e2e/`) | Effet |
|---|---|
| `npm run qa` | Tout le cahier (sections 1 à 8), navigateur visible, curseur ralenti, vidéo de chaque test |
| `npm run qa -- -g "PERS-04"` | Un seul cas |
| `npm run qa:report` | Rapport HTML : statut, captures et vidéo par cas |
| `npm run e2e` | Paiement Stripe en mode test (carte acceptée, refusée, 3D Secure, panier modifié pendant le paiement) et code promo |
| Extension VS Code « Playwright Test » | Bouton ▶ à côté de chaque cas, case « Show browser » |

Prérequis :
- **Stack lancée** : base de données (docker compose), backend et boutique.
- **Paiement de test** : `NEXT_PUBLIC_TEST_PAYMENT=1` côté boutique ; pour `npm run e2e`, relais `stripe listen` ouvert.
- **E-mails** : Mailpit (`http://localhost:8025`).
- **Cas marqués « admin »** : variables `ADMIN_EMAIL` et `ADMIN_PASSWORD` (comptes locaux uniquement).
- **Limites anti-abus** du backend (10 rétractations, 10 suivis de commande, 5 messages de contact, 5 renvois de facture, 10 actions sur les avis, 30 ajouts personnalisés par minute et par adresse IP) : attendre une minute entre deux suites lancées coup sur coup.

Les tests créent de vraies commandes dans la base **locale**. Ne jamais les pointer vers la production.

## Priorités

- **P1** : bloquant pour la vente (catalogue, panier, commande, obligations légales).
- **P2** : dégrade l'expérience.
- **P3** : confort.

## 1. Navigation

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| NAV-01 | Accueil | Ouvrir `/` | Titre « Le premier cadeau qui porte son prénom », prix « 59,90 €, la cape et son pochon brodés », section des occasions, 4 articles | P1 |
| NAV-02 | Bandeau cookies | Accueil neuf, cliquer « Tout refuser », recharger | Le bandeau disparaît et ne revient pas après rechargement | P1 (CNIL) |
| NAV-03 | Menu ordinateur | Cliquer Tout voir, Coffrets, Accessoires | Chaque page s'ouvre avec le bon titre | P1 |
| NAV-05 | Page inexistante | Ouvrir `/n-existe-pas` | Code 404 et page d'erreur lisible | P2 |
| NAV-06 | Questions | Cliquer « Combien de temps pour le recevoir ? » | La réponse (4 à 6 jours ouvrés) se déplie | P3 |

## 2. Catalogue

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| CAT-01 | Rayon | Ouvrir `/cadeaux-naissance` | Titre, texte d'introduction, puces Coffrets / Accessoires, 4 articles | P1 |
| CAT-02 | Filtre couleur | Cliquer Vert Sauge, puis retirer le filtre | 2 articles (coffret et pochon), puis de nouveau 4 | P2 |
| CAT-03 | Tri | Choisir « Prix croissant » | Prix affichés dans l'ordre croissant | P2 |
| CAT-04 | Catégorie | Cliquer la puce « Accessoires » | 3 articles, titre « Accessoires » | P2 |

## 3. Fiche d'un article standard

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| PDP-01 | Lingettes | Ouvrir la fiche, cliquer « Ajouter au panier » | Prix 12,90 €, « Livré chez vous en 4 à 6 jours ouvrés », aucune case L221-28 ; arrivée sur `/panier`, compteur à 1 | P1 |

La fiche personnalisable (coffret) est couverte par la section 8.

## 4. Panier

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| CART-01 | Quantité | Cliquer +, puis − | Le total change puis revient ; le compteur de l'en-tête suit (2, puis 1) | P1 |
| CART-02 | Code invalide | Saisir « FAUX123 », Appliquer | « Ce code n'est pas valide. » | P2 |
| CART-03 | Code valide | Saisir « NOEL10 », Appliquer | Ligne « Réduction » = 10 % du sous-total, total cohérent | P2 |
| CART-04 | Suppression | Cliquer « Supprimer » | « Votre panier est vide » et lien « Voir les articles » | P1 |
| CART-05 | Article retiré de la vente (admin) | Lingettes au panier, puis passées en brouillon dans l'admin, recharger `/panier` | Article retiré automatiquement, message « n'est plus en vente » ; lingettes republiées ensuite | P1 |

## 5. Commande

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| CHK-01 | Formulaire vide | Cliquer « Continuer vers la livraison » sans rien saisir | Message d'erreur, on reste à l'étape 1 | P1 |
| CHK-02 | Téléphone invalide | Remplir tout, téléphone « abc » | « Renseignez un numéro de téléphone valide » | P1 |
| CHK-03 | Livraison | Coordonnées valides, continuer | Mode de livraison affiché, délai « 4 à 6 jours ouvrés » | P1 (L221-5) |
| CHK-04 | CGV obligatoires | Cliquer « Commander avec obligation de paiement » sans cocher | Message sur les conditions générales de vente | P1 |
| CHK-05 | Commande | Cocher les CGV, payer (paiement de test) | Page de confirmation avec n° de commande et délai, panier vidé | P1 |
| CHK-06 | E-mail de confirmation | Ouvrir Mailpit | E-mail « Confirmation de votre commande » avec le bon n° | P1 |

## 5 bis. Suivi de commande (SLZ-1)

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| SUIVI-01 | Suivi depuis la confirmation | Bouton « Suivre ma commande », saisir l'e-mail en majuscules | N° prérempli ; étape « Commande reçue » ou « En broderie », frise de 4 étapes, articles, arrivée estimée ; l'adresse n'apparaît pas | P1 |
| SUIVI-02 | Mauvaises informations | Bon n° + autre e-mail, puis n° inconnu + bon e-mail | Le même message « Aucune commande ne correspond… » dans les deux cas | P1 (sécurité) |
| FACT-01 | Facture à la commande (SLZ-5) | Ouvrir l'e-mail de confirmation dans Mailpit | PDF « Facture-SZ-AAAA-NNNNNN.pdf » joint, numéro cité dans le texte | P1 |
| FACT-02 | Renvoi de la facture | Suivi de la commande, « Recevoir ma facture par e-mail » | « Facture envoyée… » ; e-mail « Votre facture SZ-… (commande n° …) » à l'adresse de la commande, même numéro | P1 |
| FACT-03 | Facture dans l'admin (admin) | Fiche commande, encart Facture | PDF téléchargé, même numéro | P2 |
| SUIVI-03 | Expédition (admin) | Saisir un n° Colissimo sur la commande atelier, rouvrir le suivi | « Expédiée », « Colissimo : n° », lien vers laposte.fr ; e-mail « est en route » avec le lien `/suivi?commande=` | P1 |
| AVIS-01 | Invitation et dépôt (admin, SLZ-6) | Fiche commande : « Envoyer l'invitation maintenant » ; ouvrir le lien de l'e-mail ; publier sans note, puis 4 étoiles et un texte | Lien reçu, nom proposé « Camille R. » ; note exigée ; « Merci ! Votre avis est bien reçu » ; rien sur la fiche avant relecture | P1 |
| AVIS-02 | Refus motivé (admin) | Admin « Avis clients » : refuser sans motif, puis avec « Sans rapport… » | Bouton Refuser inactif sans motif ; avis dans « Refusés » avec le motif ; absent de la fiche | P1 (DGCCRF) |
| AVIS-03 | Publication (admin) | « Publier » depuis Refusés | Sur la fiche : avis daté, « Achat vérifié », note en étoiles, note moyenne sous le titre (lien #avis), AggregateRating dans les données structurées | P1 |
| AVIS-04 | Lien réutilisé ou falsifié, charte | Rouvrir le lien ; lien modifié ; lien « Comment nous contrôlons les avis » | « Avis bien reçu » (pas de second avis) ; « Ce lien n'est plus valable » ; charte affichée | P2 |
| SUIVI-04 | Petit écran | Suivi à 360 px de large | Lisible, frise verticale, aucun débordement horizontal | P1 |

## 5 ter. Contact (SLZ-2)

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| CONT-01 | Message | Pied de page « Nous écrire » ; envoyer vide ; choisir « Ma commande » sans n° ; compléter et envoyer | Erreurs sous chaque champ, curseur sur le 1er ; n° exigé pour « Ma commande » ; « Message envoyé » ; la boîte de la boutique reçoit « [Contact] Ma commande – commande n° … » avec réponse au client ; le client reçoit « Nous avons bien reçu votre message » | P1 |
| CONT-02 | Robot | Remplir le champ piège invisible | « Message envoyé » affiché, aucun e-mail transmis | P2 |
| CONT-03 | Accès et mobile | Lien « Écrivez-nous » de la fiche produit, puis de la page de suivi ; page à 360 px | Sujet présélectionné (avant achat, ou « Ma commande » avec le n°) ; aucun débordement | P2 |

## 6. Après-vente et pages légales

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| POST-01 | Rétractation (article standard) | Formulaire `/retractation` : n° et e-mail, Continuer, Confirmer | « Rétractation enregistrée », accusé par e-mail | P1 (L221-21) |
| LEG-01 | Pied de page | Ouvrir chaque lien du pied de page | Toutes les pages répondent sans erreur | P1 |

## 7. Mobile, données, robustesse

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| MOB-01 | Parcours iPhone | iPhone 13 : menu ☰, Coffrets, fiche, prénom « Inès », Vieux Rose, case, ajout au panier | « Prénom : Inès » au panier ; rien ne déborde horizontalement | P1 |
| ADM-01 | Modification dans l'admin (admin) | Changer le sous-titre des lingettes dans l'admin | Visible sur la fiche en moins de 10 s, puis remis à l'identique | P2 |
| PRIX-01 | Prix barré (admin, SLZ-3) | Créer une liste de prix « Sale » : lingettes à 9,90 €, puis la supprimer | Fiche : 9,90 €, 12,90 € barré, « −23 % », mention des 30 jours ; carte du rayon identique ; après suppression, plus de prix barré | P1 (L112-1-1) |
| ERR-01 | Erreurs JavaScript | Pendant tous les cas | Aucune erreur JavaScript dans la page | P1 |

## 8. Personnalisation

Suite : `e2e/qa/personnalisation.spec.ts`.

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| PERS-01 | Prénom depuis l'accueil | Écrire « Éléa » dans « Écrivez son prénom », cliquer « Créer son coffret » | Aperçu brodé « Éléa » ; la fiche s'ouvre avec le prénom rempli et la case de vérification décochée | P2 |
| PERS-02 | Règles du prénom | Saisir un prénom vide, « Maximilienne-Charlotte », « Léo 🐻 », « Léo2 », puis « Éléa » et « Jean-Baptiste » | Message d'erreur pour les 4 premiers ; jamais d'emoji dans l'aperçu ; accents et prénom composé acceptés | P1 |
| PERS-03 | Aperçu | Choisir Vert Sauge, Arc-en-ciel, Classique | L'aperçu suit les trois choix, mention « Simulation indicative » | P2 |
| PERS-04 | Case obligatoire | Ajouter sans cocher ; cocher ; modifier le prénom | Refus « Cochez la case » ; mention L221-28, 3° ; la case se décoche si le prénom change | P1 (L221-28) |
| PERS-05 | Pas de fusion | Ajouter deux coffrets de même coloris, « Léo » puis « Chloé » | Deux lignes distinctes dans le panier, chacune avec son prénom | P1 |
| PERS-06 | Article standard | Ajouter les lingettes | Pas de case L221-28 ; panier ≥ 70 € : livraison offerte | P2 |
| PERS-07 | Commande | Commander (paiement de test) | Prénoms au récapitulatif, à la confirmation et dans l'e-mail ; délai 4 à 6 jours ; mention de rétractation adaptée | P1 |
| PERS-08 | Rétractation mixte | Formulaire `/retractation` sur cette commande | Coffrets marqués « non rétractable », seules les lingettes sont retenues ; accusé sans les coffrets | P1 (L221-28) |
| PERS-09 | Admin (admin) | Fiche commande dans l'admin, « Fiche atelier », page Commandes fournisseur, « Export CSV » | Encart « Personnalisation » avec les prénoms ; fiche imprimable (prénom en grand, article standard en simple ligne) ; CSV en UTF-8 avec BOM contenant les prénoms | P1 |
| PERS-10 | Erreurs JavaScript | Pendant tous les cas | Aucune erreur | P1 |

## 9. Mesure d'audience (SLZ-4)

Fichier `e2e/qa/mesure.spec.ts`. Prérequis : `docker compose --profile matomo up -d` et, côté boutique, `NEXT_PUBLIC_MATOMO_URL=http://localhost:8090`, `NEXT_PUBLIC_MATOMO_SITE_ID=1`. Sans Matomo joignable, la section est sautée. Avec `MATOMO_TOKEN` (jeton d'API Matomo local), la visite est aussi vérifiée dans Matomo.

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| MES-01 | Sans accord | « Tout refuser », fiche avec `?prenom=Jade`, ajout au panier | Aucune requête vers Matomo, aucun cookie `_pk_*` | P1 (CNIL) |
| MES-02 | Avec accord | « Gérer mes cookies », cocher « Mesure d'audience », fiche avec `?prenom=`, ajout, commande complète, recharger la confirmation | Pages vues sans paramètres (le prénom ne part jamais) ; événements Panier/Ajout, Commande/Début, Paiement, Confirmée ; commande e-commerce une seule fois ; aucun e-mail, nom, adresse ni téléphone envoyé ; visite visible dans Matomo | P1 |
| MES-03 | Retrait de l'accord | Décocher « Mesure d'audience » | Page rechargée, cookies `_pk_*` supprimés, plus aucune requête | P1 (CNIL) |

## 10. Relance du panier abandonné (SLZ-7)

Fichier `e2e/qa/relance.spec.ts` (admin requis). Le rappel part normalement 3 h après la dernière activité ; la recette le déclenche tout de suite par `POST /admin/abandoned-carts/run` (refusé quand `APP_ENV=production`), avec toutes les autres règles.

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| RELANCE-01 | Abandon | Coffret brodé « Inès », étape 1 de la commande, puis abandon | Mention du rappel visible sous l'e-mail avant saisie ; un seul e-mail « Votre panier vous attend » avec le prénom, lien de reprise et de désinscription ; second déclenchement : « déjà-relancé » | P1 |
| RELANCE-02 | Reprise sur un autre appareil | Ouvrir le lien de reprise sur un téléphone neuf | « Votre panier est de retour », « Prénom : Inès », même panier | P1 |
| RELANCE-03 | Désinscription | Ouvrir le lien, puis « Ne plus recevoir de rappel » ; nouveau panier avec la même adresse | Ouvrir le lien ne désinscrit pas ; après confirmation, plus aucun rappel (« désinscrit ») | P1 (CNIL) |
| RELANCE-04 | Commande passée | Terminer la commande, puis déclencher et rouvrir le lien | Pas de rappel (« commandé ») ; le lien affiche « Cette commande a déjà été passée » ; e-mail prérempli au retour sur la commande | P1 |
| RELANCE-05 | Sécurité | Lien de reprise modifié ; route d'envoi sans connexion admin | « Ce lien n'est plus valable » ; 401 | P1 |

## Hors périmètre automatisé (à faire à la main)

- Rendu Safari et Firefox réels.
- Lecteur d'écran (VoiceOver).
- Vérification physique des échantillons : broderie réelle (taille, position, rendu des accents) par rapport à l'aperçu ; composition et étiquette textile.
- Relecture juridique des pages légales (brouillons).

## Journal d'exécution

Les exécutions antérieures au 12/12/2026 concernent la boutique précédente : historique git, étiquette `archive/boutique-precedente`.

| Date | Version | Résultat | Remarques |
|---|---|---|---|
| 18/12/2026 | 2.7 | **59/59 réussis** après SLZ-14 (retrait CJ) | e2e 5/5 ; unitaires 52/52 (tests du catalogue CJ retirés) ; FACT-03 : recherche de la commande fiabilisée |
| 18/12/2026 | 2.7 | **59/59 réussis** (boutique 41 + personnalisation 10 + mesure 3 + relance 5) | e2e 5/5 ; unitaires 58/58 |
| 18/12/2026 | 2.6 | **54/54 réussis** (boutique 41 dont AVIS-01 à 04 + personnalisation 10 + mesure 3) | e2e 5/5 ; unitaires 52/52 ; un passage précédent : 1 échec non reproduit (limites anti-abus sollicitées juste avant) |
| 18/12/2026 | 2.5 | **50/50 réussis** (boutique 37 dont FACT-01 à 03 + personnalisation 10 + mesure 3) | e2e 5/5, webhooks Stripe signés sans erreur ; unitaires 49/49 ; 8 émissions simultanées : numéros 1 à 9 sans trou ni doublon |
| 18/12/2026 | 2.4 | **47/47 réussis** (boutique 34 + personnalisation 10 + mesure 3, vérifiée dans Matomo) | e2e 5/5 |
| 18/12/2026 | 2.3 | **44/44 réussis** (boutique 34 dont PRIX-01 + personnalisation 10) | `npm run e2e` 5 réussis ; unitaires 42/42 ; promotion visible ou retirée en 0,4 à 0,7 s |
| 18/12/2026 | 2.2 | **43/43 réussis** (boutique 33 dont SUIVI et CONT + personnalisation 10) | Tests unitaires backend 42/42 |
| 18/12/2026 | 2.1 | **40/40 réussis** (boutique 30 dont SUIVI-01 à 04 + personnalisation 10) | `npm run e2e` : 5 réussis, 5 sautés (doublons iPhone prévus) ; tests unitaires backend 40/40 |
| 12/12/2026 | 2.0 | **36/36 réussis** (boutique 26 + personnalisation 10) | `npm run e2e` : 5 réussis (Stripe ×4, code promo), 5 sautés (doublons iPhone prévus) ; 17 pages contrôlées sans trace de l'ancienne boutique |
