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

/** Everything that needs the seller is in one list, whose tabs count each kind (DASHBOARD-6). */
export const WithFollowUps: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/^12 items \(7 USD · 5 CRC\) · 2 customers$/)).toBeVisible()
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3)

    await userEvent.click(canvas.getByRole("button", { name: "Unpaid (1)" }))
    await expect(canvas.getByText("Awaiting payment")).toBeVisible()
    await expect(canvas.queryByText("New request")).toBeNull()

    await userEvent.click(canvas.getByRole("button", { name: "To deliver (0)" }))
    await expect(canvas.getByText("Nothing is waiting here.")).toBeVisible()
  },
}

export const OnAPhone: Story = { globals: { viewport: { value: "mobile1" } } }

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
