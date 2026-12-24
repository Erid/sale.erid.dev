import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, screen } from "storybook/test"
import { categories } from "@/tests/fixtures"
import { TaxonomyManager } from "./taxonomy-manager"

const meta = {
  component: TaxonomyManager,
  args: {
    kind: "categories",
    terms: categories.map((category, index) => ({ ...category, item_count: index })),
  },
} satisfies Meta<typeof TaxonomyManager>

export default meta
type Story = StoryObj<typeof meta>

export const Categories: Story = {}

export const NoTags: Story = { args: { kind: "tags", terms: [] } }

/** Deleting one in use says how many items it affects. */
export const DeletingOneInUse: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getAllByRole("button", { name: "Delete" })[2])
    await expect(await screen.findByRole("alertdialog")).toHaveTextContent("used by 2 items")
  },
}
