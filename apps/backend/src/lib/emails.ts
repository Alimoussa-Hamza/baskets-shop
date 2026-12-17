// Modèles d'e-mails transactionnels. Texte brut + HTML simple (sans image externe ni pixel de suivi :
// aucun traceur dans les e-mails transactionnels).
import { describePersonalization } from "./personalization"
import type { LinePersonalizationSnapshot } from "./supplier-lines"

export type Mail = { subject: string; html: string; text: string }

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
export const eur = (n: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n)
const paris = (d: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "medium", timeZone: "Europe/Paris" }).format(d)

// Marque affichée dans les e-mails : celle du canal de vente de la commande (metadata.brand_name, brand_color,
// brand_logo_url et legal_line du canal, modifiables dans l'admin), à défaut SHOP_NAME / SHOP_LEGAL_LINE, puis SILAZ.
export type Shop = { name: string; legal: string; color: string; logoUrl: string | null; siteUrl: string | null }
function siteUrlOf(v: unknown): string | null {
  const s = typeof v === "string" ? v.trim().replace(/\/+$/, "") : ""
  return /^https?:\/\/[^\s"<>]+$/i.test(s) ? s : null
}
const str = (v: unknown, d: string) => (typeof v === "string" && v.trim() ? v.trim() : d)
// Identité légale de l'éditeur : à compléter une fois le statut et l'immatriculation connus.
const DEFAULT_SHOP: Shop = {
  name: str(process.env.SHOP_NAME, "SILAZ"),
  legal: str(process.env.SHOP_LEGAL_LINE, "[Raison sociale, SIRET et adresse à compléter avant le lancement]"),
  color: "#3b2a22",
  logoUrl: null,
  // Adresse publique de la boutique, pour les liens des e-mails : 1re adresse de STOREFRONT_URL
  siteUrl: siteUrlOf((process.env.STOREFRONT_URL ?? "").split(",")[0]),
}
export function shopOf(channel?: { metadata?: Record<string, unknown> | null } | null): Shop {
  const m = channel?.metadata ?? {}
  return {
    name: str(m.brand_name, DEFAULT_SHOP.name), legal: str(m.legal_line, DEFAULT_SHOP.legal),
    color: /^#[0-9a-f]{6}$/i.test(String(m.brand_color ?? "")) ? String(m.brand_color) : DEFAULT_SHOP.color,
    // Image du logo : seulement une adresse https publique (une image locale n'arriverait jamais chez le client)
    logoUrl: /^https:\/\/[^\s"<>]+\.png$/i.test(String(m.brand_logo_url ?? "")) ? String(m.brand_logo_url) : null,
    siteUrl: siteUrlOf(m.site_url) ?? DEFAULT_SHOP.siteUrl,
  }
}

// Lien « Suivre ma commande » (page /suivi, n° prérempli ; l'e-mail reste à saisir : il ne circule pas dans l'URL)
export const trackUrl = (shop: Shop, displayId: number) => (shop.siteUrl ? `${shop.siteUrl}/suivi?commande=${displayId}` : null)
const trackButton = (shop: Shop, displayId: number) => {
  const url = trackUrl(shop, displayId)
  return url ? `<p style="margin:24px 0"><a href="${esc(url)}" style="display:inline-block;background:${shop.color};color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">Suivre ma commande</a></p>` : ""
}
const trackText = (shop: Shop, displayId: number) => {
  const url = trackUrl(shop, displayId)
  return url ? [`Suivre ma commande : ${url}`, ``] : []
}

// En-tête d'e-mail : le logo en PNG s'il est hébergé (brand_logo_url ; le SVG n'est pas lu par les messageries),
// avec le nom en texte alternatif ; sinon le mot-symbole en capitales serif espacées, à l'image du logo.
const wrap = (title: string, body: string, shop: Shop = DEFAULT_SHOP) => `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#111;max-width:560px;margin:auto;padding:16px">
${shop.logoUrl
  ? `<p style="margin:0 0 20px;padding-bottom:12px;border-bottom:1px solid #e6dccb"><img src="${esc(shop.logoUrl)}" alt="${esc(shop.name)}" height="44" style="display:block;height:44px;width:auto;border:0"></p>`
  : `<p style="margin:0 0 20px;padding-bottom:12px;border-bottom:1px solid #e6dccb;font-family:'Cormorant Garamond',Garamond,Georgia,'Times New Roman',serif;font-size:24px;letter-spacing:0.32em;color:${shop.color}">${esc(shop.name.toUpperCase())}</p>`}
<h1 style="font-size:20px">${esc(title)}</h1>${body}
<hr style="border:none;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#555">${esc(shop.name)} · ${esc(shop.legal)}</p></body></html>`

// Rétractation : rappel adapté au contenu de la commande (articles personnalisés exclus, L221-28, 3°)
const WITHDRAWAL_ALL = "Droit de rétractation : vous disposez de 14 jours à compter de la réception pour renoncer à votre achat, depuis la page « Renoncer au contrat ici » du site, sans compte."
const WITHDRAWAL_SOME = "Droit de rétractation : 14 jours à compter de la réception pour les articles non personnalisés, depuis la page « Renoncer au contrat ici » du site. Les articles personnalisés ne peuvent pas faire l'objet d'une rétractation (article L221-28, 3° du Code de la consommation) ; un défaut ou une erreur de notre part reste couvert par la garantie légale de conformité."
const WITHDRAWAL_NONE = "Vos articles étant personnalisés, ils ne peuvent pas faire l'objet d'une rétractation (article L221-28, 3° du Code de la consommation). Un défaut ou une erreur de notre part reste couvert par la garantie légale de conformité : contactez-nous."
const withdrawalNotice = (items: { personalization?: string | null }[]) => {
  const n = items.filter((i) => i.personalization).length
  return n === 0 ? WITHDRAWAL_ALL : n === items.length ? WITHDRAWAL_NONE : WITHDRAWAL_SOME
}

export type WithdrawalAckData = {
  reference: string; orderDisplayId: number; acknowledgedAt: Date; scope: "full" | "partial"; itemTitles: string[]
  shop?: Shop
}

/** Accusé de réception de rétractation : support durable avec date et heure (service-public F23455). */
export function withdrawalAck(d: WithdrawalAckData): Mail {
  const when = paris(d.acknowledgedAt)
  const items = d.itemTitles.length ? d.itemTitles : ["Tous les articles de la commande"]
  const subject = `Accusé de réception de votre rétractation – commande n° ${d.orderDisplayId}`
  const text = [
    `Nous accusons réception de votre demande de rétractation.`, ``,
    `Date et heure de réception : ${when} (heure de Paris)`, `Référence : ${d.reference}`, `Commande n° ${d.orderDisplayId}`,
    `Articles concernés :`, ...items.map((i) => `- ${i}`), ``,
    `Conservez cet e-mail. Nous reviendrons vers vous pour les modalités de retour et de remboursement.`,
  ].join("\n")
  const html = wrap("Accusé de réception de votre rétractation", `
<p>Nous accusons réception de votre demande de rétractation.</p>
<table style="border-collapse:collapse;font-size:14px"><tr><td style="padding:4px 12px 4px 0;color:#555">Date et heure</td><td><strong>${esc(when)}</strong> (heure de Paris)</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#555">Référence</td><td>${esc(d.reference)}</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#555">Commande</td><td>n° ${esc(d.orderDisplayId)}</td></tr></table>
<p>Articles concernés :</p><ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
<p>Conservez cet e-mail. Nous reviendrons vers vous pour les modalités de retour et de remboursement.</p>`, d.shop)
  return { subject, html, text }
}

export type PurchaseOrderData = {
  reference: string; orderDisplayId: number
  lines: { title: string; variant: string | null; sku: string | null; quantity: number; personalization?: LinePersonalizationSnapshot | null }[]
  address: { name: string; lines: string[]; phone?: string | null }
  shop?: Shop
}

/** Bon de commande dropshipping envoyé au fournisseur (expédition directe au client, sans facture ni prix dans le colis). */
export function purchaseOrder(d: PurchaseOrderData): Mail {
  const subject = `Bon de commande ${d.reference} – expédition directe au client`
  const custom = (l: PurchaseOrderData["lines"][number]) => (l.personalization ? describePersonalization({ personalized: true, ...l.personalization }) : null)
  const rows = d.lines.map((l) => `${l.quantity} × ${l.title}${l.variant ? ` (${l.variant})` : ""}${l.sku ? ` – réf. ${l.sku}` : ""}${custom(l) ? `\n    ${custom(l)}` : ""}`)
  const hasCustom = d.lines.some((l) => l.personalization)
  const addr = [d.address.name, ...d.address.lines, d.address.phone ? `Tél. ${d.address.phone}` : ""].filter(Boolean)
  const text = [
    `Bonjour,`, ``, `Merci d'expédier la commande suivante directement au client.`, ``,
    `Notre référence : ${d.reference} (commande boutique n° ${d.orderDisplayId})`, ``, ...rows, ``,
    ...(hasCustom ? [`Personnalisation : merci de respecter exactement l'orthographe, les accents et les traits d'union indiqués.`, ``] : []),
    `Adresse de livraison :`, ...addr, ``,
    `Merci de ne joindre ni facture ni prix dans le colis, et de nous répondre avec le numéro de suivi et le transporteur dès l'expédition.`,
  ].join("\n")
  const html = wrap(subject, `
<p>Bonjour,</p><p>Merci d'expédier la commande suivante <strong>directement au client</strong>.</p>
<p>Notre référence : <strong>${esc(d.reference)}</strong> (commande boutique n° ${esc(d.orderDisplayId)})</p>
<table style="border-collapse:collapse;font-size:14px">${d.lines.map((l) => `<tr><td style="padding:4px 12px 4px 0;vertical-align:top">${esc(l.quantity)} ×</td><td style="padding:4px 12px 4px 0">${esc(l.title)}${l.variant ? ` (${esc(l.variant)})` : ""}${custom(l) ? `<br><strong>${esc(custom(l))}</strong>` : ""}</td><td style="color:#555;vertical-align:top">${l.sku ? `réf. ${esc(l.sku)}` : ""}</td></tr>`).join("")}</table>
${hasCustom ? `<p><strong>Personnalisation :</strong> merci de respecter exactement l'orthographe, les accents et les traits d'union indiqués.</p>` : ""}
<p>Adresse de livraison :<br>${addr.map(esc).join("<br>")}</p>
<p>Merci de ne joindre ni facture ni prix dans le colis, et de nous répondre avec le numéro de suivi et le transporteur dès l'expédition.</p>`, d.shop)
  return { subject, html, text }
}

export type ShipmentData = { orderDisplayId: number; carrier?: string | null; trackingNumber: string; items: { text: string; personalization?: string | null }[]; shop?: Shop }

export function shipmentNotice(d: ShipmentData): Mail {
  const subject = `Votre commande n° ${d.orderDisplayId} est en route`
  const via = d.carrier ? ` avec ${d.carrier}` : ""
  const notice = withdrawalNotice(d.items)
  const text = [
    `Bonne nouvelle : votre colis est parti${via}.`, ``, `Numéro de suivi : ${d.trackingNumber}`, ``, ...trackText(d.shop ?? DEFAULT_SHOP, d.orderDisplayId),
    `Contenu du colis :`, ...d.items.map((i) => `- ${i.text}${i.personalization ? ` (${i.personalization})` : ""}`), ``, notice,
  ].join("\n")
  const html = wrap(`Votre commande n° ${d.orderDisplayId} est en route`, `
<p>Bonne nouvelle : votre colis est parti${esc(via)}.</p>
<p>Numéro de suivi : <strong>${esc(d.trackingNumber)}</strong></p>${trackButton(d.shop ?? DEFAULT_SHOP, d.orderDisplayId)}
<p>Contenu du colis :</p><ul>${d.items.map((i) => `<li>${esc(i.text)}${i.personalization ? `<br><span style="color:#555">${esc(i.personalization)}</span>` : ""}</li>`).join("")}</ul>
<p style="font-size:13px">${esc(notice)}</p>`, d.shop)
  return { subject, html, text }
}

export type OrderMailData = {
  displayId: number; items: { title: string; variant?: string | null; quantity: number; total: number; personalization?: string | null }[]
  shippingName?: string; shippingTotal: number; taxTotal: number; total: number
  address?: string
  shop?: Shop
}

export function orderConfirmation(d: OrderMailData): Mail {
  const subject = `Confirmation de votre commande n° ${d.displayId}`
  const lines = d.items.map((i) => `${i.quantity} × ${i.title}${i.variant ? ` (${i.variant})` : ""} – ${eur(i.total)}${i.personalization ? `\n    ${i.personalization}` : ""}`)
  const notice = withdrawalNotice(d.items)
  const text = [
    `Merci pour votre commande n° ${d.displayId}.`, ``, ...lines,
    `${d.shippingName ?? "Livraison"} : ${eur(d.shippingTotal)}`,
    `Total TTC : ${eur(d.total)} (dont TVA ${eur(d.taxTotal)})`, ``,
    d.address ? `Adresse de livraison : ${d.address}` : ``, ``, ...trackText(d.shop ?? DEFAULT_SHOP, d.displayId), notice,
  ].join("\n")
  const html = wrap(`Merci pour votre commande n° ${d.displayId}`, `
<ul>${d.items.map((i) => `<li>${esc(i.quantity)} × ${esc(i.title)}${i.variant ? ` (${esc(i.variant)})` : ""} – ${esc(eur(i.total))}${i.personalization ? `<br><span style="color:#555">${esc(i.personalization)}</span>` : ""}</li>`).join("")}</ul>
<p>${esc(d.shippingName ?? "Livraison")} : ${esc(eur(d.shippingTotal))}<br><strong>Total TTC : ${esc(eur(d.total))}</strong> (dont TVA ${esc(eur(d.taxTotal))})</p>
${d.address ? `<p>Adresse de livraison : ${esc(d.address)}</p>` : ""}
${trackButton(d.shop ?? DEFAULT_SHOP, d.displayId)}
<p style="font-size:13px">${esc(notice)}</p>`, d.shop)
  return { subject, html, text }
}
