// Marque servie par ce site : un même code pour plusieurs boutiques sur le même backend Medusa.
// SILAZ par défaut. NEXT_PUBLIC_BRAND=sneakr réveille l'ancienne boutique de baskets, en sommeil (voir
// .env.sneakr.example). La clé publique (NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY) choisit le canal de vente, donc les
// produits : marque et clé doivent aller ensemble.
// Identité légale (GPSR, REP, contact) : variables d'environnement, à compléter avant le lancement.

export type Rayon = { label: string; gender?: "female" | "male" }

export type Brand = {
  id: "sneakr" | "silaz"
  name: string
  tagline: string
  description: string
  freeShippingFrom: number // € TTC
  hasSizes: boolean // pointures, guide des tailles, calculateur
  rayons: Record<string, Rayon>
  categoryLabel: Record<string, string>
  marquee: string[]
  og: { background: string; text: string; accent: string; line: string }
  legal: {
    contactEmail: string
    gpsrResponsible: string // personne responsable dans l'UE (règlement (UE) 2023/988)
    repIds: { label: string; value: string }[] // identifiants uniques des filières REP
    personalizedNotice: boolean // exception de rétractation L221-28, 3° à afficher
  }
}

const env = (k: string | undefined, d: string) => (k && k.trim() ? k.trim() : d)
const TODO = "[à compléter avant le lancement]"

// En sommeil depuis le 12/12/2026 (SILAZ est la boutique principale) : gardée pour ses tests et un éventuel retour.
const SNEAKR: Brand = {
  id: "sneakr",
  name: "SNEAKR", // placeholder des maquettes : nom de marque à valider (INPI / EUIPO) avant tout achat de domaine
  tagline: "Baskets réhaussantes pour homme",
  description: "Baskets réhaussantes pour homme : gagnez des centimètres avec une réhausse invisible. Livraison en France, retours sous 14 jours.",
  freeShippingFrom: 150, // seuil des maquettes, décision commerciale à confirmer
  hasSizes: true,
  // Niche unique : baskets réhaussantes pour homme. Les anciens rayons femme/homme sont en brouillon dans l'admin.
  rayons: { "baskets-rehaussantes": { label: "Baskets réhaussantes", gender: "male" } },
  categoryLabel: { basses: "Basses", sport: "Sport", running: "Running", urbaines: "Urbaines", montantes: "Montantes", retro: "Rétro", skate: "Skate" },
  marquee: ["Réhausse invisible", "Livraison offerte dès 150 €", "Retours sous 14 jours", "Guide des tailles en cm", "Paiement sécurisé"],
  og: { background: "#111111", text: "#ffffff", accent: "#1f4fff", line: "Réhausse invisible · Livraison en France · Retours sous 14 jours" },
  legal: { contactEmail: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL, TODO), gpsrResponsible: env(process.env.NEXT_PUBLIC_GPSR_RESPONSIBLE, TODO), repIds: [], personalizedNotice: false },
}

const SILAZ: Brand = {
  id: "silaz",
  name: "SILAZ", // nom retenu le 12/12/2026 ; dépôt INPI / EUIPO à faire avant tout achat de domaine
  tagline: "Maison de naissance, cadeaux brodés au prénom",
  description: "SILAZ, maison de naissance : la cape de bain et le pochon de crèche brodés au prénom de l'enfant, fabriqués à la commande. Livraison en France, offerte dès 70 €.",
  freeShippingFrom: 70,
  hasSizes: false,
  rayons: { "cadeaux-naissance": { label: "Cadeaux de naissance" } },
  categoryLabel: { "coffrets-naissance": "Coffrets", "accessoires-personnalises": "Accessoires" },
  marquee: ["Brodé au prénom", "Fabriqué à la commande", "Livraison offerte dès 70 €", "Sans cordon coulissant", "Paiement sécurisé"],
  og: { background: "#f6f1e7", text: "#3b2a22", accent: "#9a4a2c", line: "Brodé au prénom · Fabriqué à la commande · Livraison en France" },
  legal: {
    contactEmail: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL, TODO),
    gpsrResponsible: env(process.env.NEXT_PUBLIC_GPSR_RESPONSIBLE, TODO),
    repIds: [
      { label: "Emballages", value: env(process.env.NEXT_PUBLIC_REP_EMBALLAGES, TODO) },
      { label: "Textiles et linge de maison", value: env(process.env.NEXT_PUBLIC_REP_TEXTILE, TODO) },
    ],
    personalizedNotice: true,
  },
}

export const BRAND: Brand = process.env.NEXT_PUBLIC_BRAND === "sneakr" ? SNEAKR : SILAZ
