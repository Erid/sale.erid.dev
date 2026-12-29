"use client"

import { useState } from "react"
import { Loader2, MessageCircle } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { openChat, requestCheckout } from "./requests"

interface AskButtonProps {
  itemId: string
  listSlug: string
  isAvailable: boolean
}

/** Opens a chat about this item alone. It leaves the cart as it is. */
export function AskButton({ itemId, listSlug, isAvailable }: AskButtonProps) {
  const t = useTranslations("cart")
  const locale = useLocale()
  const [isSending, setIsSending] = useState(false)

  async function send() {
    setIsSending(true)
    const checkout = await requestCheckout({ listSlug, itemIds: [itemId], locale })
    setIsSending(false)

    if (!checkout) {
      toast.error(t("sendFailed"))
    } else if (checkout === "limited") {
      toast.error(t("tooManyRequests"))
    } else if (!checkout.url) {
      toast.error(t("itemUnavailable"))
    } else {
      openChat(checkout.url)
      toast.success(t("requestSent"))
    }
  }

  return (
    <Button
      variant="pill-outline"
      size="xl"
      className="w-full"
      disabled={!isAvailable || isSending}
      onClick={send}
    >
      {isSending ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <MessageCircle className="mr-2 h-5 w-5 text-[#25D366]" />
      )}
      {isSending ? t("sending") : t("ask")}
    </Button>
  )
}
