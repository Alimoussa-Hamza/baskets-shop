import { defineRouteConfig } from "@medusajs/admin-sdk"
import { TruckFast } from "@medusajs/icons"
import { Button, Container, Heading, Input, StatusBadge, Table, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import { api, eurCents } from "../../lib/api"
import { FONTS, MOTIFS } from "../../../lib/personalization"

type Perso = { child_first_name?: string; motif?: string; font_style?: string; gift_note?: string }

// Commandes fournisseur (dropshipping) : suivi de la transmission, saisie du numéro de suivi, relance en cas d'échec.
type Row = {
  id: string; status: "to_place" | "placed" | "shipped" | "delivered" | "cancelled"; order_id: string; order_display_id: number | null
  supplier: { name: string; integration: "email" | "cj" }; supplier_reference: string | null
  tracking_number: string | null; carrier: string | null; cost_total_cents: number | null
  lines: { title: string; variant: string | null; quantity: number; personalization?: Perso | null }[]; last_error: string | null; created_at: string
}

const STATUS: Record<Row["status"], { label: string; color: "orange" | "blue" | "green" | "grey" | "red" }> = {
  to_place: { label: "À passer", color: "orange" }, placed: { label: "Transmise", color: "blue" },
  shipped: { label: "Expédiée", color: "green" }, delivered: { label: "Livrée", color: "green" }, cancelled: { label: "Annulée", color: "grey" },
}
// Atelier (bon de commande par e-mail) : vocabulaire de fabrication
const ATELIER_LABEL: Partial<Record<Row["status"], string>> = { to_place: "À préparer", placed: "En fabrication", shipped: "Expédié" }
const statusLabel = (r: Row) => (r.supplier.integration === "email" ? ATELIER_LABEL[r.status] : undefined) ?? STATUS[r.status].label

const ATELIER_URL = "/admin/supplier-orders/atelier"

function PersoLine({ p }: { p: Perso }) {
  return (
    <div className="text-ui-fg-subtle text-xs">
      {p.child_first_name && <strong className="text-ui-fg-base text-sm">« {p.child_first_name} » </strong>}
      {[p.motif && (MOTIFS[p.motif] ?? p.motif), p.font_style && (FONTS[p.font_style] ?? p.font_style)].filter(Boolean).join(" · ")}
      {p.gift_note && <div>Carte : « {p.gift_note} »</div>}
    </div>
  )
}


function ShipForm({ row, onDone }: { row: Row; onDone: () => void }) {
  const [tracking, setTracking] = useState("")
  const [carrier, setCarrier] = useState("")
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true)
    try {
      await api(`/supplier-orders/${row.id}/ship`, { tracking_number: tracking, carrier: carrier || undefined })
      toast.success("Expédition enregistrée", { description: "Le client a reçu l'e-mail de suivi." })
      onDone()
    } catch (e) { toast.error("Échec", { description: (e as Error).message }) } finally { setBusy(false) }
  }
  return (
    <div className="flex items-center gap-2">
      <Input size="small" placeholder="N° de suivi" value={tracking} onChange={(e) => setTracking(e.target.value)} aria-label="Numéro de suivi" />
      <Input size="small" placeholder="Transporteur" value={carrier} onChange={(e) => setCarrier(e.target.value)} aria-label="Transporteur" className="w-32" />
      <Button size="small" variant="secondary" disabled={busy || tracking.trim().length < 3} onClick={submit}>Expédiée</Button>
    </div>
  )
}

const SupplierOrdersPage = () => {
  const [rows, setRows] = useState<Row[] | null>(null)
  const load = useCallback(() => {
    api<{ supplier_orders: Row[] }>("/supplier-orders").then((r) => setRows(r.supplier_orders)).catch((e) => toast.error("Chargement impossible", { description: e.message }))
  }, [])
  useEffect(load, [load])

  const retry = async (row: Row) => {
    try {
      const r = await api<{ supplier_order: { status: string; last_error: string | null } }>(`/supplier-orders/${row.id}/retry`, {})
      if (r.supplier_order.status === "placed") toast.success("Commande transmise")
      else toast.error("Toujours en échec", { description: r.supplier_order.last_error ?? "" })
      load()
    } catch (e) { toast.error("Échec", { description: (e as Error).message }) }
  }

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading>Commandes fournisseur</Heading>
        <Text size="small" className="text-ui-fg-subtle">Créées automatiquement à chaque commande payée. Les commandes CJ se valident et se paient dans votre espace CJ.</Text>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["to_place", "placed"] as const).map((st) => (
            <a key={st} href={`${ATELIER_URL}?status=${st}`} target="_blank" rel="noreferrer"><Button size="small" variant="secondary">Fiches atelier · {ATELIER_LABEL[st]}</Button></a>))}
          {(["to_place", "placed"] as const).map((st) => (
            <a key={`csv-${st}`} href={`${ATELIER_URL}?status=${st}&format=csv`}><Button size="small" variant="transparent">Export CSV · {ATELIER_LABEL[st]}</Button></a>))}
        </div>
      </div>
      {rows === null ? <Text className="px-6 py-4">Chargement…</Text> : rows.length === 0 ? <Text className="px-6 py-4">Aucune commande fournisseur pour le moment.</Text> : (
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Commande</Table.HeaderCell><Table.HeaderCell>Fournisseur</Table.HeaderCell><Table.HeaderCell>Articles</Table.HeaderCell>
              <Table.HeaderCell>Coût d'achat</Table.HeaderCell><Table.HeaderCell>Statut</Table.HeaderCell><Table.HeaderCell>Suivi</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.map((r) => (
              <Table.Row key={r.id}>
                <Table.Cell><a className="text-ui-fg-interactive" href={`/app/orders/${r.order_id}`}>#{r.order_display_id ?? "?"}</a></Table.Cell>
                <Table.Cell>{r.supplier.name}<div className="text-ui-fg-muted text-xs">{r.supplier.integration === "cj" ? "API CJ" : "E-mail"}{r.supplier_reference ? ` · ${r.supplier_reference}` : ""}</div></Table.Cell>
                <Table.Cell>
                  {r.lines.map((l, i) => <div key={i} className="mb-1">{l.quantity} × {l.title}{l.variant ? ` (${l.variant})` : ""}{l.personalization && <PersoLine p={l.personalization} />}</div>)}
                  {r.lines.some((l) => l.personalization) && <a className="text-ui-fg-interactive text-xs" href={`${ATELIER_URL}?id=${r.id}`} target="_blank" rel="noreferrer">Fiche atelier ↗</a>}
                </Table.Cell>
                <Table.Cell>{r.cost_total_cents === null ? "—" : eurCents(r.cost_total_cents)}</Table.Cell>
                <Table.Cell>
                  <StatusBadge color={STATUS[r.status].color}>{statusLabel(r)}</StatusBadge>
                  {r.last_error && <div className="text-ui-fg-error mt-1 max-w-[260px] text-xs">{r.last_error}</div>}
                </Table.Cell>
                <Table.Cell>
                  {r.status === "to_place" && <Button size="small" variant="secondary" onClick={() => retry(r)}>Relancer</Button>}
                  {r.status === "placed" && <ShipForm row={r} onDone={load} />}
                  {(r.status === "shipped" || r.status === "delivered") && <span>{r.tracking_number}{r.carrier ? ` · ${r.carrier}` : ""}</span>}
                </Table.Cell>
              </Table.Row>))}
          </Table.Body>
        </Table>)}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Commandes fournisseur", icon: TruckFast })

export default SupplierOrdersPage
