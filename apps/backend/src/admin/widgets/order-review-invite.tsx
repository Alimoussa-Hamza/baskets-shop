import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Button, Container, Heading, Text, toast } from "@medusajs/ui"
import { useState } from "react"
import { api } from "../lib/api"

// Encart « Avis client » : l'invitation part seule 10 jours après l'expédition ; ce bouton l'envoie tout de suite.
const OrderReviewInviteWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const invited = (data.metadata as Record<string, unknown> | null)?.review_invited_at as string | undefined
  const [busy, setBusy] = useState(false)
  const [sentAt, setSentAt] = useState(invited)
  const send = async () => {
    setBusy(true)
    try { await api(`/orders/${data.id}/review-invitation`, {}); setSentAt(new Date().toISOString()); toast.success("Invitation envoyée au client") }
    catch (e) { toast.error("Envoi impossible", { description: (e as Error).message }) } finally { setBusy(false) }
  }
  return (
    <Container className="px-6 py-4">
      <Heading level="h2">Avis client</Heading>
      <Text size="small" className="text-ui-fg-subtle mt-1">
        {sentAt ? `Invitation envoyée le ${new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(sentAt))}.` : "Invitation envoyée automatiquement 10 jours après l'expédition."}
      </Text>
      <Button size="small" variant="secondary" className="mt-3" onClick={send} isLoading={busy}>{sentAt ? "Renvoyer l'invitation" : "Envoyer l'invitation maintenant"}</Button>
    </Container>
  )
}

export const config = defineWidgetConfig({ zone: "order.details.side.after" })
export default OrderReviewInviteWidget
