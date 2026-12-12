# Logo SILAZ – règles d'usage

Version 1 – 12/12/2026. Fichiers vectoriels : `apps/storefront/public/brand/` (servis par le site sous `/brand/…`).

## L'idée

- **L'arche** : une fenêtre de chambre d'enfant, un berceau, une « maison ». C'est la signature de la maison de naissance, reprise dans tout le site (cadres des images produit).
- **Le S italique**, au centre, comme une initiale brodée sur du linge de famille.
- **Le point de broderie** : une ligne de petits points à la base de l'arche, qui rappelle le fil. Seule touche de terre cuite.
- **Le mot SILAZ** : capitales Garamond, largement espacées. C'est le registre des maisons de linge fin, intemporel, sans effet enfantin.

Les lettres sont **converties en tracés** : aucun fichier ne dépend d'une police installée. Le dessin des lettres vient de Cormorant Garamond (licence SIL Open Font License, utilisable pour un logo).

## Les déclinaisons

| Fichier | Usage |
|---|---|
| `silaz-logo-*.svg` | **Logo principal horizontal** : en-tête et pied de page du site, papeterie, factures |
| `silaz-logo-empile-*.svg` | **Logo empilé** avec la signature *maison de naissance* : coffret, carte, réseaux sociaux, vitrine |
| `silaz-monogramme-*.svg` | **Monogramme seul** : icône d'onglet, étiquette tissée, broderie sur pochon ou capuche, tampon, autocollant de fermeture |
| `silaz-logo-email.png` | En-tête des e-mails, une fois hébergé en https (voir plus bas) |

Chaque déclinaison existe en 4 couleurs :

| Suffixe | Couleurs | Sur quel fond |
|---|---|---|
| `couleur` | brun `#3b2a22` + point de broderie terre cuite `#9a4a2c` | écru, sable, sauge clair, vieux rose clair, blanc |
| `monochrome` | brun `#3b2a22` seul | impression une couleur, étiquette tissée, tampon, gravure |
| `ecru` | écru `#f6f1e7` seul | terre cuite, brun, photos sombres |
| `terre-cuite` | terre cuite `#9a4a2c` seule | écru ou sable, pour un marquage chaleureux (carte, papier de soie) |

## Palette SILAZ

| Nom | Hex | Rôle |
|---|---|---|
| Écru naturel | `#f6f1e7` | fond principal |
| Sable chaud | `#e2cba6` | fonds de sections, coffret |
| Vert sauge | `#a7b59a` | fonds de sections |
| Vieux rose | `#d6a39a` | fonds de sections, papier de soie |
| Terre cuite | `#b5603d` (décor) / `#9a4a2c` (texte, boutons, point de broderie) | accent discret |
| Brun profond | `#3b2a22` | logo et texte |

## Règles

- **Zone de protection** : laisser autour du logo un vide au moins égal à la hauteur du S du monogramme.
- **Tailles minimales** :
  - logo horizontal : 120 px à l'écran, 30 mm de large à l'impression ;
  - logo empilé : 25 mm de large ;
  - monogramme : 16 px à l'écran (l'icône d'onglet a un trait épaissi), 8 mm de haut à l'impression.
- **Étiquette tissée** : monogramme `monochrome`, au moins 10 mm de haut. Fil brun sur fond écru, ou fil écru sur fond terre cuite.
- **Broderie sur pochon ou capuche** : monogramme seul, 15 mm de haut minimum. L'arche et la ligne de points se brodent au point avant, le S en point de bourdon (satin). Le mot SILAZ entier n'est pas prévu pour la broderie sur éponge : trop fin à cette taille.
- **À ne pas faire** : déformer, changer l'espacement des lettres, mettre le S en droit, ajouter une ombre ou un contour, mettre plusieurs couleurs vives, poser le logo `couleur` sur la terre cuite (utiliser `ecru`).

## Dans le site et les e-mails

- **Composant** `apps/storefront/src/components/logo.tsx` (`Logo`, `Monogram`) ; tracés dans `logo-paths.ts`. **Icône d'onglet** : `app/icon.tsx`. **Image de partage** : `app/opengraph-image.tsx`.
- **E-mails** : les messageries ne lisent pas le SVG et bloquent souvent les images. Tant qu'aucune adresse publique n'est configurée, l'en-tête affiche SILAZ en capitales serif espacées. Une fois le site en ligne, poser dans l'admin, sur le canal de vente SILAZ, la métadonnée `brand_logo_url` = `https://<domaine>/brand/silaz-logo-email.png` : le logo image s'affiche alors, avec SILAZ en texte de remplacement.

## Régénérer les fichiers

Scripts dans `docs/brand/generer/` (Node.js). Ils demandent `opentype.js` et `@fontsource/cormorant-garamond`, installés dans un dossier à part :

```
mkdir /tmp/silaz-logo && cd /tmp/silaz-logo && npm init -y && npm install opentype.js@1.3.4 @fontsource/cormorant-garamond@5.2.8
node docs/brand/generer/build-logo.cjs /tmp/silaz-logo /tmp/silaz-logo
node docs/brand/generer/compose.cjs /tmp/silaz-logo/glyphs.json apps/storefront/public/brand apps/storefront/src/components/logo-paths.ts
```
