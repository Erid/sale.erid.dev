import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, mocked, screen } from "storybook/test"
import { ana, lamp, sales } from "@/tests/fixtures"
import { searchCustomers } from "@/features/customers/actions"
import { requestItem } from "./actions"
import { ItemPanel } from "./item-panel"

const meta = {
  component: ItemPanel,
  args: { itemId: lamp.id, availability: "available" },
} satisfies Meta<typeof ItemPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Available: Story = { play: open }

export const Requested: Story = {
  args: { availability: "requested", sale: sales.request },
  play: open,
}

/** A sale that is paid and delivered can only be refunded (SALES-5). */
export const Completed: Story = {
  args: { availability: "sold", sale: sales.complete },
  play: async (context) => {
    await open(context)
    await expect(context.canvas.getByRole("button", { name: "Refund" })).toBeEnabled()
    await expect(context.canvas.getByRole("button", { name: "Requested" })).toBeDisabled()
  },
}

export const RequestForExistingCustomer: Story = {
  beforeEach: () => {
    mocked(searchCustomers).mockResolvedValue([ana])
    mocked(requestItem).mockResolvedValue({})
  },
  play: async (context) => {
    await open(context)
    const { canvas, userEvent } = context
    await userEvent.click(canvas.getByRole("button", { name: "Requested" }))
    await expect(await screen.findByRole("dialog")).toHaveTextContent("Mark as Requested")
  },
}

async function open({ canvas, userEvent }: Parameters<NonNullable<Story["play"]>>[0]) {
  await userEvent.click(canvas.getByRole("button", { name: "Admin Panel" }))
}
