// Textes éditoriaux des rayons et catégories : jamais copiés d'un fournisseur ; une introduction unique par page.
import { BRAND } from "./brand"

export const CATEGORY_INTRO: Record<string, string> = {
  "cadeaux-naissance/coffrets-naissance": "Le Duo Crèche & Bain, c'est le cadeau qui accompagne les premiers mois : la cape à capuche pour l'envelopper tout chaud après le bain, le pochon assorti pour ses petites affaires de crèche. Les deux sont brodés au même prénom, dans l'une de nos quatre couleurs douces, avec un petit motif (ourson, arc-en-ciel, étoile) ou le prénom seul. L'aperçu vous montre le rendu avant de commander ; l'atelier ajuste ensuite la mise en place de la broderie.",
  "cadeaux-naissance/accessoires-personnalises": "Les petits compagnons du coffret : un pochon de plus pour le doudou ou les rechanges, brodé au même prénom ou à celui d'un frère ou d'une sœur, une carte pour glisser quelques mots de vous, et des lingettes lavables assorties à la cape.",
}
export const GENRE_INTRO: Record<string, string> = {
  "cadeaux-naissance": "Chez SILAZ, chaque pièce est brodée à son prénom et réalisée rien que pour lui ou pour elle. Le coffret Duo réunit une cape de bain à capuche, douce et enveloppante, et son pochon assorti pour la crèche : le cadeau de naissance que l'on offre avec fierté, et que les parents gardent longtemps. Choisissez sa couleur, écrivez son prénom et regardez-le se broder dans l'aperçu. Pour compléter, un pochon de plus, une carte avec votre mot, ou des lingettes assorties. Brodé à la commande, livré en France.",
}
export const CATEGORY_LABEL: Record<string, string> = BRAND.categoryLabel
