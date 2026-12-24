"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { ChevronDown, Loader2, Settings2 } from "lucide-react"
import { ConfirmDialog } from "@/components/confirm-dialog"
import type { AvailabilityStatus } from "@/lib/catalog/types"
import { cn } from "@/lib/utils"
import {
  cancelRequest,
  markSold,
  refundSale,
  setFulfillmentStatus,
  setPaymentStatus,
  setSoldWithoutCustomer,
} from "./actions"
import { ItemPanelCustomer } from "./item-panel-customer"
import { isComplete } from "./progress"
import type { ItemSale } from "./queries"
import { RequestDialog } from "./request-dialog"
import { useSaleAction } from "./use-sale-action"

interface ItemPanelProps {
  itemId: string
  availability: AvailabilityStatus
  /** The request or sale behind the status. A sold item has none if no customer was recorded. */
  sale?: ItemSale
}

/** Lets a seller change an item's status from its public page. */
export function ItemPanel({ itemId, availability, sale }: ItemPanelProps) {
  const t = useTranslations("admin.itemPanel")
  const tActions = useTranslations("admin.saleActions")
  const tItem = useTranslations("item")
  const { isPending, run } = useSaleAction()
  const [expanded, setExpanded] = useState(false)
  const [asking, setAsking] = useState<"request" | "sold" | "return" | "refund" | null>(null)
  const canRefund = !!sale && isComplete(sale)
  const close = () => setAsking(null)

  return (
    <>
      <div className="fixed bottom-4 right-4 z-50 w-72 sm:w-80">
        <div className="rounded-2xl border border-border bg-card shadow-lift overflow-hidden">
          <button
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            className="flex w-full items-center gap-2 px-4 py-3 hover:bg-muted/50 transition-colors"
          >
            <Settings2 className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold flex-1 text-left">{t("title")}</span>
            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
            <ChevronDown
              className={cn(
                "h-4 w-4 text-muted-foreground transition-transform duration-200",
                expanded && "rotate-180",
              )}
            />
          </button>

          {expanded && (
            <div className="border-t border-border px-4 py-4 space-y-4">
              <Choices
                title={t("availability")}
                choices={[
                  {
                    label: canRefund ? t("refund") : tItem("availability.available"),
                    active: availability === "available",
                    tone: "sage",
                    disabled: isPending || availability === "available",
                    onChoose: () => setAsking(canRefund ? "refund" : "return"),
                  },
                  {
                    label: tItem("availability.requested"),
                    active: availability === "requested",
                    tone: "amber",
                    disabled: isPending || availability !== "available",
                    onChoose: () => setAsking("request"),
                  },
                  {
                    label: tItem("availability.sold"),
                    active: availability === "sold",
                    tone: "red",
                    disabled: isPending || availability === "sold",
                    onChoose: () => setAsking("sold"),
                  },
                ]}
              />
              {sale && (
                <>
                  <Choices
                    title={t("payment")}
                    choices={(["unpaid", "paid"] as const).map((status) => ({
                      label: tItem(`payment.${status}`),
                      active: sale.payment_status === status,
                      tone: status === "paid" ? "sage" : "plain",
                      disabled: isPending || sale.payment_status === status,
                      onChoose: () =>
                        run(() => setPaymentStatus(sale.id, status), t("statusUpdated")),
                    }))}
                  />
                  <Choices
                    title={t("fulfillment")}
                    choices={(["pending_pickup", "delivered"] as const).map((status) => ({
                      label: tItem(`fulfillment.${status}`),
                      active: sale.fulfillment_status === status,
                      tone: status === "delivered" ? "sage" : "plain",
                      disabled: isPending || sale.fulfillment_status === status,
                      onChoose: () =>
                        run(() => setFulfillmentStatus(sale.id, status), t("statusUpdated")),
                    }))}
                  />
                  <ItemPanelCustomer customer={sale.customer} notes={sale.notes} />
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <RequestDialog open={asking === "request"} itemId={itemId} onClose={close} />
      <ConfirmDialog
        open={asking === "sold"}
        title={tActions("soldTitle")}
        description={sale ? tActions("soldDescription") : t("soldWithoutCustomer")}
        confirmLabel={tActions("markSold")}
        cancelLabel={tActions("goBack")}
        onConfirm={() =>
          run(
            () => (sale ? markSold(sale.id) : setSoldWithoutCustomer(itemId, true)),
            t("statusUpdated"),
          )
        }
        onClose={close}
      />
      <ConfirmDialog
        open={asking === "return"}
        title={t("returnToStock")}
        description={sale ? tActions("cancelDescription") : t("returnWithoutCustomer")}
        confirmLabel={t("returnToStock")}
        cancelLabel={tActions("goBack")}
        onConfirm={() =>
          run(
            () => (sale ? cancelRequest(sale.id) : setSoldWithoutCustomer(itemId, false)),
            t("statusUpdated"),
          )
        }
        onClose={close}
      />
      {sale && (
        <ConfirmDialog
          open={asking === "refund"}
          title={t("refundTitle")}
          description={t("refundDescription")}
          confirmLabel={t("refund")}
          cancelLabel={tActions("goBack")}
          onConfirm={() => run(() => refundSale(sale.id), t("refundProcessed"))}
          onClose={close}
        />
      )}
    </>
  )
}

interface Choice {
  label: string
  active: boolean
  tone: keyof typeof TONES
  disabled: boolean
  onChoose: () => void
}

const TONES = {
  sage: "bg-sage text-sage-fg border-sage",
  amber: "bg-amber-warm text-amber-warm-fg border-amber-warm",
  red: "bg-destructive text-primary-foreground border-destructive",
  plain: "bg-muted font-bold",
}

function Choices({ title, choices }: { title: string; choices: Choice[] }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      <div className="flex gap-1.5">
        {choices.map(({ label, active, tone, disabled, onChoose }) => (
          <button
            key={label}
            aria-pressed={active}
            onClick={onChoose}
            disabled={disabled}
            className={cn(
              "flex-1 rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-medium transition-all hover:bg-muted",
              active ? TONES[tone] : "disabled:opacity-50",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
