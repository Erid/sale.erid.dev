"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import { pickLocalized } from "@/i18n/localized"
import { cn } from "@/lib/utils"
import { CHANNELS, SITE_CHANNELS, type Channel } from "./channels"
import type { Checkout } from "./queries"
import { openChat, requestCheckout } from "./requests"
import type { Selection } from "./schema"
import { useCart } from "./store"

interface CartCheckoutProps {
  selection: Selection
  disabled: boolean
  channels?: Channel[]
  /** Called when the server knows of changes that the cart doesn't show yet. */
  onOutdated: () => void
  /** Called once the chat has opened. */
  onDone: () => void
}

/** The buttons that open a chat about the cart, and the question when an item has just gone. */
export function CartCheckout({
  selection,
  disabled,
  channels = SITE_CHANNELS,
  onOutdated,
  onDone,
}: CartCheckoutProps) {
  const t = useTranslations("cart")
  const locale = useLocale()
  const remove = useCart(({ remove }) => remove)
  const [sending, setSending] = useState<Channel | null>(null)
  /** A checkout that had to leave items out, waiting for the buyer's answer. */
  const [review, setReview] = useState<{ checkout: Checkout; channel: Channel } | null>(null)
  const isOnly = channels.length === 1

  async function send(channel: Channel) {
    setSending(channel)
    const checkout = await requestCheckout(channel, { ...selection, locale })
    setSending(null)

    if (!checkout) {
      toast.error(t("sendFailed", { app: CHANNELS[channel].app }))
    } else if (checkout === "limited") {
      toast.error(t("tooManyRequests"))
    } else if (!checkout.url) {
      toast.error(t("noAvailableItems"))
      onOutdated()
    } else if (checkout.unavailable.length > 0) {
      setReview({ checkout, channel })
    } else {
      finish(checkout.url, channel)
    }
  }

  function finish(url: string, channel: Channel) {
    openChat(url)
    toast.success(t("requestSent", { app: CHANNELS[channel].app }))
    onDone()
  }

  return (
    <>
      <div className={cn("grid gap-2", !isOnly && "grid-cols-2")}>
        {channels.map((channel, index) => {
          const { app, icon: Icon, tone } = CHANNELS[channel]
          const isMain = index === 0
          return (
            <Button
              key={channel}
              size="xl"
              variant={isMain ? "default" : "outline"}
              aria-label={t("sendOn", { app })}
              aria-busy={sending === channel}
              disabled={disabled || sending !== null}
              onClick={() => send(channel)}
            >
              {sending === channel ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Icon className={cn(!isMain && tone)} />
              )}
              {isOnly ? t("sendOn", { app }) : app}
            </Button>
          )
        })}
      </div>

      <ConfirmDialog
        open={review !== null}
        title={t("review.title")}
        description={t("review.description")}
        confirmLabel={t("review.confirm")}
        cancelLabel={t("review.goBack")}
        onConfirm={() => {
          if (!review?.checkout.url) return
          remove(...review.checkout.unavailable.map(({ id }) => id))
          finish(review.checkout.url, review.channel)
        }}
        onClose={() => {
          setReview(null)
          onOutdated()
        }}
      >
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {review?.checkout.unavailable.map(({ id, details }) => (
            <li key={id}>
              {details
                ? `${pickLocalized(details, locale)} (${t(`state.${details.availability_status}`)})`
                : t("gone")}
            </li>
          ))}
        </ul>
      </ConfirmDialog>
    </>
  )
}
