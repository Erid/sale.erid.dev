import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, screen, within } from "storybook/test"
import { lamp, plant, table } from "@/tests/fixtures"
import { ItemDetails } from "./item-details"
import { rememberCollection } from "./last-collection"

const lists = [{ slug: "casa-escazu", name: "Casa en Escazú" }]

const meta = {
  component: ItemDetails,
  args: { item: { ...lamp, lists } },
  parameters: { layout: "fullscreen" },
  beforeEach: () => sessionStorage.clear(),
} satisfies Meta<typeof ItemDetails>

export default meta
type Story = StoryObj<typeof meta>

/** The area opens on a map (CATALOG-18). */
export const Available: Story = {
  play: ({ canvas }) =>
    expect(canvas.getByRole("link", { name: /General pickup area/ })).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=Guachipel%C3%ADn%2C%20Escaz%C3%BA",
    ),
}

/** Whoever opens a shared link can go on to every collection the item is in (CATALOG-17). */
export const InTwoCollections: Story = {
  args: { item: { ...lamp, lists: [...lists, { slug: "plantas", name: "Plantas y sala" }] } },
  play: async ({ canvas }) => {
    const links = within(canvas.getByRole("navigation", { name: "Listed in collections:" }))
    await expect(links.getAllByRole("link")).toHaveLength(2)
  },
}

/** After browsing a collection, the way back keeps its filters (CATALOG-16). */
export const FromACollection: Story = {
  beforeEach: () =>
    rememberCollection({
      slug: "casa-escazu",
      search: "?category=home&maxPrice=50",
      filterCount: 2,
      locale: "en",
    }),
  play: ({ canvas }) =>
    expect(
      canvas.getByRole("link", { name: "Back to Casa en Escazú 2 filters kept" }),
    ).toHaveAttribute("href", "/en/l/casa-escazu?category=home&maxPrice=50"),
}

/** The description takes the place of the photo. */
export const WithoutPhoto: Story = { args: { item: { ...lamp, images: [], lists } } }

export const OnAPhone: Story = { globals: { viewport: { value: "mobile1" } } }

/** With a link and a price, it shows what buying it here saves (CATALOG-12). */
export const ComparedWithNew: Story = {
  args: {
    item: {
      ...lamp,
      lists,
      comparison_url: "https://example.com/lamp",
      comparison_price: 90,
    },
  },
  play: ({ canvas }) => expect(canvas.getByText("Save 50%")).toBeVisible(),
}

export const Requested: Story = { args: { item: { ...table, lists } } }

/** Without an English name, the Spanish one is shown (CATALOG-10). */
export const SoldWithoutTranslation: Story = {
  args: { item: { ...plant, lists } },
  play: ({ canvas }) => expect(canvas.getByRole("heading", { name: "Monstera" })).toBeVisible(),
}

/** Only a seller sees an item that is in no public collection (CATALOG-14). */
export const NotPublic: Story = {
  args: { item: { ...lamp, images: [], lists: [] } },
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
