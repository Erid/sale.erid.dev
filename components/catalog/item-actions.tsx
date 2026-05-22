"use client"

import { useState } from "react"
import { MessageCircle, Loader2 } from "lucide-react"
import { useTranslations, useLocale } from "next-intl"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { AddToCartButton } from "@/components/cart/add-to-cart-button"
import { requestWhatsAppCheckout } from "@/lib/cart/checkout"
import type { WhatsAppUnavailableItem } from "@/app/api/whatsapp/route"

interface ItemActionsProps {
  itemId: string
  listSlug: string
  isSold: boolean
}

export function ItemActions({ itemId, listSlug, isSold }: ItemActionsProps) {
  const t = useTranslations("item")
  const tc = useTranslations("cart")
  const locale = useLocale()

  const [sending, setSending] = useState(false)
  const [reviewDialog, setReviewDialog] = useState<{
    url: string
    unavailable: WhatsAppUnavailableItem[]
  } | null>(null)

  async function handleWhatsApp() {
    setSending(true)
    try {
      const result = await requestWhatsAppCheckout({
        listSlug,
        itemIds: [itemId],
        locale,
      })

      if (result.status === "ready") {
        window.open(result.url, "_blank", "noopener,noreferrer")
        toast.success(tc("requestSent"))
      } else if (result.status === "review") {
        setReviewDialog({ url: result.url, unavailable: result.unavailable })
      } else if (result.status === "all_unavailable") {
        toast.error(tc("noAvailableItems"))
      } else {
        toast.error(tc("itemUnavailableWarning"))
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      {/* Mobile sticky CTA bar + static on desktop */}
      <div className="flex flex-col gap-3">
        {/* Primary: Add to Cart */}
        <AddToCartButton
          itemId={itemId}
          listSlug={listSlug}
          disabled={isSold}
          size="xl"
          className="w-full rounded-full shadow-soft"
        />

        {/* Secondary: WhatsApp */}
        <Button
          variant="pill-outline"
          size="xl"
          className="w-full"
          disabled={isSold || sending}
          onClick={handleWhatsApp}
        >
          {sending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {tc("sending")}
            </>
          ) : (
            <>
              <MessageCircle className="mr-2 h-5 w-5 text-[#25D366]" />
              {t("requestViaWhatsApp")}
            </>
          )}
        </Button>
      </div>

      <Dialog
        open={reviewDialog !== null}
        onOpenChange={(open) => !open && setReviewDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tc("itemUnavailableWarning")}</DialogTitle>
            <DialogDescription>{tc("itemsUnavailable")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewDialog(null)}>
              {tc("continueShopping")}
            </Button>
            <Button
              onClick={() => {
                if (!reviewDialog) return
                window.open(reviewDialog.url, "_blank", "noopener,noreferrer")
                toast.success(tc("requestSent"))
                setReviewDialog(null)
              }}
            >
              {tc("removeUnavailableAndContinue")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
