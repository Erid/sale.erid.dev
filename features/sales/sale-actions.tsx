import { useState } from "react"
import { useTranslations } from "next-intl"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import type { CustomerItem } from "@/lib/catalog/types"
import { cancelRequest, markSold, setFulfillmentStatus, setPaymentStatus } from "./actions"
import { useSaleAction } from "./use-sale-action"

interface SaleActionsProps {
  sale: Pick<CustomerItem, "id" | "state" | "payment_status" | "fulfillment_status">
  className?: string
}

/** The next steps for a request or sale. Nothing when it needs none. */
export function SaleActions({ sale, className }: SaleActionsProps) {
  const t = useTranslations("admin.saleActions")
  const { isPending, run } = useSaleAction()
  const [confirming, setConfirming] = useState<"sold" | "cancel" | null>(null)
  const isOpen = sale.state === "open"
  const needsPayment = sale.state === "sold" && sale.payment_status === "unpaid"
  const needsDelivery = sale.state === "sold" && sale.fulfillment_status === "pending_pickup"
  if (!isOpen && !needsPayment && !needsDelivery) return null

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2">
        {isOpen && (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => setConfirming("sold")}
            >
              {t("markSold")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive"
              disabled={isPending}
              onClick={() => setConfirming("cancel")}
            >
              {t("cancelRequest")}
            </Button>
          </>
        )}
        {needsPayment && (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => run(() => setPaymentStatus(sale.id, "paid"))}
          >
            {t("markPaid")}
          </Button>
        )}
        {needsDelivery && (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => run(() => setFulfillmentStatus(sale.id, "delivered"))}
          >
            {t("markDelivered")}
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirming === "sold"}
        title={t("soldTitle")}
        description={t("soldDescription")}
        confirmLabel={t("markSold")}
        cancelLabel={t("goBack")}
        onConfirm={() => run(() => markSold(sale.id))}
        onClose={() => setConfirming(null)}
      />
      <ConfirmDialog
        open={confirming === "cancel"}
        title={t("cancelRequest")}
        description={t("cancelDescription")}
        confirmLabel={t("cancelRequest")}
        cancelLabel={t("goBack")}
        onConfirm={() => run(() => cancelRequest(sale.id))}
        onClose={() => setConfirming(null)}
      />
    </div>
  )
}
