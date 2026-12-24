import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { mocked, screen } from "storybook/test"
import { sales } from "@/tests/fixtures"
import { setPaymentStatus } from "./actions"
import { SalesTable } from "./sales-table"

const meta = {
  component: SalesTable,
  args: { sales: Object.values(sales), total: 5, filter: "all", page: 1, pageSize: 50 },
} satisfies Meta<typeof SalesTable>

export default meta
type Story = StoryObj<typeof meta>

export const EveryState: Story = {}

export const Empty: Story = { args: { sales: [], total: 0, filter: "refunded" } }

/** Someone else changed the sale first (SALES-10). */
export const ChangedMeanwhile: Story = {
  args: { sales: [sales.unpaid], total: 1 },
  beforeEach: () => {
    mocked(setPaymentStatus).mockResolvedValue({ error: "changed" })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getAllByRole("button", { name: "Mark Paid" })[0])
    await screen.findByText(/This record changed since/)
  },
}

export const OnAPhone: Story = { globals: { viewport: { value: "mobile1" } } }
