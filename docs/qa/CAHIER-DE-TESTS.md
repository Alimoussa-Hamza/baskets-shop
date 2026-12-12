# Cahier de tests – SILAZ et ancienne boutique de baskets (en sommeil)

Version 1.2 – 12/12/2026. Périmètre : backend Medusa `http://localhost:9000` et deux boutiques sur le même code :

- **SILAZ** (boutique principale) : `npm run dev` dans `apps/storefront`, port 8000. Cas PERS (section 8).
- **Baskets réhaussantes**, en sommeil depuis le 12/12/2026 : `npm run dev:sneakr`, port 8001. Cas des sections 1 à 7, gardés pour un éventuel retour et parce qu'ils couvrent le panier, la commande et la rétractation communs.

Chaque cas porte un identifiant. Le même identifiant est le nom du test automatisé dans `e2e/qa/cahier.spec.ts`. Les tests s'exécutent dans un navigateur visible : le curseur se déplace, clique et tape comme un client.

## Comment lancer

| Commande (dossier `e2e/`) | Effet |
|---|---|
| `npm run qa` | Cas SILAZ (section 8), navigateur visible, curseur ralenti, vidéo de chaque test |
| `npm run qa:baskets` | Cas de la boutique de baskets en sommeil (sections 1 à 7) |
| `npm run e2e` | Suite historique de la boutique de baskets (Stripe, rétractation partielle…) |
| `npm run qa -- -g "PERS-04"` | Un seul cas |
| `npm run qa:report` | Rapport HTML : statut, captures et vidéo par cas |
| Extension VS Code « Playwright Test » | Bouton ▶ à côté de chaque cas, case « Show browser » |

Prérequis :
- **Stack lancée** : base de données (docker compose), backend et boutique.
- **Paiement de test** : `NEXT_PUBLIC_TEST_PAYMENT=1` côté boutique.
- **E-mails** : Mailpit (`http://localhost:8025`).
- **Cas marqués « admin »** : variables `ADMIN_EMAIL` et `ADMIN_PASSWORD` (comptes locaux uniquement).

Les tests créent de vraies commandes dans la base **locale**. Ne jamais les pointer vers la production.

## Priorités

- **P1** : bloquant pour la vente (catalogue, panier, commande, obligations légales).
- **P2** : dégrade l'expérience.
- **P3** : confort.

## 1. Navigation

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| NAV-01 | Accueil | Ouvrir `/` | Titre « Quelques centimètres de plus », bouton « Voir les modèles », prix « À partir de », 4 modèles, schéma, FAQ | P1 |
| NAV-02 | Bandeau cookies | Accueil neuf, cliquer « Tout refuser », recharger | Le bandeau disparaît et ne revient pas après rechargement | P1 (CNIL) |
| NAV-03 | Menu ordinateur | Cliquer successivement Tous les modèles, Basses, Sport, Guide des tailles | Chaque page s'ouvre avec le bon titre | P1 |
| NAV-04 | Anciennes adresses | Ouvrir `/baskets-femme` puis `/baskets-homme/running/x` | Redirection permanente vers `/baskets-rehaussantes` | P2 (SEO) |
| NAV-05 | Page inexistante | Ouvrir `/n-existe-pas` | Code 404 et page d'erreur lisible | P2 |
| NAV-06 | FAQ | Cliquer « Est-ce que ça se voit ? » | La réponse se déplie | P3 |

## 2. Catalogue

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| CAT-01 | Rayon | Ouvrir `/baskets-rehaussantes` | Titre, texte d'introduction, puces Basses / Sport, 4 cartes avec photo et prix | P1 |
| CAT-02 | Filtres | Cliquer pointure 42, puis couleur Noir, puis retirer le filtre taille | Le nombre de résultats change, les étiquettes de filtre apparaissent et se retirent | P2 |
| CAT-03 | Tri | Choisir « Prix croissant » | Prix affichés dans l'ordre croissant | P2 |
| CAT-04 | Catégorie | Cliquer la puce « Sport » | 1 modèle, titre « Baskets réhaussantes sport » | P2 |

## 3. Fiche produit

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| PDP-01 | Contenu | Ouvrir « Baskets réhaussantes cuir » | Photos, prix 79 €, « Livraison 7-13 jours ouvrés », description, pointures | P1 |
| PDP-02 | Photo par couleur | Cliquer la pastille Blanc puis Noir | La grande photo change à chaque couleur | P2 |
| PDP-03 | Réhausse | Cliquer « +6 cm » puis « +8 cm » | La légende « Réhausse : +X cm » suit le choix, avec la mention « annoncée par le fabricant » | P1 |
| PDP-04 | Version | Sur « aspect daim », cliquer « Fourrée » | Légende « Version : Fourrée », pointures épuisées barrées et non cliquables | P2 |
| PDP-05 | Taille obligatoire | Cliquer « Ajouter au panier » sans pointure | Message « Choisissez une taille… », pas d'ajout | P1 |
| PDP-06 | Ajout au panier | Choisir une pointure, cliquer « Ajouter au panier » | Arrivée sur `/panier`, l'article est présent, le compteur de l'en-tête vaut 1 | P1 |

## 4. Panier

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| CART-01 | Quantité | Cliquer +, puis − | Le total passe au double puis revient ; le compteur de l'en-tête suit (2, puis 1) | P1 |
| CART-02 | Code invalide | Saisir « FAUX123 », Appliquer | « Ce code n'est pas valide. » | P2 |
| CART-03 | Code valide | Saisir « NOEL10 », Appliquer | Ligne « Réduction » = 10 % du sous-total, total cohérent | P2 |
| CART-04 | Suppression | Cliquer « Supprimer » | « Votre panier est vide » et liens vers les modèles | P1 |
| CART-05 | Article retiré de la vente (admin) | Panier contenant un modèle ensuite dépublié, ouvrir `/panier` | Article retiré automatiquement, message « n'est plus en vente » | P1 |

## 5. Commande

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| CHK-01 | Formulaire vide | Cliquer « Continuer vers la livraison » sans rien saisir | Message d'erreur, on reste à l'étape 1 | P1 |
| CHK-02 | Téléphone invalide | Remplir tout, téléphone « abc » | « Renseignez un numéro de téléphone valide » | P1 |
| CHK-03 | Livraison | Coordonnées valides, continuer | Mode de livraison affiché, délai « 7 à 13 jours ouvrés » | P1 (L221-5) |
| CHK-04 | CGV obligatoires | Cliquer « Commander avec obligation de paiement » sans cocher | Message sur les conditions générales de vente | P1 |
| CHK-05 | Commande | Cocher les CGV, payer (paiement de test) | Page de confirmation avec n° de commande et délai, panier vidé | P1 |
| CHK-06 | E-mail de confirmation | Ouvrir Mailpit | E-mail « Confirmation de votre commande » avec le bon n° | P1 |

## 6. Après-vente et pages légales

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| POST-01 | Rétractation | Formulaire `/retractation` : n° et e-mail, Continuer, Confirmer | « Rétractation enregistrée », accusé par e-mail | P1 (L221-21) |
| POST-02 | Calculateur de pointure | Guide des tailles : 27,5, Calculer | « Pointure conseillée : XX » | P2 |
| LEG-01 | Pied de page | Ouvrir chaque lien du pied de page | Toutes les pages répondent sans erreur | P1 |

## 7. Mobile, données, robustesse

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| MOB-01 | Parcours iPhone | iPhone 13 : menu ☰, rayon, fiche, réhausse, ajout au panier | Tout est cliquable, rien ne déborde horizontalement | P1 |
| ADM-01 | Modification dans l'admin (admin) | Changer le sous-titre d'un modèle dans l'admin | Visible sur la fiche en moins de 10 s, puis remis à l'identique | P2 |
| ERR-01 | Erreurs JavaScript | Pendant tous les cas | Aucune erreur JavaScript dans la page | P1 |

## 8. Personnalisation – boutique SILAZ

Boutique principale, lancée par `npm run dev` (dossier `apps/storefront`, port 8000). Suite : `e2e/qa/personnalisation.spec.ts`.

| ID | Cas | Étapes | Résultat attendu | Prio |
|---|---|---|---|---|
| PERS-01 | Prénom depuis l'accueil | Écrire « Éléa » dans « Essayez avec un prénom », cliquer « Personnaliser le coffret » | Aperçu brodé « Éléa » ; la fiche s'ouvre avec le prénom rempli et la case de vérification décochée | P2 |
| PERS-02 | Règles du prénom | Saisir un prénom vide, « Maximilienne-Charlotte », « Léo 🐻 », « Léo2 », puis « Éléa » et « Jean-Baptiste » | Message d'erreur pour les 4 premiers ; jamais d'emoji dans l'aperçu ; accents et prénom composé acceptés | P1 |
| PERS-03 | Aperçu | Choisir Vert Sauge, Arc-en-ciel, Classique | L'aperçu suit les trois choix, mention « Simulation indicative » | P2 |
| PERS-04 | Case obligatoire | Ajouter sans cocher ; cocher ; modifier le prénom | Refus « Cochez la case » ; mention L221-28, 3° ; la case se décoche si le prénom change | P1 (L221-28) |
| PERS-05 | Pas de fusion | Ajouter deux coffrets de même coloris, « Léo » puis « Chloé » | Deux lignes distinctes dans le panier, chacune avec son prénom | P1 |
| PERS-06 | Article standard | Ajouter les lingettes | Pas de case L221-28 ; panier ≥ 70 € : livraison offerte | P2 |
| PERS-07 | Commande | Commander (paiement de test) | Prénoms au récapitulatif, à la confirmation et dans l'e-mail ; délai 4 à 6 jours ; mention de rétractation adaptée | P1 |
| PERS-08 | Rétractation mixte | Formulaire `/retractation` sur cette commande | Coffrets marqués « non rétractable », seules les lingettes sont retenues ; accusé sans les coffrets | P1 (L221-28) |
| PERS-09 | Admin (admin) | Fiche commande dans l'admin, « Fiche atelier », page Commandes fournisseur, « Export CSV » | Encart « Personnalisation » avec les prénoms ; fiche imprimable (prénom en grand, article standard en simple ligne) ; CSV en UTF-8 avec BOM contenant les prénoms | P1 |
| PERS-10 | Erreurs JavaScript | Pendant tous les cas | Aucune erreur | P1 |

Lancer : `npm run qa` (dossier `e2e/`), avec `ADMIN_EMAIL` et `ADMIN_PASSWORD` pour PERS-09.

Contrôle complémentaire du 12/12/2026 : 15 pages SILAZ parcourues, aucun mot lié aux baskets (texte visible, titres, méta, libellés) ; les adresses de la boutique de baskets répondent 404 sur SILAZ.

## Hors périmètre automatisé (à faire à la main)

- Paiement réel par carte Stripe (mode test) : couvert par `e2e/paiement-stripe.spec.ts`.
- Rendu Safari et Firefox réels.
- Lecteur d'écran (VoiceOver).
- Vérification physique des échantillons : hauteur de réhausse mesurée, pointures ; broderie réelle (taille, position, rendu des accents) par rapport à l'aperçu.
- Relecture juridique des pages légales (brouillons).

## Journal d'exécution

| Date | Version | Résultat | Remarques |
|---|---|---|---|
| 04/11/2026 | 1.0 | **33/33 réussis** (2 min 36) | Chrome visible ; 4 anomalies trouvées et corrigées pendant la recette : ancien panier avec article retiré de la vente, photo qui ne suivait pas la couleur, compteur du panier non mis à jour, cache catalogue de 5 min après une modification admin |
| 04/11/2026 | 1.0 | **33/33 réussis** (1 min 24) | Chrome visible, cas admin inclus ; suite e2e historique : 8 réussis, 6 sautés (doublons iPhone prévus) ; aucune anomalie, produits remis à l'identique |
| 11/12/2026 | 1.1 | **43/43 réussis** (cahier 33 + personnalisation 10) | Next.js 16.4.6 (correctif de sécurité) ; e2e historique 8 réussis, 6 sautés (doublons iPhone prévus) ; corrigé pendant la recette : fiche atelier, l'article standard n'est plus présenté comme « Sans prénom » |
| 12/12/2026 | 1.2 | **NELOMA 10/10, baskets en sommeil 33/33** | Bascule sur NELOMA (port 8000), baskets sur le port 8001 ; e2e historique 8 réussis, 6 sautés ; e-mails NELOMA vérifiés (mot-symbole, aucune trace des baskets) |
| 12/12/2026 | 1.3 | **SILAZ 10/10, baskets en sommeil 33/33** | Marque renommée SILAZ (port 8000) ; e2e historique 8 réussis, 6 sautés ; 15 pages SILAZ sans mot lié aux baskets ni ancien nom ; e-mail, fiche atelier et CSV à la marque SILAZ ; références produit DA- passées en SZ- |
