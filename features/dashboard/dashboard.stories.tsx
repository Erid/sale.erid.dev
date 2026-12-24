import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect } from "storybook/test"
import { collection, sales } from "@/tests/fixtures"
import { Dashboard } from "./dashboard"

const nothing = { USD: 0, CRC: 0 }

const meta = {
  component: Dashboard,
  args: {
    totals: {
      items: 12,
      available: 8,
      requested: 1,
      sold: 3,
      customers: 2,
      itemsByCurrency: { USD: 7, CRC: 5 },
      collected: { USD: 120, CRC: 85000 },
      toCollect: { USD: 45, CRC: 0 },
      toDeliver: nothing,
    },
    followUps: [sales.request, sales.unpaid],
    revenue: [{ id: collection.id, name: collection.name, paidRevenue: { USD: 120, CRC: 85000 } }],
  },
} satisfies Meta<typeof Dashboard>

export default meta
type Story = StoryObj<typeof meta>

/** The counts by currency are part of the summary (DASHBOARD-1). */
export const WithFollowUps: Story = {
  play: ({ canvas }) => expect(canvas.getByText(/12 items · 7 USD · 5 CRC/)).toBeVisible(),
}

export const NothingYet: Story = {
  args: {
    totals: {
      items: 0,
      available: 0,
      requested: 0,
      sold: 0,
      customers: 0,
      itemsByCurrency: nothing,
      collected: nothing,
      toCollect: nothing,
      toDeliver: nothing,
    },
    followUps: [],
    revenue: [],
  },
}
