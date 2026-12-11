// Personnalisation (prénom brodé, motif, police, message cadeau) : MÊMES règles que le backend
// (apps/backend/src/lib/personalization.ts), qui reste seul juge. Ici, elles servent à afficher l'erreur
// pendant la saisie, avant tout aller-retour.

export const MOTIFS: Record<string, string> = {
  ourson: "Ourson", "arc-en-ciel": "Arc-en-ciel", etoile: "Étoile", "prenom-seul": "Prénom seul",
}
export const FONTS: Record<string, string> = { douce: "Douce", classique: "Classique" }

export type PersonalizationConfig = {
  name: "required" | "none"
  motifs: string[]
  fonts: string[]
  gift_note: "optional" | "required" | "none"
}
export type Personalization = { child_first_name?: string; motif?: string; font_style?: string; gift_note?: string }

export const NAME_MIN = 2
export const NAME_MAX = 18
export const NOTE_MAX = 140

const L = "A-Za-zÀÂÄÆÇÉÈÊËÎÏÔÖŒÙÛÜŸàâäæçéèêëîïôöœùûüÿ"
const NAME_RE = new RegExp(`^[${L}]+(?:[ -][${L}]+)*$`)
const PICTO = /\p{Extended_Pictographic}/u

export function readConfig(meta: Record<string, unknown> | null | undefined): PersonalizationConfig | null {
  const c = meta?.personalization as Partial<PersonalizationConfig> | undefined
  if (!c || typeof c !== "object") return null
  const list = (v: unknown, known: Record<string, string>) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x in known) : [])
  return {
    name: c.name === "required" ? "required" : "none",
    motifs: list(c.motifs, MOTIFS),
    fonts: list(c.fonts, FONTS),
    gift_note: c.gift_note === "required" || c.gift_note === "optional" ? c.gift_note : "none",
  }
}

/** Message d'erreur du prénom, ou null s'il est valable. */
export function nameError(raw: string): string | null {
  const name = raw.normalize("NFC").trim()
  if (!name) return "Indiquez le prénom à broder."
  const len = [...name].length
  if (len < NAME_MIN || len > NAME_MAX) return `Le prénom doit faire entre ${NAME_MIN} et ${NAME_MAX} caractères.`
  if (!NAME_RE.test(name)) return "Le prénom ne peut contenir que des lettres (accents compris), un tiret ou un espace simple."
  return null
}

export function noteError(raw: string, required: boolean): string | null {
  const note = raw.normalize("NFC").replace(/\s+/g, " ").trim()
  if (!note) return required ? "Écrivez le message de la carte." : null
  if ([...note].length > NOTE_MAX) return `Le message ne peut pas dépasser ${NOTE_MAX} caractères.`
  if (PICTO.test(note)) return "Le message ne peut pas contenir d'emoji."
  if (/[<>]/.test(note)) return "Le message ne peut pas contenir les caractères < ou >."
  return null
}

/** Ce que l'aperçu peut montrer : seulement les caractères brodables (jamais un emoji refusé à l'envoi). */
export const embroiderable = (raw: string) =>
  raw.normalize("NFC").replace(new RegExp(`[^${L} -]`, "g"), "").replace(/([ -])[ -]+/g, "$1").trim().slice(0, NAME_MAX)

export const isPersonalized = (meta: Record<string, unknown> | null | undefined) => meta?.personalized === true

/** Lignes lisibles pour le panier, la commande et la confirmation. */
export function personalizationLines(meta: Record<string, unknown> | null | undefined): string[] {
  if (!isPersonalized(meta)) return []
  const m = meta as Personalization
  return [
    m.child_first_name ? `Prénom : ${m.child_first_name}` : null,
    m.motif || m.font_style ? [m.motif && `Motif ${MOTIFS[m.motif] ?? m.motif}`, m.font_style && `police ${(FONTS[m.font_style] ?? m.font_style).toLowerCase()}`].filter(Boolean).join(", ") : null,
    m.gift_note ? `Carte : « ${m.gift_note} »` : null,
  ].filter((x): x is string => !!x)
}

// Coloris du coffret : teinte du tissu et couleur du fil qui reste lisible dessus
export const FABRIC: Record<string, { fabric: string; shade: string; thread: string }> = {
  "Beige Sable": { fabric: "#e6d9c3", shade: "#d6c6ab", thread: "#3a4a5c" },
  "Vert Sauge": { fabric: "#b3c3aa", shade: "#9fb295", thread: "#2c3e33" },
  "Vieux Rose": { fabric: "#dcb0ab", shade: "#c99993", thread: "#4a2f33" },
  "Bleu Orage": { fabric: "#6e85a1", shade: "#5d7390", thread: "#f4f6f3" },
  "Blanc naturel": { fabric: "#f1efe8", shade: "#e2dfd5", thread: "#3a4a5c" },
}
export const fabricOf = (color?: string | null) => FABRIC[color ?? ""] ?? FABRIC["Beige Sable"]
