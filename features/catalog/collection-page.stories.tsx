import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, screen } from "storybook/test"
import { getRouter } from "@storybook/nextjs-vite/navigation.mock"
import { categories, collection, items, tags } from "@/tests/fixtures"
import { CollectionPage } from "./collection-page"
import { NO_FILTERS } from "./filters"

const meta = {
  component: CollectionPage,
  args: { collection, items, categories, tags, filters: NO_FILTERS, crcPerUsd: 450 },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CollectionPage>

export default meta
type Story = StoryObj<typeof meta>

export const AllItems: Story = {}

/** Each filter in use can be removed on its own (CATALOG-9). */
export const Filtered: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("1 of 3 items")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Remove $0–$50 (≈ ₡0–₡23k) filter" }))
    await expect(getRouter().replace).toHaveBeenLastCalledWith(
      expect.stringMatching(/\?category=home&tags=decor$/),
      expect.anything(),
    )
  },
  args: {
    items: items.slice(0, 1),
    filters: { ...NO_FILTERS, category: "home", tags: ["decor"], maxPrice: 50 },
  },
}

export const NoMatches: Story = { args: { items: [], filters: { ...NO_FILTERS, q: "piano" } } }

/** The panel holds every filter, and choosing one changes the address (CATALOG-6, CATALOG-8). Tags have
 * their English names (TAXONOMY-6). */
export const FilterPanel: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Filters" }))
    const wooden = await screen.findByRole("button", { name: "Wooden" })
    await userEvent.click(wooden)
    await expect(JSON.stringify(getRouter().replace.mock.calls)).toContain("tags=wooden")
  },
}

/** Each currency has its own slider, without converting between them (CATALOG-7). */
export const SplitPrices: Story = {
  args: { filters: { ...NO_FILTERS, minUsd: 15, maxCrc: 50_000 } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Filters (1)" }))
    const dollars = await screen.findByRole("slider", { name: "Minimum price in USD" })
    await expect(dollars).toHaveAttribute("aria-valuetext", "$15")
    await expect(screen.queryByText(/Linked at/)).not.toBeInTheDocument()
  },
}

export const OnAPhone: Story = { globals: { viewport: { value: "mobile1" } } }
