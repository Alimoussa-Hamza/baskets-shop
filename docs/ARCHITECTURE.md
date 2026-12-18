# Architecture – SILAZ, maison de naissance

Document rédigé le 28/10/2026. Légende : **[V]** fait vérifié (source citée) · **[E]** estimation · **[H]** hypothèse à valider.

## 1. Décisions (reprises du brief, inchangées)

| Domaine | Choix |
|---|---|
| Front | Next.js App Router, TypeScript, Tailwind, ISR, Server Components par défaut |
| Back | Medusa v2, 2 instances (`server` + `worker`), PostgreSQL, Redis |
| Paiement | Stripe (Elements/Checkout), puis PayPal, Apple Pay, Google Pay |
| Médias | S3 ou R2 + `next/image` (AVIF/WebP) |
| E-mails | Resend ou Brevo |
| Mesure | Matomo (exemption CNIL) ; GA4/pixels après consentement uniquement |
| Environnements | local, staging, production ; secrets et clés Stripe test/live séparés |

## 2. Versions figées (vérifiées le 28/10/2026)

| Composant | Version | Source |
|---|---|---|
| Medusa (`@medusajs/*`) | **2.22.1** [V] | `npm view @medusajs/medusa version` le 28/10/2026. L'article de blog trouvé (v2.18, 23/07/2026) est périmé. |
| Next.js | **16.4.3** [V] | `npm view next dist-tags` : `latest = 16.4.3`. Plancher de sécurité ≥ 16.4.1 selon un blog tiers (guardlayer.io, 23/10/2026) : [E], à recouper avec les advisories officielles `vercel/next.js` avant production. |
| Node.js | **24** (`.nvmrc`, Dockerfiles) [V] | Calendrier Node.js Release WG relayé par endoflife.ai : Node 24 = maintenance depuis le 20/10/2026, fin de vie 30/04/2028 ; Node 26 devient Active LTS le 28/10/2026. Je reste sur 24 (supporté jusqu'en 2028) jusqu'à confirmation du support Node 26 par Medusa. Medusa exige `node >= 22.22.0` [V]. |
| React storefront | 19.3.1 [V] (npm) | |
| React backend | 18.3.1 [V] | Peer dependency de `@medusajs/medusa` : `react-dom ^18.3.1`. |
| TypeScript | 5.9.3 | Le tag npm `latest` est 7.0.2 : je ne l'adopte pas sans compatibilité vérifiée avec Medusa et Next [H]. |
| Tailwind | 4.3.3 [V] | npm |

## 3. Vue d'ensemble

```
Navigateur ─► Storefront Next.js (ISR, CDN) ─► Medusa `server` (API store/admin)
                                                  │        │
                                         PostgreSQL        Redis (cache, event bus, workflows, verrous)
                                                  │        │
                                         Medusa `worker` (subscribers, jobs, workflows async)
Stripe ──webhook──► Medusa `server`        R2/S3 ◄── fichiers médias
```

- `server` : HTTP, admin. `worker` : événements et tâches planifiées (`DISABLE_MEDUSA_ADMIN=true`). Redis est obligatoire dès 2 instances (config déjà en place dans `apps/backend/medusa-config.ts`).
- Migrations : étape de déploiement séparée (`npm run db:migrate`) avant de basculer le trafic, jamais au démarrage.

## 4. Structure du dépôt

```
apps/backend     Medusa : config, modules métier, routes /store/withdrawals/*, subscribers
apps/storefront  Next.js : layout, page rétractation, JSON-LD, robots, sitemap
docker-compose.yml   Postgres 17, Redis 7, Mailpit ; profil `app` = stack complète
.github/workflows    ci.yml (typecheck, tests, build, gitleaks) · deploy.yml (squelette)
```

## 5. Modèle de données

- **Produit = article** ; **variante = coloris** (articles fabriqués à la commande : stock non géré). La personnalisation (prénom, motif, écriture, message) n'est pas une variante : elle est portée par la ligne de panier (voir §6 ter). Le regroupement `item_group_id` du flux Merchant Center correspond à l'identifiant du produit Medusa.
- Champs utiles à Merchant Center : couleur, marque, tranche d'âge, GTIN ou MPN. **[À vérifier]** quels champs natifs de variante Medusa 2.22 couvrent GTIN/MPN (barcode/ean/…) avant de créer des champs custom.
- Informations produit en métadonnées : `delivery_days`, `composition`, `care`, `safety`, `personalization`.
- **Modules personnalisés** (squelettes livrés, migrations à générer) :
  - `withdrawal` : demandes de rétractation (brouillon → accusé horodaté).
  - `review` : avis, statut de modération, indicateur « achat vérifié ».
  - `size-guide` : hérité de la boutique précédente, inutilisé par SILAZ (à retirer avec sa migration).
  - `supplier` + `supplier_order` : fournisseurs, accord écrit de revente, commandes fournisseur (voir §5 bis).
- Génération des migrations : `npx medusa db:generate withdrawal` (idem pour les autres), puis `npm run db:migrate`.

## 5 bis. Dropshipping : connecteur fournisseur

Décision du 29/10/2026 : CJdropshipping pour démarrer, **uniquement des modèles stockés en entrepôt UE** ; private label (Portugal) ensuite. Depuis le 01/07/2026, chaque article importé hors UE paie un droit forfaitaire de 3 € (règlement (UE) 2026/382) [V, source secondaire].

- **Lien produit → fournisseur** : table privée `supplier_variant` du module fournisseur (`variant_id`, fournisseur, `sku` = référence chez le fournisseur, pour CJ l'id de variante « vid », `cost_cents` = prix d'achat HT). **Jamais dans les métadonnées des variantes** : l'API publique `/store/products` les renvoie, un concurrent y lirait prix d'achat et fournisseur (corrigé le 02/11/2026 ; le seed de démo purge les anciennes clés `supplier_*`). Un fournisseur = un entrepôt ; pour CJ, `country` = pays de l'entrepôt (`fromCountryCode`) et `logistic_name` = transporteur.
- **Flux** : `order.placed` → `src/subscribers/order-placed-supplier.ts` crée une `supplier_order` par fournisseur (idempotent) et la transmet (`src/lib/supplier-dispatch.ts`) : API CJ `createOrderV2` (`src/lib/cj.ts`) ou bon de commande par e-mail. Échec → statut « à passer » + `last_error`, relançable.
- **CJ** : commandes créées avec `payType=3` (création seule) : **aucun paiement automatique**, validation et paiement dans l'espace CJ. `CJ_SANDBOX=1` pour les essais. Limite API : 1 appel/s. Jeton : 180 jours, gardé en mémoire.
- **Admin** : page « Commandes fournisseur » (`src/admin/routes/supplier-orders`) ; saisie du suivi → e-mail « votre commande est en route » au client. Routes : `GET /admin/supplier-orders`, `POST /admin/supplier-orders/:id/ship`, `POST /admin/supplier-orders/:id/retry`.
- **Testé en local le 29/10/2026** : transmission par e-mail (Mailpit), coût d'achat, saisie du suivi + e-mail client, idempotence, erreur CJ sans clé. **Non testé** : appel réel à l'API CJ (pas de compte), webhooks CJ.
- **Import du catalogue CJ** (02/11/2026) : page admin « Import CJ ». Outil conçu pour le catalogue de la boutique précédente (règles de lecture des tailles et des coloris dans `cj-catalog.ts`, à adapter avant tout import pour SILAZ). Constat de l'époque : catalogue surtout en **stock usine en Chine** → fournisseur « CJ Chine » (pays `cn`, transporteur `CJPacket Ordinary`, ~10 € de port par article, 4 à 10 jours de transport). Recherche par catégorie CJ (`GET /product/list`, triée par nombre de boutiques revendeuses ; le filtre pays de `/product/listV2` renvoie toujours 0). Fiche : `/product/query` (sans stock) + `/product/stock/getInventoryByPid` (stock par variante). Port : `POST /logistic/freightCalculate`. Import **en brouillon** (`src/lib/cj-import.ts`), règles testées (`src/lib/cj-catalog.ts`) : taille EU lue dans la variante, couleurs traduites et combinées (« Noir/Blanc »), matière ajoutée seulement pour départager (« Leather » → « aspect cuir », jamais « cuir » : c'est souvent du PU), **noms de grandes marques refusés**. Prix TTC = coût de revient (achat + port + 3 € de douane hors UE) × `CJ_PRICE_COEF` (2), arrondi en …9 €. Coût de revient et `vid` → `supplier_variant`. Délai annoncé (transport + 3 jours) → métadonnée produit `delivery_days`, affichée sur la fiche, au paiement et à la confirmation. Photos copiées dans notre stockage. Titres et descriptions arrivent en anglais : à réécrire.
- **Commande CJ** : téléphone du client obligatoire (demandé au checkout) ; option IOSS obligatoire depuis la Chine (`CJ_IOSS_TYPE` : 3 = IOSS de CJ par défaut, 2 = le vôtre) **à valider avec le comptable**. Testé le 02/11/2026 en sandbox : commande acceptée par CJ (référence SD…).
- **Stock CJ** : job `sync-cj-stock` toutes les 6 h (`GET /product/stock/queryByVid`, ~1 s par variante), recopié dans le dépôt « Fournisseur UE (dropshipping) ». Sans `CJ_API_KEY` : aucun effet.
- **Admin** (29/10/2026) : page « Fournisseurs » (création, modification, désactivation ; transporteur obligatoire pour CJ) et encart « Fournisseur » sur la fiche produit (fournisseur, référence et prix d'achat HT par variante, marge par article à TVA 20 %). Routes : `GET/POST /admin/suppliers`, `POST /admin/suppliers/:id`, `POST /admin/products/:id/supplier`. Medusa fusionne les métadonnées : une clé est supprimée en l'envoyant vide.
- **Reste** : import du catalogue CJ, synchro stock/prix planifiée, récupération automatique du suivi (webhook CJ).

## 6. Paiement et stock

- Stripe via le provider Medusa officiel, clé et secret de webhook par environnement. **Jamais de numéro de carte côté serveur.**
- **Branché et testé en local le 29/10/2026 (clés de test)** : Payment Element côté navigateur (`components/card-payment.tsx`, moyens de paiement automatiques du tableau de bord Stripe), session ouverte après le choix de la livraison (`startCardPayment`), commande créée par `/complete` **après** confirmation, retour 3D Secure par `app/commande/retour`. Tests Playwright `e2e/paiement-stripe.spec.ts` : carte acceptée, carte refusée (aucune commande), 3D Secure validé. Webhooks reçus via `stripe listen` (réponses 200).
- **Compte Stripe** : les clés de test actuelles sont celles d'un autre projet (CARSERVICE) ; ouvrir un compte dédié à la boutique avant la production. Les moyens affichés (Klarna, Bancontact, Amazon Pay…) dépendent des réglages de ce compte.
- **Tests de robustesse du paiement (29/10/2026, clés de test, Medusa 2.22.1)** :
  1. **Webhook rejoué** : un vrai `payment_intent.succeeded` déjà traité, renvoyé signé : accepté, **aucun double effet** (1 paiement, 1 encaissement, 1 commande). Réponse en 6 à 79 ms. Signature falsifiée : répondue 200 (Medusa traite en asynchrone) mais **rejetée** au traitement, sans effet.
  2. **Commande créée seulement après confirmation du paiement** : prouvé par les tests carte refusée (aucune commande) et 3D Secure.
  3. **Stock verrouillé par taille** : refus d'ajouter au-delà du stock constaté dans le panier ; réservation au checkout non testée isolément.
  4. **Bug connu n°1 (panier modifié pendant le paiement)** : **non reproduit**. Medusa annule l'ancien PaymentIntent dès que le panier change (0 € débité) ; la boutique affiche un message et rouvre le paiement au nouveau montant (`card-payment.tsx`, `onStale`). Test automatique : `e2e/paiement-stripe.spec.ts`.
  5. **Bug connu n°2 (cache de stock)** : stock modifié → visible **immédiatement** par l'API boutique (pas de cache périmé côté Medusa). La page produit de la boutique reste en cache ISR 5 min (le panier refuse correctement). **Bug trouvé à la place** : désactiver puis réactiver « Gérer le stock » d'une variante dans l'admin échoue (« Inventory item with sku … already exists ») et laisse la variante **sans gestion de stock** (vendable sans limite). Réparation : `npx medusa exec ./src/scripts/relink-inventory.ts [sku]`. Consigne : ne pas décocher « Gérer le stock » dans l'admin.
- E-mails transactionnels : provider SMTP maison (`apps/backend/src/modules/smtp-notification`, nodemailer 10.2.1) compatible Resend (smtp.resend.com) et Brevo (smtp-relay.brevo.com) ; modèles dans `src/lib/emails.ts`. Envoyés : confirmation de commande (`order.placed`) et accusé de rétractation (`withdrawal.acknowledged`), copie cachée à `SHOP_NOTIFY_EMAIL`. **Vérifié en local le 28/10/2026** avec un serveur SMTP de capture (contenu, destinataires, Bcc non visible). **Non vérifié** : envoi réel via Resend/Brevo, SPF/DKIM/DMARC du domaine, rejeu si le SMTP est coupé, rétractation partielle. Sans `SMTP_HOST`, aucun e-mail n'est envoyé (avertissement en log) : à interdire en production.

## 6 ter. SILAZ, maison de naissance

Depuis le 12/12/2026, la boutique est **SILAZ** : cadeaux de naissance brodés au prénom (cape de bain + pochon de crèche), fabriqués à la commande par un atelier (bon de commande par e-mail, module fournisseur). La boutique précédente reste consultable dans l'historique git (étiquette `archive/boutique-precedente`).

- **Canal de vente Medusa « SILAZ » + sa clé publique** (`NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`) ; identité, rayons et mentions légales dans `apps/storefront/src/lib/brand.ts`. Le backend sait servir plusieurs canaux (un site par canal) si une autre marque s'ajoute un jour.
- **Personnalisation** (prénom, motif, écriture, message) validée côté serveur (`POST /store/carts/:id/personalized-items`, `apps/backend/src/lib/personalization.ts`), une ligne de panier par prénom ; articles personnalisés exclus de la rétractation (L221-28, 3°).
- **Atelier** : fiche imprimable et export CSV (`/admin/supplier-orders/atelier`), encart « Personnalisation » sur la fiche commande.
- **E-mails** à la marque du canal (métadonnées `brand_name`, `brand_color`, `legal_line`).
- Données : script `seed-silaz` (canal, clé, dépôt « Atelier SILAZ » avec livraison offerte dès 70 €, produits, atelier). Prix, délais et composition provisoires jusqu'aux échantillons.

## 6 bis. Offres (Black Friday, Noël) et prix barrés

- **Prix barrés** : liste de prix Medusa de type « Sale » (admin > Price Lists, dates de début et de fin). La boutique barre un prix seulement si une liste s'applique **et** que le prix est sous `price_ref_30d`, le plus bas des 30 derniers jours (art. L112-1-1 Code de la consommation). Relevé du prix de base chaque nuit à 3 h (`src/jobs/record-prices.ts`, logique testée dans `src/lib/price-reference.ts`) ; à la demande : `npx medusa exec ./src/scripts/record-prices.ts`. Sans historique : pas de prix barré.
- **Fiche produit SILAZ (SLZ-3, 18/12/2026)** : même calcul que les cartes (`compareAt` de `lib/catalog.ts`) pour la variante choisie : prix soldé, prix de référence barré, pourcentage, et mention « Prix barré : prix le plus bas pratiqué au cours des 30 jours précédant la réduction ». Le cache de la boutique est vidé aussi sur les événements `price-list.*` (abonné `product-cache`) : une promotion apparaît ou disparaît en moins d'une seconde (mesuré : 0,4 à 0,7 s).
- **Conséquence de la règle des 30 jours** : après une hausse de prix, la référence reste l'ancien prix pendant 30 jours. En local, le Duo a été relevé à 49 € le 10/12/2026 : aucun prix barré possible sur le Duo au-dessus de 49 € avant le 10/01/2027. En production, l'historique démarre au lancement.
- **Codes promo** : admin > Promotions ; champ déjà présent dans le panier.
- **Bandeau** : page admin « Offre en cours » (texte, lien interne, date de fin) ; `GET /store/campaign`, `GET/POST /admin/campaign` ; stocké dans les métadonnées de la boutique ; disparaît seul à la date de fin.
- « Soldes » : mot réservé aux périodes officielles ; pour le Black Friday, « offre » ou « promotion ».
- **Bug corrigé le 29/10/2026** : le panier retirait la remise deux fois de l'affichage (`item_total` est déjà remisé) ; le montant payé (`cart.total`) était juste. Test : `e2e/offre-promo.spec.ts`.
- **Données de démo** : liste « Black Friday (démo) » −20 % sur 3 modèles, code `NOEL10` (−10 %), bandeau actif jusqu'au 30/11/2026.

## 7. Rétractation en ligne

**Sources.** Page officielle [entreprendre.service-public.gouv.fr/vosdroits/F23455](https://entreprendre.service-public.gouv.fr/vosdroits/F23455), consultée le 28/10/2026 [V] : fonctionnalité gratuite, facilement accessible et visible pendant tout le délai, identification claire du contrat, libellé du type « renoncer au contrat ici », bouton de type « confirmer la rétractation », **accusé de réception sur support durable mentionnant la date et l'heure**, formulaire type à proposer aussi. Articles cités : L221-21, D221-5, R221-3, L221-5.

**Points de vigilance.**
- La date du 19/06/2026 provient de sources secondaires (cabinets, presse e-commerce) ; la page service-public consultée ne la mentionne pas. [V] via sources secondaires uniquement.
- Les sources secondaires citent le « décret n° 2026-3 » pour l'e-commerce ; or son intitulé officiel sur Légifrance concerne la **commercialisation à distance de services financiers**. La base à citer pour des biens : ordonnance n° 2026-2 du 05/01/2026 + articles L221-21 / D221-5 / R221-3. À faire confirmer par un juriste.
- Sanction : la page mentionne 15 000 € (personne physique) / 75 000 € (société) pour défaut d'information sur le droit de rétractation ; rien de spécifique sur l'absence de la fonctionnalité. Autre risque cité par la presse : prolongation du délai de rétractation en cas de non-conformité [E].

**Implémentation livrée.**
- `POST /store/withdrawals/start` (n° de commande + e-mail, sans compte) → brouillon ; `POST /store/withdrawals/confirm` → `acknowledged_at` horodaté, idempotent, événement `withdrawal.acknowledged`.
- Limitation de débit 10 requêtes/min/IP ; réponse 404 identique si commande absente ou e-mail différent.
- Page `/retractation`, lien en pied de page sur tout le site.
- E-mail d'accusé : implémenté (voir §6), testé en local seulement.
- **Rétractation partielle (29/10/2026)** : à l'étape 2, choix « toute la commande » ou « certains articles » ; `confirm` accepte `scope` + `item_ids`, vérifiés contre les articles de la commande (400 sinon) ; tous les articles cochés = rétractation totale. Les articles déjà couverts par une rétractation confirmée sont signalés (« Déjà rétracté ») et exclus. Testé : `e2e/retractation-partielle.spec.ts` (accusé et e-mail ne citent que les articles choisis).
- **Reste à faire** : formulaire type téléchargeable, mention dans les CGV et sur la page produit/confirmation de commande, rétractation partielle **par quantité** (aujourd'hui par ligne de commande), calcul du délai (point de départ = réception) côté admin.

## 7 bis. Suivi de commande sans compte (SLZ-1, 18/12/2026)

- `POST /store/order-status` (n° de commande + e-mail) : mêmes règles que la rétractation (404 identique, 10 requêtes/min/IP, compteur séparé). La réponse ne contient **jamais l'adresse**.
- Étapes calculées par `apps/backend/src/lib/order-tracking.ts` (fonction pure, testée) : reçue → en broderie (commande atelier transmise) → expédiée (n° de suivi, lien transporteur Colissimo, Chronopost, DHL, UPS, GLS) → livrée. Les expéditions Medusa standard (fulfillments) sont aussi prises en compte ; « expédiée en partie » si plusieurs colis.
- Page `/suivi?commande=<n°>` (`components/order-tracking.tsx`) : frise, articles et personnalisation, arrivée estimée en jours ouvrés (week-ends et jours fériés exclus). Liens : pied de page, menu mobile, page de confirmation.
- E-mails de confirmation et d'expédition : bouton « Suivre ma commande ». L'adresse du site vient de la métadonnée `site_url` du canal de vente, sinon de la 1re adresse de `STOREFRONT_URL` ; sans adresse valide, pas de lien.

## 7 ter. Contact (SLZ-2, 18/12/2026)

- `POST /store/contact` : nom, e-mail, sujet (`avant_achat`, `commande`, `souci`, `autre`), n° de commande, message (10 à 2 000 caractères, caractères de contrôle retirés). 5 messages/min/IP. Champ piège `website` : réponse normale, rien n'est transmis.
- Envoi à `CONTACT_INBOX` (à défaut `SHOP_NOTIFY_EMAIL`) avec **Reply-To = client** (option `reply_to` ajoutée au fournisseur SMTP), puis accusé au client avec copie du message. Sans SMTP ou sans boîte : 503 et la page propose l'adresse e-mail de la boutique.
- `GET /store/contact` renvoie le délai de réponse annoncé (`CONTACT_REPLY_DELAY`, « sous 2 jours ouvrés » par défaut) : source unique pour la page et l'accusé.
- Page `/contact?sujet=&commande=` (`components/contact-form.tsx`, sujets dans `lib/contact.ts`, partagé serveur/client). Liens : pied de page, menu mobile, fiche produit, page de suivi.

## 8. SEO

- URLs `/cadeaux-naissance/coffrets-naissance/nom-article` ; titre, méta et H1 uniques ; canonicals ; sitemap dynamique (squelette) ; JSON-LD Product/Offer/AggregateRating/BreadcrumbList (`apps/storefront/src/lib/jsonld.ts`). AggregateRating uniquement avec de vrais avis approuvés.
- Filtres : canonical vers la catégorie, `robots.txt` bloque `sort=`/`filter=` ; n'indexer que les combinaisons à demande réelle, avec intro de 100 à 200 mots.
- Objectifs : LCP < 2,5 s, INP < 200 ms (mesure RUM Matomo + PageSpeed avant mise en ligne).
- Calendrier réaliste : 8 à 12 mois sur domaine neuf [E]. Aucune promesse de première place.

## 9. Sécurité

| Exigence | État |
|---|---|
| Aucun secret dans git | `.gitignore` + `.env.example` ; job gitleaks en CI |
| CORS restreint | origines exactes via variables d'env, pas de joker |
| Base avec SSL | `NODE_ENV=production` active SSL ; **`rejectUnauthorized: false` est un compromis** : fournir le CA de l'hébergeur et passer à `true` |
| Node LTS, versions figées | Node 24, versions exactes dans les `package.json` |
| Limitation de débit | en mémoire, valable pour 1 instance `server` ; **passer à Redis** avec ≥ 2 instances |
| Sauvegardes chiffrées + restauration testée | **non implémenté** : à faire à l'étape 5 (pg_dump chiffré vers R2, test de restauration trimestriel) |
| CSP | en `Report-Only`, à durcir à l'étape 4 |

## 10. Cookies, accessibilité, facturation

**Mesure d'audience (SLZ-4, 18/12/2026)** : Matomo, chargé **seulement après accord** « Mesure d'audience » (choix plus strict que l'exemption CNIL, qui demanderait une configuration spécifique). `lib/analytics.ts` (fonctions sans effet sans accord), `components/analytics.tsx` (chargement, pages vues à chaque changement de chemin, retrait de l'accord = cookies `_pk_*` supprimés et page rechargée), `components/track-order.tsx` (commande, une fois par onglet).
- Envoyé : chemin des pages **sans paramètres** (`?prenom=` et n° de commande ne partent jamais), événements Panier/Ajout, Commande/Début, Commande/Paiement, Commande/Confirmée, commande e-commerce (n°, montants, articles avec SKU et catégorie Personnalisé/Standard). Jamais de nom, d'e-mail, d'adresse ni de prénom brodé (vérifié par MES-02).
- Configuration : `NEXT_PUBLIC_MATOMO_URL`, `NEXT_PUBLIC_MATOMO_SITE_ID` ; vides = désactivé. En local : `docker compose --profile matomo up -d` (http://localhost:8090). Réglages Matomo du site : devise **EUR**, e-commerce activé, anonymisation IP conservée.
- Page `/cookies` : inventaire factuel des cookies (nécessaires, mesure), texte juridique à relire (SLZ-13).

**Factures (SLZ-5, 18/12/2026)** : module `invoice` (une facture par commande, numéro `SZ-AAAA-NNNNNN` chronologique et sans trou par année, index uniques sur la commande et sur (année, numéro), nouvel essai en cas d'émission simultanée). Émise à la confirmation de commande (`subscribers/order-placed.ts`, même sans SMTP), **instantané figé** (vendeur, client, lignes, TVA par taux, totaux) : le PDF (`lib/invoice.ts`, pdfkit 0.20.2, polices standard, caractères hors WinAnsi ramenés à leur lettre de base) est regénéré à l'identique.
- Totaux : TVA calculée par taux sur les totaux TTC arrondis des lignes, donc la facture retombe toujours sur le montant payé (testé sur une commande réelle avec code promo).
- Diffusion : jointe à l'e-mail de confirmation ; `POST /store/order-invoice` (n° + e-mail, 5/min/IP) la renvoie **uniquement à l'e-mail de la commande** (elle contient nom et adresse, que la page de suivi n'affiche pas) ; admin : `GET /admin/orders/:id/invoice` et encart « Facture » de la fiche commande.
- Vendeur : `INVOICE_SELLER_NAME`, `INVOICE_SELLER_ADDRESS` (lignes séparées par « | »), `INVOICE_SELLER_SIRET`, `INVOICE_SELLER_VAT` (« franchise » → mention art. 293 B du CGI, ou n° FR…). Exigés en production (`env-guards`) ; sinon « [à compléter] » est **figé** dans la facture émise.
- Facturation électronique B2B (2026-2027) : non concernée tant que la boutique vend à des particuliers ; à revoir si des ventes aux entreprises apparaissent.

**Avis clients (SLZ-6, 18/12/2026)** : module `review` (un avis par produit et par commande, statut à relire / publié / refusé, motif de refus obligatoire).
- Invitation : tâche `jobs/review-invitations.ts` (9 h UTC), commandes dont tous les colis sont partis depuis 10 jours, une seule fois (`metadata.review_invited_at`) ; ou bouton de l'encart « Avis client » de la fiche commande. Lien `/avis?t=` signé HMAC (`REVIEW_TOKEN_SECRET`, à défaut `COOKIE_SECRET`), valable 90 jours, transmis au backend dans le corps des requêtes (pas dans les journaux).
- Routes : `POST /store/review-invitation`, `POST /store/reviews` (10/min/IP), `GET /store/products/:id/reviews` (avis publiés et moyenne, jamais l'e-mail ni la commande) ; admin `GET /admin/reviews`, `POST /admin/reviews/:id` (publier / refuser avec motif, cache boutique vidé), `POST /admin/orders/:id/review-invitation`. Écran admin « Avis clients ».
- Boutique : section `#avis` de la fiche (moyenne, avis datés, « Achat vérifié »), note sous le titre, AggregateRating ; page `/avis-clients` (charte : contrôle, délai, motifs de refus, aucune contrepartie — art. L111-7-2 et D111-17 du Code de la consommation).

**Relance du panier abandonné (SLZ-7, 18/12/2026)** : tâche `jobs/abandoned-carts.ts` toutes les 15 minutes, paniers inactifs depuis 3 à 48 h, avec e-mail saisi à l'étape 1 (mention sous le champ), non commandés, jamais relancés (`metadata.reminder_sent_at`, posé avant l'envoi), adresse non désinscrite, sans commande passée depuis avec la même adresse. Règles pures dans `lib/reminder-rules.ts` (testées), envoi dans `lib/abandoned-cart.ts`.
- E-mail : articles et personnalisations, « Reprendre ma commande » (`/panier/reprendre?c=`, lien signé 7 jours, rattache le panier au navigateur, même sur un autre appareil), « Ne plus recevoir de rappel » (`/desabonnement?t=`, signé 1 an, confirmé par un bouton ; module `reminder`, liste d'exclusion). Aucun pixel de suivi.
- Liens signés génériques : `lib/signed-link.ts` (usage inclus dans la signature : un lien de reprise ne sert pas à désinscrire).
- Recette : `POST /admin/abandoned-carts/run` envoie le rappel d'un panier sans attendre 3 h (refusé si `APP_ENV=production`).
- Corrigé au passage : l'e-mail n'était pas prérempli quand on revenait sur la commande (`+email` manquait dans `CART_FIELDS`).

Reste de l'étape 4 : WCAG 2.1 AA (focus visible et lien d'évitement déjà posés), facturation électronique selon le calendrier 2026-2027 (**à vérifier sur impots.gouv.fr**, dépend du statut juridique).

## 11. Écarts et risques

1. Document de référence non fourni → pas de contrôle de cohérence.
2. Statut juridique : **micro-entreprise en France** retenue le 28/10/2026, révisable (SASU/EURL possibles plus tard). Société marocaine écartée : Stripe n'est pas disponible au Maroc (stripe.com/global, 28/10/2026) et un représentant fiscal TVA serait exigé (impots.gouv.fr, page de 2017, à confirmer). Seuils 2026 [sources secondaires, à confirmer sur service-public/impots.gouv] : plafond CA vente 203 100 € (CCI Paris IDF, 09/03/2026) ; franchise TVA 85 000 € / 93 500 € ; abattement BIC vente 71 % (Hayot Expertise, 08/06/2026) ; e-invoicing : réception dès le 01/09/2026, e-reporting des ventes aux particuliers dès le 01/09/2027 si assujetti à la TVA (MoneyVox, 23/03/2026). **Décision ouverte** : franchise de TVA ou TVA collectée. Le seed actuel suppose 20 % de TVA ; en franchise, mention « TVA non applicable, art. 293 B du CGI » à ajouter et tax region à adapter. Ventes UE hors France : seuil de 10 000 €/an [H, à vérifier], région limitée à la France pour l'instant.
3. Vérifié en local le 28/10/2026 (Postgres 16, Redis, Medusa 2.22.1, Next.js 16.4.3) : migrations des 4 modules générées et appliquées, parcours de rétractation testé de bout en bout dans un navigateur (étape 1, étape 2, rejeu idempotent, mauvais e-mail → 404, limitation de débit → 429). Parcours d'achat complet (panier, 3 étapes de checkout, commande avec paiement factice, confirmation, rétractation, refus de stock insuffisant, mobile 390 px) testé dans un navigateur le 28/10/2026 sur données de démo. Reste non testé : paiement Stripe, e-mails, les deux bugs Medusa connus.
4. Le message « un e-mail de confirmation vous est envoyé » a été retiré de la page d'accusé tant que l'e-mail n'existe pas (ne pas promettre ce qui n'est pas envoyé).
5. Coût d'hébergement : 2 instances Medusa + Postgres + Redis ≈ 60 €/mois [H]. Alternative la moins chère : démarrer en `shared` (1 instance) en staging, garder 2 instances en production.
