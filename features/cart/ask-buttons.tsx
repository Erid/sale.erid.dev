"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CHANNELS, SITE_CHANNELS, type Channel } from "./channels"
import { openChat, requestCheckout } from "./requests"

interface AskButtonsProps {
  itemId: string
  listSlug: string
  isAvailable: boolean
  channels?: Channel[]
  /** For a bar with little room: one short button, or only the icons of several. */
  compact?: boolean
}

/** Open a chat about this item alone. They leave the cart as it is. */
export function AskButtons({
  itemId,
  listSlug,
  isAvailable,
  channels = SITE_CHANNELS,
  compact = false,
}: AskButtonsProps) {
  const t = useTranslations("cart")
  const locale = useLocale()
  const [sending, setSending] = useState<Channel | null>(null)
  const isOnly = channels.length === 1

  async function ask(channel: Channel) {
    const { app } = CHANNELS[channel]
    setSending(channel)
    const checkout = await requestCheckout(channel, { listSlug, itemIds: [itemId], locale })
    setSending(null)

    if (!checkout) {
      toast.error(t("sendFailed", { app }))
    } else if (checkout === "limited") {
      toast.error(t("tooManyRequests"))
    } else if (!checkout.url) {
      toast.error(t("itemUnavailable"))
    } else {
      openChat(checkout.url)
      toast.success(t("requestSent", { app }))
    }
  }

  return (
    <div className={compact ? "flex gap-2" : cn("grid gap-2", !isOnly && "grid-cols-2")}>
      {channels.map((channel) => {
        const { app, icon: Icon, tone } = CHANNELS[channel]
        const label = compact ? isOnly && t("askShort") : isOnly ? t("askOn", { app }) : app
        return (
          <Button
            key={channel}
            variant="outline"
            aria-label={t("askOn", { app })}
            className={cn(
              compact ? "h-11 px-3 text-xs" : "h-10.5 text-[12.5px]",
              compact && !isOnly && "w-11 px-0",
            )}
            disabled={!isAvailable || sending !== null}
            onClick={() => ask(channel)}
          >
            {sending === channel ? <Loader2 className="animate-spin" /> : <Icon className={tone} />}
            {label}
          </Button>
        )
      })}
    </div>
  )
}
