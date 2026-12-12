// Identité de la boutique SILAZ, maison de naissance (cadeaux brodés au prénom). La clé publique
// (NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY) choisit le canal de vente Medusa, donc les produits.
// Identité légale (GPSR, REP, contact) : variables d'environnement, à compléter avant le lancement.

export type Rayon = { label: string }

const env = (k: string | undefined, d: string) => (k && k.trim() ? k.trim() : d)
const TODO = "[à compléter avant le lancement]"

export const BRAND = {
  name: "SILAZ", // nom retenu le 12/12/2026 ; dépôt INPI / EUIPO à faire avant tout achat de domaine
  tagline: "Maison de naissance, cadeaux brodés au prénom",
  description: "SILAZ, maison de naissance : la cape de bain et le pochon de crèche brodés au prénom de l'enfant, fabriqués à la commande. Livraison en France, offerte dès 70 €.",
  freeShippingFrom: 70, // € TTC, identique au tarif de livraison du canal dans Medusa
  rayons: { "cadeaux-naissance": { label: "Cadeaux de naissance" } } as Record<string, Rayon>,
  categoryLabel: { "coffrets-naissance": "Coffrets", "accessoires-personnalises": "Accessoires" } as Record<string, string>,
  marquee: ["Brodé à son prénom", "Réalisé rien que pour lui ou pour elle", "Livraison offerte dès 70 €", "Sans cordon, pensé pour les tout-petits", "Paiement sécurisé"],
  og: { background: "#f6f1e7", text: "#3b2a22", accent: "#9a4a2c" },
  legal: {
    contactEmail: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL, TODO),
    gpsrResponsible: env(process.env.NEXT_PUBLIC_GPSR_RESPONSIBLE, TODO), // personne responsable dans l'UE (règlement (UE) 2023/988)
    repIds: [ // identifiants uniques des filières REP
      { label: "Emballages", value: env(process.env.NEXT_PUBLIC_REP_EMBALLAGES, TODO) },
      { label: "Textiles et linge de maison", value: env(process.env.NEXT_PUBLIC_REP_TEXTILE, TODO) },
    ],
  },
}
