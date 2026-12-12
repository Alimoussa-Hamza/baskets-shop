---
name: produit-unique
description: Keep SILAZ selling "a product nobody else sells" (embroidered birth gifts made to order) and stay truthful and compliant. Use when choosing, adding, describing, photographing, bundling or pricing a SILAZ product, or before publishing any product page.
---

# Produit unique (règle de la boutique SILAZ)

Règle : **la boutique vend un produit que personne d'autre ne vend.** Chez SILAZ, c'est la broderie au prénom, réalisée à la commande, qui rend chaque pièce unique. Un article générique (catalogue fournisseur, photos du fournisseur, nom générique) ne respecte pas la règle.

## Test avant toute publication

Un article est publiable seulement si les 3 réponses sont « oui » :
1. Les photos sont-elles les nôtres (échantillons de l'atelier) ou nos illustrations, et jamais celles d'un fournisseur ou d'un concurrent ?
2. L'offre (article, personnalisation, contenu du colis, promesse) est-elle introuvable ailleurs telle quelle ?
3. Le nom de l'article et ses textes sont-ils les nôtres, et non une description reprise d'un fournisseur ?

Sinon, garder l'article en **brouillon**.

## Leviers

1. **Personnalisation** : prénom, motif, écriture, message ; aperçu en direct sur la fiche (`made-to-order-product.tsx`, `craft-art.tsx`).
2. **Coffret** : composition propre à SILAZ (cape + pochon, compagnons : pochon supplémentaire, carte, lingettes).
3. **Marque** : logo et monogramme SILAZ sur l'étiquette tissée, le coffret et la carte (règles : `docs/brand/LOGO-SILAZ.md`).
4. **Photos et vidéos** faites sur les échantillons de l'atelier.

## Interdits (vérité et conformité)

- Personnages, marques ou motifs protégés (dessins animés, licences, logos) : jamais en motif, ni dans un exemple de prénom.
- Promesses non prouvées : « bio », « fait main », « fabriqué en France », « OEKO-TEX », « présenté prêt à offrir » seulement avec la preuve de l'atelier (certificat, emballage réel).
- Article personnalisé : afficher avant le paiement qu'il n'ouvre pas de droit de rétractation (art. L221-28, 3°), garanties légales rappelées.
- Textile pour enfant : composition en français (règlement (UE) 1007/2011), aucun cordon coulissant (EN 14682), informations GPSR sur la fiche.

## Outils photo installés (hors Homebrew)

Ils sont dans `~/.local/bin`, qui n'est pas dans le PATH par défaut : utiliser le chemin complet.

- `~/.local/bin/rembg i entree.jpg sortie.png` : détourage (fond transparent) des photos d'échantillons. Le modèle se télécharge au premier usage.
- `~/.claude/tools/photo/bin/python` : Python 3.12 avec Pillow et numpy. Sert au recadrage et aux planches contact. Pour effacer les métadonnées, réenregistrer l'image sans `exif=`.

## Où c'est dans le code

- Produits, prix, délais, atelier : `apps/backend/src/scripts/seed-silaz.ts`.
- Règles de personnalisation (serveur) : `apps/backend/src/lib/personalization.ts` ; copie pour l'affichage : `apps/storefront/src/lib/personalization.ts`.
- Textes de la boutique : `apps/storefront/src/lib/brand.ts`, `lib/content.ts`, `components/silaz-home.tsx`.
