// Factures (SLZ-5). Fonctions pures : numérotation, instantané figé de la facture, rendu PDF.
// Une facture émise ne change plus : l'instantané (vendeur, client, lignes, totaux) est enregistré à l'émission
// dans le module invoice ; le PDF est toujours regénéré à partir de cet instantané.
import PDFDocument from "pdfkit"
import { describePersonalization } from "./personalization"

// ---------- Numérotation : SZ-2026-000001, chronologique et sans trou, remise à 1 chaque année
export const INVOICE_PREFIX = "SZ"
export const invoiceNumber = (year: number, seq: number) => `${INVOICE_PREFIX}-${year}-${String(seq).padStart(6, "0")}`
export const parisYear = (d: Date) => Number(new Intl.DateTimeFormat("fr-FR", { year: "numeric", timeZone: "Europe/Paris" }).format(d))

// ---------- Vendeur : variables d'environnement, figées dans chaque facture à son émission
export type Seller = { name: string; address: string[]; siret: string; vat: { mode: "franchise" } | { mode: "assujetti"; number: string } | { mode: "inconnu" } }
const TODO = "[à compléter]"
export function sellerFromEnv(env: Record<string, string | undefined> = process.env): Seller {
  const vat = (env.INVOICE_SELLER_VAT ?? "").trim()
  return {
    name: env.INVOICE_SELLER_NAME?.trim() || TODO,
    address: (env.INVOICE_SELLER_ADDRESS ?? "").split("|").map((l) => l.trim()).filter(Boolean).concat(env.INVOICE_SELLER_ADDRESS?.trim() ? [] : [TODO]),
    siret: env.INVOICE_SELLER_SIRET?.trim() || TODO,
    vat: /^franchise$/i.test(vat) ? { mode: "franchise" } : /^FR[0-9A-Z]{2}\d{9}$/.test(vat.replace(/\s/g, "")) ? { mode: "assujetti", number: vat.replace(/\s/g, "") } : { mode: "inconnu" },
  }
}

// ---------- Instantané de la facture
export type InvoiceLine = { description: string; detail: string | null; sku: string | null; quantity: number; unitPrice: number; discount: number; total: number; rate: number }
export type InvoiceData = {
  number: string; issuedAt: string; orderDisplayId: number; orderDate: string; currency: string
  seller: Seller
  buyer: { name: string; address: string[] }
  lines: InvoiceLine[]
  vat: { rate: number; base: number; amount: number }[] // par taux : base HT, montant de TVA
  totals: { ht: number; vat: number; ttc: number; discount: number }
}

export type InvoiceOrder = {
  display_id: number | string; created_at: Date | string; currency_code: string; total: number; discount_total?: number | null
  items: { title: string; variant_title?: string | null; variant_sku?: string | null; quantity: number; unit_price: number; total: number; discount_total?: number | null; metadata?: Record<string, unknown> | null; tax_lines?: { rate: number }[] | null }[]
  shipping_methods?: { name: string; amount: number; total: number; tax_lines?: { rate: number }[] | null }[] | null
  billing_address?: Addr | null; shipping_address?: Addr | null
}
type Addr = { first_name?: string | null; last_name?: string | null; company?: string | null; address_1?: string | null; address_2?: string | null; postal_code?: string | null; city?: string | null; country_code?: string | null }

const cents = (n: number) => Math.round(n * 100) / 100
const COUNTRIES: Record<string, string> = { fr: "France", be: "Belgique", lu: "Luxembourg", mc: "Monaco" }

export function buildInvoice(o: InvoiceOrder, seller: Seller, number: string, issuedAt: Date): InvoiceData {
  const a = o.billing_address ?? o.shipping_address ?? {}
  const rateOf = (t?: { rate: number }[] | null) => Number(t?.[0]?.rate ?? 0)
  const lines: InvoiceLine[] = o.items.map((i) => ({
    description: `${i.title}${i.variant_title && i.variant_title !== "Unique" ? ` (${i.variant_title})` : ""}`,
    detail: describePersonalization(i.metadata ?? null),
    sku: i.variant_sku ?? null,
    quantity: Number(i.quantity), unitPrice: cents(Number(i.unit_price)), discount: cents(Number(i.discount_total ?? 0)),
    total: cents(Number(i.total)), rate: rateOf(i.tax_lines),
  }))
  for (const s of o.shipping_methods ?? []) {
    lines.push({ description: s.name, detail: null, sku: null, quantity: 1, unitPrice: cents(Number(s.amount)), discount: cents(Number(s.amount) - Number(s.total)), total: cents(Number(s.total)), rate: rateOf(s.tax_lines) })
  }
  // TVA par taux, calculée sur les totaux TTC arrondis des lignes : la facture retombe toujours sur le total payé
  const byRate = new Map<number, number>()
  for (const l of lines) byRate.set(l.rate, cents((byRate.get(l.rate) ?? 0) + l.total))
  const vat = [...byRate].filter(([rate]) => rate > 0).map(([rate, ttc]) => {
    const amount = cents((ttc * rate) / (100 + rate))
    return { rate, base: cents(ttc - amount), amount }
  })
  const ttc = cents(lines.reduce((s, l) => s + l.total, 0))
  const vatTotal = cents(vat.reduce((s, v) => s + v.amount, 0))
  return {
    number, issuedAt: issuedAt.toISOString(), orderDisplayId: Number(o.display_id), orderDate: new Date(o.created_at).toISOString(), currency: o.currency_code,
    seller,
    buyer: {
      name: [a.first_name, a.last_name].filter(Boolean).join(" ") || "Client",
      address: [a.company, a.address_1, a.address_2, [a.postal_code, a.city].filter(Boolean).join(" "), COUNTRIES[a.country_code ?? ""] ?? a.country_code?.toUpperCase()].filter((x): x is string => !!x && !!x.trim()),
    },
    lines, vat,
    totals: { ht: cents(ttc - vatTotal), vat: vatTotal, ttc, discount: cents(lines.reduce((s, l) => s + l.discount, 0)) },
  }
}

// ---------- Rendu PDF (A4, polices standard du PDF : aucun fichier de police à embarquer)
// Les polices standard couvrent le jeu WinAnsi (français complet, €, œ) ; un autre caractère est remplacé par sa
// lettre de base (ł → l) plutôt que de s'afficher en signe illisible.
const WINANSI = new Set([..."€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ"].map((c) => c.codePointAt(0)!))
// Lettres sans décomposition Unicode, fréquentes dans les noms européens
const TRANSLIT: Record<string, string> = { Ł: "L", ł: "l", Đ: "D", đ: "d", ı: "i", Ħ: "H", ħ: "h" }
export function pdfText(s: string): string {
  return [...s.normalize("NFC").replace(/[\u202f\u00a0]/g, " ")].map((c) => {
    const cp = c.codePointAt(0)!
    if ((cp >= 0x20 && cp <= 0x7e) || (cp >= 0xa0 && cp <= 0xff) || WINANSI.has(cp)) return c
    if (TRANSLIT[c]) return TRANSLIT[c]
    const base = c.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    return [...base].every((b) => b.codePointAt(0)! < 0x7f) && base ? base : "?"
  }).join("")
}
const money = (n: number) => pdfText(new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n))
const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date(iso))

const INK = "#3b2a22", MUTED = "#6e5b4f", LINE = "#e6dccb"

export function vatMention(s: Seller): string | null {
  if (s.vat.mode === "franchise") return "TVA non applicable, art. 293 B du CGI"
  if (s.vat.mode === "inconnu") return "[Régime de TVA à compléter : n° de TVA intracommunautaire ou franchise en base]"
  return null
}

export function renderInvoicePdf(inv: InvoiceData, opts: { compress?: boolean } = {}): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 50, compress: opts.compress ?? true, info: { Title: `Facture ${inv.number}`, Author: pdfText(inv.seller.name) } })
  const chunks: Buffer[] = []
  doc.on("data", (c: Buffer) => chunks.push(c))
  const done = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))))
  const t = (s: string) => pdfText(s)
  const W = doc.page.width - 100, X = 50

  // En-tête : marque à gauche, titre et numéro à droite
  doc.font("Times-Roman").fontSize(22).fillColor(INK).text("S I L A Z", X, 50, { characterSpacing: 2 })
  doc.font("Helvetica-Bold").fontSize(18).text("FACTURE", X, 50, { width: W, align: "right" })
  doc.font("Helvetica").fontSize(10).fillColor(MUTED)
    .text(t(`N° ${inv.number}`), X, 74, { width: W, align: "right" })
    .text(t(`Date : ${day(inv.issuedAt)}`), { width: W, align: "right" })

  // Vendeur et client
  const top = 120
  doc.fillColor(MUTED).fontSize(9).text("VENDEUR", X, top)
  doc.fillColor(INK).fontSize(10).font("Helvetica-Bold").text(t(inv.seller.name), X, top + 14, { width: W / 2 - 10 })
  doc.font("Helvetica")
  for (const l of inv.seller.address) doc.text(t(l), { width: W / 2 - 10 })
  doc.text(t(`SIRET : ${inv.seller.siret}`))
  if (inv.seller.vat.mode === "assujetti") doc.text(t(`TVA intracommunautaire : ${inv.seller.vat.number}`))
  doc.fillColor(MUTED).fontSize(9).text("CLIENT", X + W / 2 + 10, top)
  doc.fillColor(INK).fontSize(10).font("Helvetica-Bold").text(t(inv.buyer.name), X + W / 2 + 10, top + 14, { width: W / 2 - 10 })
  doc.font("Helvetica")
  for (const l of inv.buyer.address) doc.text(t(l), { width: W / 2 - 10 })

  let y = Math.max(doc.y, top + 90) + 20
  doc.fillColor(MUTED).fontSize(9).text(t(`Commande n° ${inv.orderDisplayId} du ${day(inv.orderDate)}, réglée en ligne à la commande.`), X, y, { width: W })
  y = doc.y + 14

  // Tableau des lignes
  const cols = [{ k: "Désignation", w: W - 300, a: "left" }, { k: "Qté", w: 40, a: "right" }, { k: "Prix unit. TTC", w: 85, a: "right" }, { k: "Remise", w: 70, a: "right" }, { k: "Total TTC", w: 105, a: "right" }] as const
  // Écrit une ligne du tableau et renvoie le bas de sa cellule la plus haute (désignation sur 2 lignes, etc.)
  const row = (vals: string[], yy: number, opts: { bold?: boolean; color?: string } = {}) => {
    let x = X, bottom = yy
    doc.font(opts.bold ? "Helvetica-Bold" : "Helvetica").fontSize(9.5).fillColor(opts.color ?? INK)
    cols.forEach((c, i) => {
      const width = c.w - (i === 0 ? 10 : 0)
      doc.text(t(vals[i]), x, yy, { width, align: c.a })
      bottom = Math.max(bottom, yy + doc.heightOfString(t(vals[i]), { width }))
      x += c.w
    })
    return bottom
  }
  row(cols.map((c) => c.k), y, { bold: true, color: MUTED })
  y += 16
  doc.moveTo(X, y).lineTo(X + W, y).strokeColor(LINE).lineWidth(1).stroke()
  y += 8
  for (const l of inv.lines) {
    if (y > doc.page.height - 200) { doc.addPage(); y = 50 }
    y = row([l.description, String(l.quantity), money(l.unitPrice), l.discount ? `- ${money(l.discount)}` : "", money(l.total)], y)
    if (l.detail) {
      doc.font("Helvetica").fontSize(8.5).fillColor(MUTED).text(t(l.detail), X, y + 2, { width: cols[0].w + cols[1].w - 10 })
      y = doc.y
    }
    y += 8
    doc.moveTo(X, y - 4).lineTo(X + W, y - 4).strokeColor(LINE).lineWidth(0.5).stroke()
  }

  // Totaux
  y += 8
  const tot = (label: string, value: string, bold = false) => {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 11 : 10).fillColor(INK)
    doc.text(t(label), X + W - 260, y, { width: 150, align: "right" })
    doc.text(t(value), X + W - 105, y, { width: 105, align: "right" })
    y += bold ? 18 : 15
  }
  if (inv.seller.vat.mode !== "franchise") {
    tot("Total HT", money(inv.totals.ht))
    for (const v of inv.vat) tot(`TVA ${String(v.rate).replace(".", ",")} % (base ${money(v.base)})`, money(v.amount))
  }
  tot("Total TTC payé", money(inv.totals.ttc), true)
  if (inv.totals.discount) { doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(t(`Dont remises : ${money(inv.totals.discount)}`), X + W - 260, y, { width: 255, align: "right" }); y += 14 }

  // Mentions
  y += 16
  doc.font("Helvetica").fontSize(8.5).fillColor(MUTED)
  const notes = [vatMention(inv.seller), "Facture acquittée : paiement reçu en ligne lors de la commande."].filter((x): x is string => !!x)
  for (const n of notes) { doc.text(t(n), X, y, { width: W }); y = doc.y + 4 }
  doc.end()
  return done
}
