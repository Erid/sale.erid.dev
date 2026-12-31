import { MessageCircle, Send, type LucideIcon } from "lucide-react"

/** The apps a buyer can write to a seller with. Their names are the same in every language. */
export const CHANNELS = {
  whatsapp: { app: "WhatsApp", icon: MessageCircle, tone: "text-channel-wa" },
  telegram: { app: "Telegram", icon: Send, tone: "text-channel-tg" },
} as const satisfies Record<string, { app: string; icon: LucideIcon; tone: string }>

export type Channel = keyof typeof CHANNELS

/** The buttons below take a list, for when each collection chooses its own (#14). */
export const SITE_CHANNELS: Channel[] = ["whatsapp"]
