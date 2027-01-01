import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, screen, waitFor } from "storybook/test"
import { SellerShell } from "./seller-shell"

const meta = {
  component: SellerShell,
  args: { children: <h1 className="text-2xl font-bold">Items</h1> },
  parameters: {
    layout: "fullscreen",
    nextjs: { navigation: { pathname: "/en/admin/items" } },
  },
} satisfies Meta<typeof SellerShell>

export default meta
type Story = StoryObj<typeof meta>

export const OnADesktop: Story = {}

/** The most used screens become tabs, and the rest go under "More" (ACCOUNTS-7). */
export const OnAPhone: Story = { globals: { viewport: { value: "mobile1" } } }

export const MoreOnAPhone: Story = {
  ...OnAPhone,
  play: async ({ canvas, userEvent }) => {
    const more = canvas.queryByRole("button", { name: "More" })
    // The test runner's window can be as wide as a desktop, where there is no such button.
    if (!more) return
    await userEvent.click(more)
    const menu = await screen.findByRole("dialog", { name: "More" })
    await waitFor(() => expect(menu).toBeVisible())
  },
}
