import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect } from "storybook/test"
import { sales } from "@/tests/fixtures"
import { ItemHistory } from "./item-history"

const meta = {
  component: ItemHistory,
  args: { sales: [sales.request, sales.refunded, sales.cancelled, sales.complete] },
} satisfies Meta<typeof ItemHistory>

export default meta
type Story = StoryObj<typeof meta>

/** Every record, with who it was for and when (SALES-11). */
export const EveryState: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link", { name: "Ana Solano" })).not.toHaveLength(0)
    await expect(canvas.getAllByText(/Dec 1, 2026/)).toHaveLength(4)
    for (const state of ["Requested", "Refunded", "Cancelled", "Sold"]) {
      await expect(canvas.getByText(state)).toBeVisible()
    }
  },
}
