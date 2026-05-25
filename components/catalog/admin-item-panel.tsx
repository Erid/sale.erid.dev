"use client"

import { useState, useTransition } from "react"
import { useRouter } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import {
  Phone,
  MessageCircle,
  Settings2,
  ChevronDown,
  Loader2,
  ExternalLink,
  RotateCcw,
} from "lucide-react"
import { PhoneDisplay } from "@/components/ui/phone-display"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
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
import {
  cancelRequest,
  markSold,
  setPaymentStatus,
  setFulfillmentStatus,
  refundSale,
} from "@/lib/admin/requests"
import { RequestDialog } from "@/components/admin/request-dialog"
import type {
  AvailabilityStatus,
  PaymentStatus,
  FulfillmentStatus,
  CustomerItem,
} from "@/lib/catalog/types"

interface AdminItemPanelProps {
  itemId: string
  currentAvailability: AvailabilityStatus
  activeRecord: CustomerItem | null
}

type PendingAction = "markSold" | "cancelRequest" | "refund" | null

export function AdminItemPanel({
  itemId,
  currentAvailability,
  activeRecord,
}: AdminItemPanelProps) {
  const t = useTranslations("admin.itemPanel")
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [expanded, setExpanded] = useState(false)
  const [showRequestDialog, setShowRequestDialog] = useState(false)
  const [pendingAction, setPendingAction] = useState<PendingAction>(null)

  const [availability, setAvailability] =
    useState<AvailabilityStatus>(currentAvailability)
  const [payment, setPayment] = useState<PaymentStatus>(
    activeRecord?.payment_status ?? "unpaid"
  )
  const [fulfillment, setFulfillment] = useState<FulfillmentStatus>(
    activeRecord?.fulfillment_status ?? "pending_pickup"
  )

  const record = activeRecord

  // Is the sale fully completed (paid + delivered)?
  const isFullyCompleted =
    record?.state === "sold" &&
    record.payment_status === "paid" &&
    record.fulfillment_status === "delivered"

  function refresh() {
    router.refresh()
  }

  // Mark as Requested — opens dialog
  function handleMarkRequested() {
    if (availability === "requested") return
    setShowRequestDialog(true)
  }

  // Mark as Sold — shows confirmation first
  function handleMarkSoldClick() {
    if (availability === "sold" && record?.state === "sold") return
    setPendingAction("markSold")
  }

  // Mark as Available (cancel/refund) — shows appropriate confirmation
  function handleMarkAvailableClick() {
    if (availability === "available") return
    if (isFullyCompleted) {
      setPendingAction("refund")
    } else {
      setPendingAction("cancelRequest")
    }
  }

  // Confirmed: execute Mark Sold
  function confirmMarkSold() {
    setPendingAction(null)
    startTransition(async () => {
      let result
      if (record && record.state === "open") {
        result = await markSold({ customerItemId: record.id })
      } else if (record && record.state === "sold") {
        return
      } else {
        // No customer tracked — set availability directly
        const { createClient } = await import("@/lib/supabase/client")
        const supabase = createClient()
        const { error } = await supabase
          .from("items")
          .update({ availability_status: "sold" })
          .eq("id", itemId)
        result = error ? { error: error.message } : {}
      }
      if (result?.error) {
        toast.error(t("error"))
      } else {
        setAvailability("sold")
        setPayment("paid")
        setFulfillment("delivered")
        toast.success(t("statusUpdated"))
        refresh()
      }
    })
  }

  // Confirmed: cancel request (return to stock)
  function confirmCancelRequest() {
    setPendingAction(null)
    startTransition(async () => {
      let result
      if (record && (record.state === "open" || record.state === "sold")) {
        result = await cancelRequest(record.id)
      } else {
        const { createClient } = await import("@/lib/supabase/client")
        const supabase = createClient()
        const { error } = await supabase
          .from("items")
          .update({ availability_status: "available" })
          .eq("id", itemId)
        result = error ? { error: error.message } : {}
      }
      if (result?.error) {
        toast.error(t("error"))
      } else {
        setAvailability("available")
        toast.success(t("statusUpdated"))
        refresh()
      }
    })
  }

  // Confirmed: refund a completed sale
  function confirmRefund() {
    setPendingAction(null)
    if (!record) return
    startTransition(async () => {
      const result = await refundSale(record.id)
      if (result?.error) {
        toast.error(t("error"))
      } else {
        setAvailability("available")
        toast.success(t("refundProcessed"))
        refresh()
      }
    })
  }

  function handlePaymentClick(next: PaymentStatus) {
    if (!record) return
    setPayment(next)
    startTransition(async () => {
      const { error } = await setPaymentStatus(record.id, next)
      if (error) {
        toast.error(t("error"))
        setPayment(payment)
      } else {
        if (next === "paid" && fulfillment === "delivered") {
          setAvailability("sold")
        }
        toast.success(t("statusUpdated"))
        refresh()
      }
    })
  }

  function handleFulfillmentClick(next: FulfillmentStatus) {
    if (!record) return
    setFulfillment(next)
    startTransition(async () => {
      const { error } = await setFulfillmentStatus(record.id, next)
      if (error) {
        toast.error(t("error"))
        setFulfillment(fulfillment)
      } else {
        if (next === "delivered" && payment === "paid") {
          setAvailability("sold")
        }
        toast.success(t("statusUpdated"))
        refresh()
      }
    })
  }

  const showPaymentFulfillment =
    record && (record.state === "open" || record.state === "sold")

  // Availability button config — "Available" slot becomes "Refund" when fully completed
  const availableLabel = isFullyCompleted ? t("refund") : t("available")
  const availableColor = isFullyCompleted
    ? "data-[active=true]:bg-purple-100 data-[active=true]:text-purple-800 data-[active=true]:border-purple-300"
    : "data-[active=true]:bg-sage data-[active=true]:text-sage-fg data-[active=true]:border-sage"

  return (
    <>
      {/* Floating panel */}
      <div className="fixed bottom-4 right-4 z-50 w-72 sm:w-80">
        <div className="rounded-2xl border border-border bg-card shadow-lift overflow-hidden">
          {/* Header / toggle */}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex w-full items-center gap-2 px-4 py-3 hover:bg-muted/50 transition-colors"
          >
            <Settings2 className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold flex-1 text-left">
              {t("title")}
            </span>
            {isPending && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
            )}
            <ChevronDown
              className={cn(
                "h-4 w-4 text-muted-foreground transition-transform duration-200",
                expanded && "rotate-180"
              )}
            />
          </button>

          {expanded && (
            <div className="border-t border-border px-4 py-4 space-y-4">
              {/* Availability */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("availability")}
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {/* Available / Refund */}
                  <button
                    data-active={availability === "available"}
                    onClick={handleMarkAvailableClick}
                    disabled={isPending || availability === "available"}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 text-xs font-medium transition-all",
                      "border-border bg-background hover:bg-muted disabled:opacity-50",
                      availableColor
                    )}
                  >
                    {isFullyCompleted && availability !== "available" && (
                      <RotateCcw className="inline h-3 w-3 mr-1 -mt-0.5" />
                    )}
                    {availableLabel}
                  </button>

                  {/* Requested */}
                  <button
                    data-active={availability === "requested"}
                    onClick={handleMarkRequested}
                    disabled={isPending || availability === "requested"}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 text-xs font-medium transition-all",
                      "border-border bg-background hover:bg-muted disabled:opacity-50",
                      "data-[active=true]:bg-amber-warm data-[active=true]:text-amber-warm-fg data-[active=true]:border-amber-warm"
                    )}
                  >
                    {t("requested")}
                  </button>

                  {/* Sold */}
                  <button
                    data-active={availability === "sold"}
                    onClick={handleMarkSoldClick}
                    disabled={isPending || (availability === "sold" && record?.state === "sold")}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 text-xs font-medium transition-all",
                      "border-border bg-background hover:bg-muted disabled:opacity-50",
                      "data-[active=true]:bg-destructive data-[active=true]:text-primary-foreground data-[active=true]:border-destructive"
                    )}
                  >
                    {t("sold")}
                  </button>
                </div>
              </div>

              {/* Payment & Fulfillment */}
              {showPaymentFulfillment && (
                <>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("payment")}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(["unpaid", "paid"] as PaymentStatus[]).map((v) => (
                        <button
                          key={v}
                          data-active={payment === v}
                          onClick={() => handlePaymentClick(v)}
                          disabled={isPending}
                          className={cn(
                            "rounded-lg border px-2 py-1.5 text-xs font-medium transition-all",
                            "border-border bg-background hover:bg-muted disabled:opacity-50",
                            v === "paid"
                              ? "data-[active=true]:bg-sage data-[active=true]:text-sage-fg data-[active=true]:border-sage"
                              : "data-[active=true]:bg-muted data-[active=true]:font-bold"
                          )}
                        >
                          {v === "paid" ? t("paid") : t("unpaid")}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("fulfillment")}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ["pending_pickup", t("pendingPickup")],
                          ["delivered", t("delivered")],
                        ] as [FulfillmentStatus, string][]
                      ).map(([v, label]) => (
                        <button
                          key={v}
                          data-active={fulfillment === v}
                          onClick={() => handleFulfillmentClick(v)}
                          disabled={isPending}
                          className={cn(
                            "rounded-lg border px-2 py-1.5 text-xs font-medium transition-all",
                            "border-border bg-background hover:bg-muted disabled:opacity-50",
                            v === "delivered"
                              ? "data-[active=true]:bg-sage data-[active=true]:text-sage-fg data-[active=true]:border-sage"
                              : "data-[active=true]:bg-muted data-[active=true]:font-bold"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Current customer card */}
              {record?.customer && (
                <div className="rounded-xl bg-muted/50 p-3 space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("currentCustomer")}
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    {record.customer.name}
                  </p>
                  <div className="text-sm text-muted-foreground">
                    <PhoneDisplay phone={record.customer.phone} />
                  </div>
                  {record.notes && (
                    <p className="text-xs text-muted-foreground italic">
                      {record.notes}
                    </p>
                  )}
                  <div className="flex gap-2 pt-1">
                    <a
                      href={`tel:${record.customer.phone}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
                    >
                      <Phone className="h-3 w-3" />
                      {t("call")}
                    </a>
                    <a
                      href={`https://wa.me/${record.customer.phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#25D366]/40 bg-card text-[#25D366] px-2 py-1.5 text-xs font-medium hover:bg-[#25D366]/10 transition-colors"
                    >
                      <MessageCircle className="h-3 w-3" />
                      {t("whatsapp")}
                    </a>
                    <a
                      href={`/admin/customers/${record.customer.id}`}
                      className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
                      title={t("viewCustomer")}
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mark Sold confirmation */}
      <AlertDialog
        open={pendingAction === "markSold"}
        onOpenChange={(open) => !open && setPendingAction(null)}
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
            <AlertDialogAction onClick={confirmMarkSold}>
              {t("confirmSoldAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cancel request / return to stock confirmation */}
      <AlertDialog
        open={pendingAction === "cancelRequest"}
        onOpenChange={(open) => !open && setPendingAction(null)}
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
            <AlertDialogAction onClick={confirmCancelRequest}>
              {t("confirmCancelAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Refund confirmation */}
      <AlertDialog
        open={pendingAction === "refund"}
        onOpenChange={(open) => !open && setPendingAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmRefundTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("confirmRefundDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("confirmCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRefund}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {t("confirmRefundAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <RequestDialog
        open={showRequestDialog}
        onOpenChange={setShowRequestDialog}
        itemId={itemId}
        onSuccess={() => {
          setAvailability("requested")
          refresh()
        }}
      />
    </>
  )
}
