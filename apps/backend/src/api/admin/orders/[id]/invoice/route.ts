import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { invoiceFilename, invoicePdf } from "../../../../../lib/invoice-issue"

// Admin : facture PDF de la commande (émise à la volée si elle ne l'a pas encore été). ?download=1 pour
// l'enregistrer, sinon affichage dans le navigateur.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { inv, pdf } = await invoicePdf(req.scope, req.params.id)
  res.setHeader("Content-Type", "application/pdf")
  res.setHeader("Content-Disposition", `${req.query.download ? "attachment" : "inline"}; filename="${invoiceFilename(inv)}"`)
  res.setHeader("Cache-Control", "private, no-store")
  res.send(pdf)
}
