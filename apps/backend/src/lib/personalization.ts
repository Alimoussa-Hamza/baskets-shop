// Personnalisation des articles « faits pour vous » (prénom brodé, motif, police, message cadeau).
// Règles appliquées CÔTÉ SERVEUR (route /store/carts/:id/personalized-items) : le site ne fait qu'afficher
// les mêmes messages. Le résultat est enregistré dans les métadonnées de la ligne de panier, puis de commande,
// et suit la commande jusqu'à la fiche atelier.
//
// Un produit est personnalisable s'il porte metadata.personalization :
//   { name: "required" | "none", motifs: ["ourson", …], fonts: ["douce", …], gift_note: "optional" | "required" | "none" }

export const MOTIFS: Record<string, string> = {
  ourson: "Ourson", "arc-en-ciel": "Arc-en-ciel", etoile: "Étoile", "prenom-seul": "Prénom seul",
}
export const FONTS: Record<string, string> = { douce: "Douce (manuscrite)", classique: "Classique" }

export type PersonalizationConfig = {
  name: "required" | "none"
  motifs: string[]
  fonts: string[]
  gift_note: "optional" | "required" | "none"
}

/** Ce qui est enregistré sur la ligne. `personalized` n'est JAMAIS repris de la requête du client. */
export type LinePersonalization = {
  personalized: true
  child_first_name?: string
  motif?: string
  font_style?: string
  gift_note?: string
}

export type PersonalizationInput = { child_first_name?: unknown; motif?: unknown; font_style?: unknown; gift_note?: unknown }

export const NAME_MIN = 2
export const NAME_MAX = 18
export const NOTE_MAX = 140

// Lettres latines et lettres accentuées du français ; tiret ou espace simple entre deux parties (Jean-Baptiste, Anne Sophie)
const L = "A-Za-zÀÂÄÆÇÉÈÊËÎÏÔÖŒÙÛÜŸàâäæçéèêëîïôöœùûüÿ"
const NAME_RE = new RegExp(`^[${L}]+(?:[ -][${L}]+)*$`)
const PICTO = /\p{Extended_Pictographic}/u

/** Lit et vérifie la configuration posée sur le produit ; null = produit non personnalisable. */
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

export function checkName(raw: unknown): { value: string } | { error: string } {
  const name = typeof raw === "string" ? raw.normalize("NFC").trim() : ""
  if (!name) return { error: "Indiquez le prénom à broder." }
  const len = [...name].length
  if (len < NAME_MIN || len > NAME_MAX) return { error: `Le prénom doit faire entre ${NAME_MIN} et ${NAME_MAX} caractères.` }
  if (!NAME_RE.test(name)) return { error: "Le prénom ne peut contenir que des lettres (accents compris), un tiret ou un espace simple." }
  return { value: name }
}

export function checkNote(raw: unknown, required: boolean): { value?: string } | { error: string } {
  // Caractères de contrôle et espaces multiples retirés ; les emojis sont refusés (non brodables / imprimables)
  const note = typeof raw === "string" ? raw.normalize("NFC").replace(/\p{C}+/gu, " ").replace(/\s+/g, " ").trim() : ""
  if (!note) return required ? { error: "Écrivez le message de la carte." } : {}
  if ([...note].length > NOTE_MAX) return { error: `Le message ne peut pas dépasser ${NOTE_MAX} caractères.` }
  if (PICTO.test(note)) return { error: "Le message ne peut pas contenir d'emoji." }
  if (/[<>]/.test(note)) return { error: "Le message ne peut pas contenir les caractères < ou >." }
  return { value: note }
}

/** Valide la saisie du client contre la configuration du produit. Les champs non prévus par le produit sont ignorés. */
export function validatePersonalization(input: PersonalizationInput | null | undefined, config: PersonalizationConfig):
  { ok: true; value: LinePersonalization } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {}
  const value: LinePersonalization = { personalized: true }
  const i = input ?? {}

  if (config.name === "required") {
    const r = checkName(i.child_first_name)
    if ("error" in r) errors.child_first_name = r.error
    else value.child_first_name = r.value
  }
  // Motif et police : un identifiant de la liste du produit ; à défaut, le premier de la liste
  for (const [field, allowed] of [["motif", config.motifs], ["font_style", config.fonts]] as const) {
    if (!allowed.length) continue
    const v = i[field]
    if (v === undefined || v === null || v === "") value[field] = allowed[0]
    else if (typeof v === "string" && allowed.includes(v)) value[field] = v
    else errors[field] = field === "motif" ? "Motif inconnu." : "Police inconnue."
  }
  if (config.gift_note !== "none") {
    const r = checkNote(i.gift_note, config.gift_note === "required")
    if ("error" in r) errors.gift_note = r.error
    else if (r.value) value.gift_note = r.value
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value }
}

/** Article personnalisé : exclu de la rétractation de convenance (C. conso. art. L221-28, 3°). */
export const isPersonalized = (meta: Record<string, unknown> | null | undefined) => meta?.personalized === true

/** Résumé lisible, identique dans le panier, les e-mails, le bon de commande et la fiche atelier. */
export function describePersonalization(meta: Record<string, unknown> | null | undefined): string | null {
  if (!isPersonalized(meta)) return null
  const m = meta as LinePersonalization
  return [
    m.child_first_name ? `Prénom : « ${m.child_first_name} »` : null,
    m.motif ? `motif ${MOTIFS[m.motif] ?? m.motif}` : null,
    m.font_style ? `police ${FONTS[m.font_style] ?? m.font_style}` : null,
    m.gift_note ? `message : « ${m.gift_note} »` : null,
  ].filter(Boolean).join(" · ")
}
