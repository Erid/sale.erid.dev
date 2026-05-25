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
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  updateAvailabilityStatus,
  updatePaymentStatus,
  updateFulfillmentStatus,
  createItemRequest,
} from "@/lib/admin/requests"
import type {
  AvailabilityStatus,
  PaymentStatus,
  FulfillmentStatus,
  ItemRequest,
} from "@/lib/catalog/types"

interface AdminItemPanelProps {
  itemId: string
  currentAvailability: AvailabilityStatus
  currentPayment: PaymentStatus
  currentFulfillment: FulfillmentStatus
  latestRequest: ItemRequest | null
}

export function AdminItemPanel({
  itemId,
  currentAvailability,
  currentPayment,
  currentFulfillment,
  latestRequest,
}: AdminItemPanelProps) {
  const t = useTranslations("admin.itemPanel")
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [expanded, setExpanded] = useState(false)

  // Local state (optimistic)
  const [availability, setAvailability] =
    useState<AvailabilityStatus>(currentAvailability)
  const [payment, setPayment] = useState<PaymentStatus>(currentPayment)
  const [fulfillment, setFulfillment] =
    useState<FulfillmentStatus>(currentFulfillment)

  // Request dialog state
  const [showRequestDialog, setShowRequestDialog] = useState(false)
  const [requesterName, setRequesterName] = useState("")
  const [requesterPhone, setRequesterPhone] = useState("")
  const [notes, setNotes] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function handleAvailabilityClick(next: AvailabilityStatus) {
    if (next === "requested" && next !== availability) {
      // Open dialog to capture contact
      setShowRequestDialog(true)
      return
    }
    setAvailability(next)
    startTransition(async () => {
      const { error } = await updateAvailabilityStatus(itemId, next)
      if (error) {
        toast.error(t("error"))
        setAvailability(availability)
      } else {
        toast.success(t("statusUpdated"))
        router.refresh()
      }
    })
  }

  async function handlePaymentClick(next: PaymentStatus) {
    setPayment(next)
    startTransition(async () => {
      const { error } = await updatePaymentStatus(itemId, next)
      if (error) {
        toast.error(t("error"))
        setPayment(payment)
      } else {
        toast.success(t("statusUpdated"))
        router.refresh()
      }
    })
  }

  async function handleFulfillmentClick(next: FulfillmentStatus) {
    setFulfillment(next)
    startTransition(async () => {
      const { error } = await updateFulfillmentStatus(itemId, next)
      if (error) {
        toast.error(t("error"))
        setFulfillment(fulfillment)
      } else {
        toast.success(t("statusUpdated"))
        router.refresh()
      }
    })
  }

  async function handleRequestSubmit() {
    if (!requesterName.trim() || !requesterPhone.trim()) return
    setSubmitting(true)
    const { error } = await createItemRequest({
      itemId,
      requesterName: requesterName.trim(),
      requesterPhone: requesterPhone.trim(),
      notes: notes.trim() || undefined,
    })
    setSubmitting(false)
    if (error) {
      toast.error(error)
    } else {
      toast.success(t("requestSaved"))
      setAvailability("requested")
      setShowRequestDialog(false)
      setRequesterName("")
      setRequesterPhone("")
      setNotes("")
      router.refresh()
    }
  }

  const availabilityOptions: {
    value: AvailabilityStatus
    label: string
    color: string
  }[] = [
    {
      value: "available",
      label: t("available"),
      color:
        "data-[active=true]:bg-sage data-[active=true]:text-sage-fg data-[active=true]:border-sage",
    },
    {
      value: "requested",
      label: t("requested"),
      color:
        "data-[active=true]:bg-amber-warm data-[active=true]:text-amber-warm-fg data-[active=true]:border-amber-warm",
    },
    {
      value: "sold",
      label: t("sold"),
      color:
        "data-[active=true]:bg-destructive data-[active=true]:text-primary-foreground data-[active=true]:border-destructive",
    },
  ]

  return (
    <>
      {/* Floating panel — fixed bottom-right on desktop, bottom bar on mobile */}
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
                  {availabilityOptions.map((opt) => (
                    <button
                      key={opt.value}
                      data-active={availability === opt.value}
                      onClick={() => handleAvailabilityClick(opt.value)}
                      disabled={isPending}
                      className={cn(
                        "rounded-lg border px-2 py-1.5 text-xs font-medium transition-all",
                        "border-border bg-background hover:bg-muted disabled:opacity-50",
                        opt.color
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment */}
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

              {/* Fulfillment */}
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

              {/* Latest request card */}
              {latestRequest && (
                <div className="rounded-xl bg-muted/50 p-3 space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("latestRequest")}
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    {latestRequest.requester_name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {latestRequest.requester_phone}
                  </p>
                  {latestRequest.notes && (
                    <p className="text-xs text-muted-foreground italic">
                      {latestRequest.notes}
                    </p>
                  )}
                  <div className="flex gap-2 pt-1">
                    <a
                      href={`tel:${latestRequest.requester_phone}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
                    >
                      <Phone className="h-3 w-3" />
                      {t("call")}
                    </a>
                    <a
                      href={`https://wa.me/${latestRequest.requester_phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#25D366]/40 bg-card text-[#25D366] px-2 py-1.5 text-xs font-medium hover:bg-[#25D366]/10 transition-colors"
                    >
                      <MessageCircle className="h-3 w-3" />
                      {t("whatsapp")}
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Request contact dialog */}
      <Dialog open={showRequestDialog} onOpenChange={setShowRequestDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("requestDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("requestDialog.description")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                {t("requestDialog.name")}
              </label>
              <Input
                placeholder={t("requestDialog.namePlaceholder")}
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                {t("requestDialog.phone")}
              </label>
              <Input
                placeholder={t("requestDialog.phonePlaceholder")}
                value={requesterPhone}
                onChange={(e) => setRequesterPhone(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t("requestDialog.phoneHint")}
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                {t("requestDialog.notes")}
              </label>
              <Textarea
                placeholder={t("requestDialog.notesPlaceholder")}
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowRequestDialog(false)}
              disabled={submitting}
            >
              {t("requestDialog.cancel")}
            </Button>
            <Button
              onClick={handleRequestSubmit}
              disabled={
                submitting || !requesterName.trim() || !requesterPhone.trim()
              }
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("requestDialog.save")}
                </>
              ) : (
                t("requestDialog.save")
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
