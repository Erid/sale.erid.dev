"use client"

import { useState, useTransition } from "react"
import { useRouter } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import Link from "next/link"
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
import { Price } from "@/components/catalog/price"
import {
  cancelRequest,
  markSold,
  setPaymentStatus,
  setFulfillmentStatus,
} from "@/lib/admin/requests"
import type { CustomerItem, PaymentStatus, FulfillmentStatus } from "@/lib/catalog/types"

interface CustomerActivityProps {
  records: CustomerItem[]
  locale: string
}

function formatDate(iso: string | null, loc: string) {
  if (!iso) return null
  return new Date(iso).toLocaleDateString(loc === "es" ? "es-CR" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function RecordRow({
  record,
  locale,
  onRefresh,
}: {
  record: CustomerItem
  locale: string
  onRefresh: () => void
}) {
  const t = useTranslations("admin.customerDetail")
  const [isPending, startTransition] = useTransition()
  const [confirmAction, setConfirmAction] = useState<"sold" | "cancel" | null>(null)
  const item = record.item as (CustomerItem["item"] & { name?: string; slug?: string; price?: number; currency?: string }) | undefined

  function handleAction(fn: () => Promise<{ error?: string }>) {
    startTransition(async () => {
      const { error } = await fn()
      if (error) toast.error(error)
      else onRefresh()
    })
  }

  return (
    <>
      <div className="rounded-xl border border-border/50 bg-card p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Package className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              {item?.slug ? (
                <Link
                  href={`/${locale}/i/${item.slug}`}
                  className="font-medium text-sm hover:text-primary transition-colors truncate block"
                >
                  {item.name ?? "Item"}
                </Link>
              ) : (
                <span className="font-medium text-sm">{item?.name ?? "Item"}</span>
              )}
              {item?.price != null && item?.currency && (
                <Price
                  amount={item.price}
                  currency={item.currency as "USD" | "CRC"}
                  className="text-xs text-muted-foreground"
                />
              )}
            </div>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <StateBadge state={record.state} />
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
              variant={
                record.fulfillment_status === "delivered" ? "sage" : "secondary"
              }
              className="text-xs"
            >
              {record.fulfillment_status === "delivered"
                ? t("delivered")
                : t("pendingPickup")}
            </Badge>
          </div>
        )}

        {/* Notes */}
        {record.notes && (
          <p className="text-xs text-muted-foreground italic">{record.notes}</p>
        )}

        {/* Dates */}
        <p className="text-xs text-muted-foreground">
          {t("requested")} {formatDate(record.requested_at, locale)}
          {record.sold_at && ` · ${t("sold")} ${formatDate(record.sold_at, locale)}`}
          {record.cancelled_at && ` · ${t("cancelled_on")} ${formatDate(record.cancelled_at, locale)}`}
          {record.refunded_at && ` · ${t("refunded")} ${formatDate(record.refunded_at, locale)}`}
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
                onClick={() =>
                  handleAction(() =>
                    setPaymentStatus(record.id, "paid" as PaymentStatus)
                  )
                }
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
                onClick={() =>
                  handleAction(() =>
                    setFulfillmentStatus(
                      record.id,
                      "delivered" as FulfillmentStatus
                    )
                  )
                }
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
            <AlertDialogDescription>
              {t("confirmSoldDescription")}
            </AlertDialogDescription>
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
            <AlertDialogDescription>
              {t("confirmCancelDescription")}
            </AlertDialogDescription>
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

function StateBadge({ state }: { state: string }) {
  if (state === "open")
    return (
      <Badge variant="amber" className="text-xs">
        Requested
      </Badge>
    )
  if (state === "sold")
    return (
      <Badge variant="stone" className="text-xs">
        Sold
      </Badge>
    )
  if (state === "refunded")
    return (
      <Badge
        variant="outline"
        className="text-xs border-purple-300 text-purple-700 bg-purple-50"
      >
        Refunded
      </Badge>
    )
  return (
    <Badge variant="secondary" className="text-xs">
      Cancelled
    </Badge>
  )
}

export function CustomerActivity({ records, locale }: CustomerActivityProps) {
  const t = useTranslations("admin.customerDetail")
  const router = useRouter()

  // Active: open OR sold-but-not-fully-complete (needs follow-up)
  const activeRecords = records.filter(
    (r) =>
      r.state === "open" ||
      (r.state === "sold" &&
        !(r.payment_status === "paid" && r.fulfillment_status === "delivered"))
  )

  // Completed: sold + fully paid + delivered
  const completedRecords = records.filter(
    (r) =>
      r.state === "sold" &&
      r.payment_status === "paid" &&
      r.fulfillment_status === "delivered"
  )

  const cancelledRecords = records.filter((r) => r.state === "cancelled")
  const refundedRecords = records.filter((r) => r.state === "refunded")

  const refresh = () => router.refresh()

  return (
    <div className="space-y-8">
      {/* Active / needs follow-up */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          {t("active")}
          {activeRecords.length > 0 && (
            <span className="ml-2 text-foreground">({activeRecords.length})</span>
          )}
        </h3>
        {activeRecords.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noActive")}</p>
        ) : (
          <div className="space-y-3">
            {activeRecords.map((r) => (
              <RecordRow
                key={r.id}
                record={r}
                locale={locale}
                onRefresh={refresh}
              />
            ))}
          </div>
        )}
      </section>

      {/* Completed sales */}
      {completedRecords.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {t("completed")}
            <span className="ml-2 text-foreground">({completedRecords.length})</span>
          </h3>
          <div className="space-y-3">
            {completedRecords.map((r) => (
              <RecordRow
                key={r.id}
                record={r}
                locale={locale}
                onRefresh={refresh}
              />
            ))}
          </div>
        </section>
      )}

      {/* Refunded */}
      {refundedRecords.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {t("refunded")}
            <span className="ml-2 text-foreground">({refundedRecords.length})</span>
          </h3>
          <div className="space-y-3 opacity-75">
            {refundedRecords.map((r) => (
              <RecordRow
                key={r.id}
                record={r}
                locale={locale}
                onRefresh={refresh}
              />
            ))}
          </div>
        </section>
      )}

      {/* Cancelled history */}
      {cancelledRecords.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {t("cancelled")}
            <span className="ml-2 text-foreground">({cancelledRecords.length})</span>
          </h3>
          <div className="space-y-3 opacity-60">
            {cancelledRecords.map((r) => (
              <RecordRow
                key={r.id}
                record={r}
                locale={locale}
                onRefresh={refresh}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
