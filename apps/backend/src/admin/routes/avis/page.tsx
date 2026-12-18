import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ChatBubbleLeftRight } from "@medusajs/icons"
import { Badge, Button, Container, Heading, Select, Tabs, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import { api } from "../../lib/api"

// Modération des avis clients (SLZ-6). Règles de la charte publiée sur la boutique : chaque avis est relu ;
// un refus porte un motif de la liste, jamais la note seule ; un avis négatif mais correct est publié.
type Review = { id: string; product_title: string | null; rating: number; title: string | null; body: string; author_name: string; created_at: string; moderated_at: string | null; rejection_reason: string | null; status: string }
type List = { reviews: Review[]; count: number; pending: number; reasons: Record<string, string> }
const STATUS = { pending: "À relire", approved: "Publiés", rejected: "Refusés" } as const
const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso))

function Card({ r, reasons, onDone }: { r: Review; reasons: Record<string, string>; onDone: () => void }) {
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const act = async (action: "approve" | "reject") => {
    setBusy(true)
    try {
      await api(`/reviews/${r.id}`, { action, reason: action === "reject" ? reason : undefined })
      toast.success(action === "approve" ? "Avis publié" : "Avis refusé", { description: action === "approve" ? "Visible sur la fiche produit." : reasons[reason] })
      onDone()
    } catch (e) { toast.error("Action impossible", { description: (e as Error).message }) } finally { setBusy(false) }
  }
  return (
    <div className="flex flex-col gap-y-3 px-6 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Text weight="plus">{r.product_title ?? "Produit"}</Text>
        <Text size="small" className="text-ui-fg-subtle">Reçu le {day(r.created_at)}{r.moderated_at ? ` · modéré le ${day(r.moderated_at)}` : ""}</Text>
      </div>
      <div className="flex items-center gap-2">
        <span aria-label={`${r.rating} sur 5`} className="text-lg tracking-wider text-ui-tag-orange-icon">{"★".repeat(r.rating)}<span className="text-ui-fg-disabled">{"★".repeat(5 - r.rating)}</span></span>
        {r.rating <= 2 && <Badge size="2xsmall" color="orange">Avis négatif : à publier s'il respecte la charte</Badge>}
      </div>
      {r.title && <Text weight="plus">{r.title}</Text>}
      <Text className="whitespace-pre-wrap">{r.body}</Text>
      <Text size="small" className="text-ui-fg-subtle">Par {r.author_name} · achat vérifié</Text>
      {r.rejection_reason && <Text size="small" className="text-ui-fg-error">Refusé : {reasons[r.rejection_reason] ?? r.rejection_reason}</Text>}
      <div className="flex flex-wrap items-center gap-2">
        {r.status !== "approved" && <Button size="small" onClick={() => act("approve")} isLoading={busy}>Publier</Button>}
        {r.status !== "rejected" && (
          <>
            <div className="w-72">
              <Select value={reason} onValueChange={setReason} size="small">
                <Select.Trigger><Select.Value placeholder="Motif du refus…" /></Select.Trigger>
                <Select.Content>{Object.entries(reasons).map(([k, v]) => <Select.Item key={k} value={k}>{v}</Select.Item>)}</Select.Content>
              </Select>
            </div>
            <Button size="small" variant="secondary" disabled={!reason} onClick={() => act("reject")} isLoading={busy}>Refuser</Button>
          </>)}
      </div>
    </div>
  )
}

const AvisPage = () => {
  const [status, setStatus] = useState<keyof typeof STATUS>("pending")
  const [data, setData] = useState<List | null>(null)
  const load = useCallback(() => {
    api<List>(`/reviews?status=${status}`).then(setData).catch((e) => toast.error("Chargement impossible", { description: e.message }))
  }, [status])
  useEffect(() => { load() }, [load])
  return (
    <Container className="divide-y p-0">
      <div className="flex flex-col gap-y-3 px-6 py-4">
        <div>
          <Heading>Avis clients</Heading>
          <Text size="small" className="text-ui-fg-subtle">Chaque avis vient d'un lien envoyé après livraison (achat vérifié). Publiez tout avis honnête, même négatif ; refusez seulement pour un motif de la charte.</Text>
        </div>
        <Tabs value={status} onValueChange={(v) => setStatus(v as keyof typeof STATUS)}>
          <Tabs.List>{Object.entries(STATUS).map(([k, v]) => <Tabs.Trigger key={k} value={k}>{v}{k === "pending" && data?.pending ? ` (${data.pending})` : ""}</Tabs.Trigger>)}</Tabs.List>
        </Tabs>
      </div>
      {!data ? <Text className="px-6 py-4">Chargement…</Text>
        : data.reviews.length === 0 ? <Text className="px-6 py-6 text-ui-fg-subtle">{status === "pending" ? "Aucun avis à relire." : "Aucun avis ici pour l'instant."}</Text>
        : data.reviews.map((r) => <Card key={r.id} r={r} reasons={data.reasons} onDone={load} />)}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Avis clients", icon: ChatBubbleLeftRight })
export default AvisPage
