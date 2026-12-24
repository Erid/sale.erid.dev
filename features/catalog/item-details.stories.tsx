import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, screen } from "storybook/test"
import { lamp, plant, table } from "@/tests/fixtures"
import { ItemDetails } from "./item-details"

const meta = {
  component: ItemDetails,
  args: { item: { ...lamp, listSlugs: ["casa-escazu"] } },
} satisfies Meta<typeof ItemDetails>

export default meta
type Story = StoryObj<typeof meta>

export const Available: Story = {}

/** With a link and a price, it shows what buying it here saves (CATALOG-12). */
export const ComparedWithNew: Story = {
  args: {
    item: {
      ...lamp,
      listSlugs: ["casa-escazu"],
      comparison_url: "https://example.com/lamp",
      comparison_price: 90,
    },
  },
  play: ({ canvas }) => expect(canvas.getByText("Save 50%")).toBeVisible(),
}

export const Requested: Story = { args: { item: { ...table, listSlugs: ["casa-escazu"] } } }

/** Without an English name, the Spanish one is shown (CATALOG-10). */
export const SoldWithoutTranslation: Story = {
  args: { item: { ...plant, listSlugs: ["casa-escazu"] } },
  play: ({ canvas }) => expect(canvas.getByRole("heading", { name: "Monstera" })).toBeVisible(),
}

/** Only a seller sees an item that is in no public collection (CATALOG-14). */
export const NotPublic: Story = {
  args: { item: { ...lamp, images: [], listSlugs: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Buyers can't see this item/)).toBeVisible()
    await expect(canvas.queryByRole("button", { name: "Add to Cart" })).toBeNull()
  },
}

export const EnlargedPhoto: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Enlarge photo" }))
    const dialog = await screen.findByRole("dialog")
    await expect(dialog).toHaveTextContent("Image 1 of 2")
  },
}

export const InSpanish: Story = { globals: { locale: "es" } }
