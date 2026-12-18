import { model } from "@medusajs/framework/utils"

// Adresse e-mail qui ne veut plus de rappel de panier (lien de désinscription). Adresse en minuscules.
const ReminderOptout = model.define("reminder_optout", {
  id: model.id({ prefix: "rmo" }).primaryKey(),
  email: model.text().unique(),
})

export default ReminderOptout
