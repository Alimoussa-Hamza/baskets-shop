import { Module } from "@medusajs/framework/utils"
import ReminderModuleService from "./service"

export const REMINDER_MODULE = "reminder"

export default Module(REMINDER_MODULE, { service: ReminderModuleService })
