"use client"

import { useState, useTransition } from "react"
import { useLocale, useTranslations } from "next-intl"
import { orFailed } from "@/lib/or-failed"
import { Link, useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import { Loader2, Package } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { SaleStateBadge } from "@/components/sale-state-badge"
import { Price } from "@/components/catalog/price"
import {
  cancelRequest,
  markSold,
  setPaymentStatus,
  setFulfillmentStatus,
} from "@/lib/admin/requests"
import { formatDate } from "@/lib/format-date"
import type { CustomerRecord } from "./queries"

/** One requested or bought item, with the next steps the seller can take. */
export function ActivityRecord({ record }: { record: CustomerRecord }) {
  const t = useTranslations("admin.customerDetail")
  const locale = useLocale()
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [confirmAction, setConfirmAction] = useState<"sold" | "cancel" | null>(null)
  const { item } = record

  function handleAction(fn: () => Promise<{ error?: string }>) {
    startTransition(async () => {
      const { error } = await orFailed(fn())
      if (error) toast.error(error)
      else router.refresh()
    })
  }

  return (
    <>
      <div className="rounded-xl border border-border/50 bg-card p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Package className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <Link
                href={`/i/${item.slug}`}
                className="font-medium text-sm hover:text-primary transition-colors truncate block"
              >
                {item.name}
              </Link>
              <Price
                amount={item.price}
                currency={item.currency}
                className="text-xs text-muted-foreground"
              />
            </div>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <SaleStateBadge state={record.state} />
          </div>
        </div>

        {/* Sub-statuses */}
        {(record.state === "open" || record.state === "sold") && (
          <div className="flex gap-2 flex-wrap">
            <Badge
              variant={record.payment_status === "paid" ? "sage" : "secondary"}
              className="text-xs"
            >
              {record.payment_status === "paid" ? t("paid") : t("unpaid")}
            </Badge>
            <Badge
              variant={record.fulfillment_status === "delivered" ? "sage" : "secondary"}
              className="text-xs"
            >
              {record.fulfillment_status === "delivered" ? t("delivered") : t("pendingPickup")}
            </Badge>
          </div>
        )}

        {/* Notes */}
        {record.notes && <p className="text-xs text-muted-foreground italic">{record.notes}</p>}

        {/* Dates */}
        <p className="text-xs text-muted-foreground">
          {t("requested")} {formatDate(record.requested_at, locale)}
          {record.sold_at && ` · ${t("sold")} ${formatDate(record.sold_at, locale)}`}
          {record.cancelled_at &&
            ` · ${t("cancelled_on")} ${formatDate(record.cancelled_at, locale)}`}
          {record.refunded_at && ` · ${t("refunded_on")} ${formatDate(record.refunded_at, locale)}`}
        </p>

        {/* Actions */}
        {record.state === "open" && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => setConfirmAction("sold")}
            >
              {isPending && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
              {t("markSold")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive"
              disabled={isPending}
              onClick={() => setConfirmAction("cancel")}
            >
              {t("cancelRequest")}
            </Button>
          </div>
        )}

        {record.state === "sold" && (
          <div className="flex flex-wrap gap-2 pt-1">
            {record.payment_status === "unpaid" && (
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => handleAction(() => setPaymentStatus(record.id, "paid"))}
              >
                {isPending && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                {t("markPaid")}
              </Button>
            )}
            {record.fulfillment_status === "pending_pickup" && (
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => handleAction(() => setFulfillmentStatus(record.id, "delivered"))}
              >
                {isPending && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                {t("markDelivered")}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Mark Sold confirmation */}
      <AlertDialog
        open={confirmAction === "sold"}
        onOpenChange={(open) => !open && setConfirmAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmSoldTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("confirmSoldDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("confirmCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmAction(null)
                handleAction(() => markSold({ customerItemId: record.id }))
              }}
            >
              {t("confirmSoldAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cancel request confirmation */}
      <AlertDialog
        open={confirmAction === "cancel"}
        onOpenChange={(open) => !open && setConfirmAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmCancelTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("confirmCancelDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("confirmCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmAction(null)
                handleAction(() => cancelRequest(record.id))
              }}
            >
              {t("confirmCancelAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
