import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Container, Heading, Text } from "@medusajs/ui"

// Encart « Facture » de la fiche commande : ouvrir ou télécharger le PDF (émise à la commande ; si elle manque,
// elle est émise au premier clic avec le numéro suivant).
const OrderInvoiceWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const url = `/admin/orders/${data.id}/invoice`
  return (
    <Container className="px-6 py-4">
      <Heading level="h2">Facture</Heading>
      <Text size="small" className="text-ui-fg-subtle mt-1">Envoyée au client avec la confirmation de commande.</Text>
      <div className="mt-3 flex gap-4 text-sm">
        <a className="text-ui-fg-interactive" href={url} target="_blank" rel="noreferrer">Ouvrir le PDF ↗</a>
        <a className="text-ui-fg-interactive" href={`${url}?download=1`}>Télécharger</a>
      </div>
    </Container>
  )
}

export const config = defineWidgetConfig({ zone: "order.details.side.after" })
export default OrderInvoiceWidget
