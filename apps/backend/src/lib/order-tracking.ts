// Suivi de commande côté client (page /suivi, sans compte). Fonction pure : la route lui passe la commande
// et ses commandes atelier ; elle renvoie la frise d'étapes, sans aucune donnée d'adresse.
//
// Sources de l'avancement, la plus avancée l'emporte :
// - commandes atelier (module supplier) : placed = en broderie, shipped = expédiée, delivered = livrée ;
// - expéditions Medusa standard (fulfillments), si la boutique expédie depuis l'admin.

export type TrackingSupplierOrder = {
  status: "to_place" | "placed" | "shipped" | "delivered" | "cancelled"
  placed_at?: Date | string | null; shipped_at?: Date | string | null
  carrier?: string | null; tracking_number?: string | null
}
export type TrackingFulfillment = {
  created_at?: Date | string | null; shipped_at?: Date | string | null; delivered_at?: Date | string | null; canceled_at?: Date | string | null
  labels?: { tracking_number?: string | null; tracking_url?: string | null }[] | null
}
export type TrackingInput = {
  created_at: Date | string; status?: string | null; canceled_at?: Date | string | null
  supplierOrders: TrackingSupplierOrder[]; fulfillments: TrackingFulfillment[]
}

export type StepKey = "received" | "embroidery" | "shipped" | "delivered"
export type Step = { key: StepKey; label: string; done: boolean; date: string | null }
export type Shipment = { carrier: string | null; tracking_number: string; tracking_url: string | null }
export type Tracking = {
  state: StepKey | "canceled"
  steps: Step[]
  partial: boolean // une partie seulement des colis est partie
  shipments: Shipment[]
}

const LABELS: Record<StepKey, string> = {
  received: "Commande reçue",
  embroidery: "En broderie",
  shipped: "Expédiée",
  delivered: "Livrée",
}

const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null)
const earliest = (ds: (Date | string | null | undefined)[]) => {
  const t = ds.filter(Boolean).map((d) => new Date(d!).getTime()).filter((n) => !Number.isNaN(n))
  return t.length ? new Date(Math.min(...t)).toISOString() : null
}

// Liens de suivi des transporteurs courants en France ; sinon, le numéro seul.
const CARRIERS: [RegExp, (n: string) => string][] = [
  [/colissimo|la ?poste/i, (n) => `https://www.laposte.fr/outils/suivre-vos-envois?code=${n}`],
  [/chronopost/i, (n) => `https://www.chronopost.fr/tracking-no-cms/suivi-page?listeNumerosLT=${n}`],
  [/dhl/i, (n) => `https://www.dhl.com/fr-fr/home/suivi.html?tracking-id=${n}`],
  [/ups/i, (n) => `https://www.ups.com/track?loc=fr_FR&tracknum=${n}`],
  [/gls/i, (n) => `https://gls-group.com/FR/fr/suivi-colis?match=${n}`],
]
export function trackingUrl(carrier: string | null | undefined, n: string): string | null {
  if (!carrier) return null
  const hit = CARRIERS.find(([re]) => re.test(carrier))
  return hit ? hit[1](encodeURIComponent(n)) : null
}

export function computeTracking(o: TrackingInput): Tracking {
  const spos = o.supplierOrders.filter((s) => s.status !== "cancelled")
  const fuls = o.fulfillments.filter((f) => !f.canceled_at)

  const placed = spos.filter((s) => s.status !== "to_place")
  const shippedSpo = spos.filter((s) => s.status === "shipped" || s.status === "delivered")
  const shippedFul = fuls.filter((f) => f.shipped_at || f.delivered_at)
  const deliveredFul = fuls.filter((f) => f.delivered_at)

  // Total de « colis attendus » : commandes atelier si elles existent, sinon expéditions Medusa
  const parcels = spos.length || fuls.length
  const shippedCount = spos.length ? shippedSpo.length : shippedFul.length
  const deliveredCount = spos.length ? spos.filter((s) => s.status === "delivered").length : deliveredFul.length

  const shipped = shippedCount > 0
  const delivered = parcels > 0 && deliveredCount === parcels
  const embroidery = placed.length > 0 || fuls.length > 0 || shipped

  const steps: Step[] = [
    { key: "received", label: LABELS.received, done: true, date: iso(o.created_at) },
    { key: "embroidery", label: LABELS.embroidery, done: embroidery, date: earliest([...placed.map((s) => s.placed_at), ...fuls.map((f) => f.created_at)]) },
    { key: "shipped", label: LABELS.shipped, done: shipped, date: earliest([...shippedSpo.map((s) => s.shipped_at), ...shippedFul.map((f) => f.shipped_at)]) },
    { key: "delivered", label: LABELS.delivered, done: delivered, date: delivered ? earliest(deliveredFul.map((f) => f.delivered_at)) : null },
  ]

  const shipments: Shipment[] = [
    ...shippedSpo.filter((s) => s.tracking_number).map((s) => ({
      carrier: s.carrier ?? null, tracking_number: s.tracking_number!, tracking_url: trackingUrl(s.carrier, s.tracking_number!),
    })),
    ...shippedFul.flatMap((f) => (f.labels ?? []).filter((l) => l.tracking_number).map((l) => ({
      carrier: null, tracking_number: l.tracking_number!, tracking_url: /^https:\/\//.test(l.tracking_url ?? "") ? l.tracking_url! : null,
    }))),
  ]

  const canceled = o.status === "canceled" || !!o.canceled_at
  const current = [...steps].reverse().find((s) => s.done)!.key
  return {
    state: canceled ? "canceled" : current,
    steps,
    partial: shipped && !delivered && parcels > 1 && shippedCount < parcels,
    shipments,
  }
}
