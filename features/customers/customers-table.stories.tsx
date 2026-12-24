import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect } from "storybook/test"
import { ana, luis } from "@/tests/fixtures"
import { CustomersTable } from "./customers-table"

const meta = {
  component: CustomersTable,
  args: {
    search: "",
    customers: [
      {
        ...ana,
        active_count: 1,
        sold_count: 2,
        cancelled_count: 1,
        last_activity_at: "2026-12-01T15:00:00Z",
      },
      { ...luis, active_count: 0, sold_count: 0, cancelled_count: 0, last_activity_at: null },
    ],
  },
} satisfies Meta<typeof CustomersTable>

export default meta
type Story = StoryObj<typeof meta>

/** Each phone can be called or written to (CUSTOMERS-5). */
export const Customers: Story = {
  play: async ({ canvas }) => {
    const addresses = canvas.getAllByRole<HTMLAnchorElement>("link").map((link) => link.href)
    const digits = ana.phone.replace(/\D/g, "")
    await expect(addresses.some((href) => href.startsWith("tel:"))).toBe(true)
    await expect(addresses.some((href) => href.includes(`wa.me/${digits}`))).toBe(true)
  },
}

export const NoCustomers: Story = { args: { customers: [] } }

export const NoMatches: Story = { args: { customers: [], search: "Zoe" } }
