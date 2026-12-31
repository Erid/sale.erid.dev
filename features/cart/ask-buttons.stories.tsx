import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, mocked, screen } from "storybook/test"
import { lamp } from "@/tests/fixtures"
import { AskButtons } from "./ask-buttons"
import { requestCheckout } from "./requests"

const meta = {
  component: AskButtons,
  args: { itemId: lamp.id, listSlug: "casa-escazu", isAvailable: true },
  decorators: (Story) => (
    <div className="max-w-sm">
      <Story />
    </div>
  ),
} satisfies Meta<typeof AskButtons>

export default meta
type Story = StoryObj<typeof meta>

/** What the site shows today. */
export const WhatsApp: Story = {
  play: async ({ canvas, userEvent }) => {
    mocked(requestCheckout).mockResolvedValue(null)
    await userEvent.click(canvas.getByRole("button", { name: "Ask on WhatsApp" }))
    await expect(await screen.findByText("Couldn't open WhatsApp. Please try again.")).toBeVisible()
  },
}

/** Ready for collections that choose Telegram, or both (#14). */
export const Telegram: Story = { args: { channels: ["telegram"] } }

export const Both: Story = { args: { channels: ["whatsapp", "telegram"] } }

/** In the bar at the bottom of a phone. */
export const Compact: Story = { args: { compact: true } }

export const CompactWithBoth: Story = {
  args: { compact: true, channels: ["whatsapp", "telegram"] },
  play: ({ canvas }) =>
    expect(canvas.getByRole("button", { name: "Ask on Telegram" })).toBeVisible(),
}

export const Unavailable: Story = {
  args: { isAvailable: false },
  play: ({ canvas }) =>
    expect(canvas.getByRole("button", { name: "Ask on WhatsApp" })).toBeDisabled(),
}
