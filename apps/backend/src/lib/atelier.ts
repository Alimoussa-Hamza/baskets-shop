// Documents de l'atelier : export CSV (tableur) et fiches imprimables, une par commande fournisseur.
// Fonctions pures : la route /admin/supplier-orders/atelier leur passe des lignes déjà mises en forme.

export type AtelierLine = {
  quantity: number; title: string; color: string | null; sku: string | null
  child_first_name: string | null; motif: string | null; font_style: string | null; gift_note: string | null
}

export type AtelierSheet = {
  reference: string; orderDisplayId: number | null; createdAt: Date; status: string; supplier: string
  shipTo: string[]; lines: AtelierLine[]
}

const CSV_HEADER = ["Commande", "Référence atelier", "Date", "Statut", "Atelier", "Quantité", "Article", "Couleur", "Réf.", "Prénom", "Motif", "Police", "Message carte", "Livraison"]

// Séparateur « ; » et BOM UTF-8 : ouverture directe dans Excel en français, accents conservés.
// Une cellule qui commence par = + - @ est neutralisée (injection de formule dans le tableur).
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

const day = (d: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeZone: "Europe/Paris" }).format(d)

export function atelierCsv(sheets: AtelierSheet[]): string {
  const rows = sheets.flatMap((s) => s.lines.map((l) => [
    s.orderDisplayId ?? "", s.reference, day(s.createdAt), s.status, s.supplier, l.quantity, l.title, l.color, l.sku,
    l.child_first_name, l.motif, l.font_style, l.gift_note, s.shipTo.join(", "),
  ]))
  return "﻿" + [CSV_HEADER, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n"
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

/** Une page A4 par commande : le prénom en très grand, tel que saisi (accents et tirets conservés) ;
 * les articles standard de la même commande en simple ligne, à ajouter au colis. */
export function atelierHtml(sheets: AtelierSheet[], shop: string): string {
  const pages = sheets.map((s) => `<section class="sheet">
<header><div><strong>${esc(shop)}</strong> · Fiche atelier</div><div>Commande n° ${esc(s.orderDisplayId ?? "?")} · ${esc(s.reference)} · ${esc(day(s.createdAt))}</div></header>
${s.lines.filter((l) => !l.child_first_name && !l.gift_note).map((l) => `<p class="plain">${esc(l.quantity)} × ${esc(l.title)}${l.color ? ` (${esc(l.color)})` : ""} · réf. ${esc(l.sku ?? "—")} · <em>article standard, sans personnalisation</em></p>`).join("")}
${s.lines.filter((l) => l.child_first_name || l.gift_note).map((l) => `<article>
<div class="name">${l.child_first_name ? esc(l.child_first_name) : "<em>Carte message</em>"}</div>
<table>
<tr><th>Article</th><td>${esc(l.quantity)} × ${esc(l.title)}</td></tr>
<tr><th>Couleur</th><td>${esc(l.color ?? "—")}</td></tr>
<tr><th>Motif</th><td>${esc(l.motif ?? "—")}</td></tr>
<tr><th>Police</th><td>${esc(l.font_style ?? "—")}</td></tr>
<tr><th>Carte message</th><td>${l.gift_note ? `« ${esc(l.gift_note)} »` : "—"}</td></tr>
<tr><th>Réf.</th><td>${esc(l.sku ?? "—")}</td></tr>
</table>
<p class="check">☐ ${l.child_first_name ? "Orthographe vérifiée lettre par lettre" : "Message vérifié mot par mot"} &nbsp; ☐ Couleur conforme &nbsp; ☐ Sans cordon coulissant</p>
</article>`).join("")}
<footer><strong>Livraison :</strong> ${s.shipTo.map(esc).join(", ")}<br>Ni facture ni prix dans le colis.</footer>
</section>`).join("")
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Fiches atelier</title>
<style>
body{font-family:Arial,sans-serif;color:#111;margin:0}
.sheet{padding:24px 32px;page-break-after:always;max-width:780px;margin:auto}
header{display:flex;justify-content:space-between;gap:16px;font-size:13px;border-bottom:2px solid #111;padding-bottom:8px}
article{border:1px solid #bbb;border-radius:8px;padding:16px;margin:16px 0;break-inside:avoid}
.name{font-size:56px;font-weight:700;letter-spacing:.02em;margin-bottom:12px;word-break:break-word}
th{text-align:left;color:#555;font-weight:normal;padding:3px 16px 3px 0}td{padding:3px 0}
.check{font-size:13px;margin:12px 0 0}.plain{font-size:14px;margin:16px 0;padding:8px 12px;background:#f3f3f3;border-radius:6px}footer{font-size:13px;border-top:1px solid #bbb;padding-top:8px}
@media print{.noprint{display:none}}
</style></head><body>
<p class="noprint" style="text-align:center;padding:12px"><button onclick="print()">Imprimer</button></p>
${pages || "<p style='padding:24px'>Aucune commande.</p>"}</body></html>`
}
