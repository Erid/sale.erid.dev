import type { Meta, StoryObj } from "@storybook/nextjs-vite"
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
