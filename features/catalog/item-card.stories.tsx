import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, waitFor } from "storybook/test"
import { lamp, plant, table } from "@/tests/fixtures"
import { ItemCard } from "./item-card"

const meta = {
  component: ItemCard,
  args: { item: lamp },
  decorators: (Story) => (
    <div className="max-w-xs">
      <Story />
    </div>
  ),
} satisfies Meta<typeof ItemCard>

export default meta
type Story = StoryObj<typeof meta>

export const Available: Story = {
  // Also proves that stories find the sample photos.
  play: async ({ canvas }) => {
    const photo = canvas.getByRole<HTMLImageElement>("img")
    await waitFor(() => expect(photo.naturalWidth).toBeGreaterThan(0))
  },
}

/** The card says so when an item is requested or sold (CATALOG-4). */
export const Requested: Story = {
  args: { item: table },
  play: ({ canvas }) => expect(canvas.getByText("Requested")).toBeVisible(),
}

export const Sold: Story = {
  args: { item: plant },
  play: ({ canvas }) => expect(canvas.getAllByText("Sold")[0]).toBeVisible(),
}

export const WithoutPhoto: Story = { args: { item: { ...lamp, images: [] } } }

export const InSpanish: Story = {
  globals: { locale: "es" },
  play: ({ canvas }) => expect(canvas.getByText("Lámpara de pie")).toBeVisible(),
}
