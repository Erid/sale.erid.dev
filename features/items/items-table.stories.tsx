import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, mocked, screen } from "storybook/test"
import { ana, categories, items } from "@/tests/fixtures"
import { deleteItem } from "./actions"
import { ItemsTable } from "./items-table"

const rows = items.map((item, index) => ({
  ...item,
  customer: index === 1 ? ana : null,
  sales_count: index,
}))
const noFilters = { q: "", category: "", availability: "all" as const }

const meta = {
  component: ItemsTable,
  args: { items: rows, total: 120, page: 1, pageSize: 50, filters: noFilters, categories },
} satisfies Meta<typeof ItemsTable>

export default meta
type Story = StoryObj<typeof meta>

export const FirstPage: Story = {}

export const NoItems: Story = { args: { items: [], total: 0 } }

export const NoMatches: Story = {
  args: { items: [], total: 0, filters: { ...noFilters, q: "piano" } },
}

/** Deleting warns about the sales that go too (ITEMS-3), and a failure is explained. */
export const DeletingFails: Story = {
  beforeEach: () => {
    mocked(deleteItem).mockResolvedValue({ error: "failed" })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getAllByRole("button", { name: "Actions" })[2])
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }))
    const dialog = await screen.findByRole("alertdialog")
    await expect(dialog).toHaveTextContent("2 requests and sales")
    await userEvent.click(screen.getByRole("button", { name: "Delete" }))
    await screen.findByText("Failed to delete item.")
  },
}

export const OnAPhone: Story = { globals: { viewport: { value: "mobile1" } } }
