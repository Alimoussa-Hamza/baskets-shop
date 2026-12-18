import { MedusaService } from "@medusajs/framework/utils"
import ReminderOptout from "./models/reminder-optout"

class ReminderModuleService extends MedusaService({ ReminderOptout }) {}

export default ReminderModuleService
