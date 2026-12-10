import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Container, Heading, Table, Text } from "@medusajs/ui"
import { FONTS, MOTIFS, isPersonalized, type LinePersonalization } from "../../lib/personalization"

// Encart « Personnalisation » de la fiche commande : ce que l'atelier doit broder, exactement comme le client l'a saisi
// (accents et traits d'union conservés), et lien vers la fiche atelier imprimable.
const OrderPersonalizationWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const items = (data.items ?? []).filter((i) => isPersonalized(i.metadata))
  if (!items.length) return null
  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h2">Personnalisation</Heading>
          <Text size="small" className="text-ui-fg-subtle">Articles faits sur mesure : non rétractables (art. L221-28, 3°), garanties légales dues.</Text>
        </div>
        <a className="text-ui-fg-interactive text-sm" href={`/admin/supplier-orders/atelier?order=${data.id}`} target="_blank" rel="noreferrer">Fiche atelier ↗</a>
      </div>
      <Table>
        <Table.Header>
          <Table.Row>
            <Table.HeaderCell>Prénom</Table.HeaderCell><Table.HeaderCell>Article</Table.HeaderCell><Table.HeaderCell>Motif</Table.HeaderCell>
            <Table.HeaderCell>Police</Table.HeaderCell><Table.HeaderCell>Carte message</Table.HeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {items.map((i) => {
            const p = i.metadata as LinePersonalization
            return (
              <Table.Row key={i.id}>
                <Table.Cell><strong className="text-base">{p.child_first_name ?? "—"}</strong></Table.Cell>
                <Table.Cell>{Number(i.quantity)} × {i.title}{i.variant_title ? ` (${i.variant_title})` : ""}</Table.Cell>
                <Table.Cell>{p.motif ? MOTIFS[p.motif] ?? p.motif : "—"}</Table.Cell>
                <Table.Cell>{p.font_style ? FONTS[p.font_style] ?? p.font_style : "—"}</Table.Cell>
                <Table.Cell className="max-w-[280px] whitespace-normal">{p.gift_note ? `« ${p.gift_note} »` : "—"}</Table.Cell>
              </Table.Row>)
          })}
        </Table.Body>
      </Table>
    </Container>
  )
}

export const config = defineWidgetConfig({ zone: "order.details.after" })

export default OrderPersonalizationWidget
