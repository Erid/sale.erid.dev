import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, screen } from "storybook/test"
import { getRouter } from "@storybook/nextjs-vite/navigation.mock"
import { categories, collection, items, tags } from "@/tests/fixtures"
import { CollectionPage } from "./collection-page"
import { NO_FILTERS } from "./filters"

const meta = {
  component: CollectionPage,
  args: { collection, items, categories, tags, filters: NO_FILTERS },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CollectionPage>

export default meta
type Story = StoryObj<typeof meta>

export const AllItems: Story = {}

/** Each filter in use can be removed on its own (CATALOG-9). */
export const Filtered: Story = {
  args: {
    items: items.slice(0, 1),
    filters: { ...NO_FILTERS, category: "home", tags: ["decor"], maxUsd: 50 },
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

export const OnAPhone: Story = { globals: { viewport: { value: "mobile1" } } }
