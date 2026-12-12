import type { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"

// Commande factice pour tester la rétractation en local. Usage :
//   npx medusa exec ./src/scripts/seed-test-order.ts
// Refuse de tourner en production.
export default async function seedTestOrder({ container }: ExecArgs) {
  if (process.env.NODE_ENV === "production") throw new Error("Interdit en production")
  const orderModule = container.resolve(Modules.ORDER)
  const order = await orderModule.createOrders({
    currency_code: "eur",
    email: "client.test@example.com",
    items: [
      { title: "Duo Crèche & Bain test - Vert Sauge", quantity: 1, unit_price: 4992 },
      { title: "Lingettes lavables test - Blanc naturel", quantity: 1, unit_price: 1075 },
    ],
  })
  container.resolve("logger").info(`Commande de test créée : n°${order.display_id} (client.test@example.com)`)
}
