import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { FulfillmentBadge, PaymentBadge, SaleStateBadge } from "@/features/sales/sale-badges"
import { AVAILABILITY_STATUSES, CONDITIONS } from "@/lib/domain"
import { ConditionBadge } from "./condition-badge"
import { ItemStatusBadge } from "./item-status-badge"

const meta = {} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** Every badge, to compare their colours. */
export const All: Story = {
  render: () => (
    <div className="space-y-4 [&>div]:flex [&>div]:flex-wrap [&>div]:gap-2">
      <div>
        {AVAILABILITY_STATUSES.map((status) => (
          <ItemStatusBadge key={status} status={status} />
        ))}
      </div>
      <div>
        {CONDITIONS.map((condition) => (
          <ConditionBadge key={condition} condition={condition} />
        ))}
      </div>
      <div>
        {(["open", "sold", "cancelled", "refunded"] as const).map((state) => (
          <SaleStateBadge key={state} state={state} />
        ))}
      </div>
      <div>
        <PaymentBadge status="unpaid" />
        <PaymentBadge status="paid" />
        <FulfillmentBadge status="pending_pickup" />
        <FulfillmentBadge status="delivered" />
      </div>
    </div>
  ),
}

export const InSpanish: Story = { ...All, globals: { locale: "es" } }
