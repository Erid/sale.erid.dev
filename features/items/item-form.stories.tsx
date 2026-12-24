import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, mocked } from "storybook/test"
import { categories, collection, lamp, tags } from "@/tests/fixtures"
import { saveItem } from "./actions"
import { ItemForm } from "./item-form"

const meta = {
  component: ItemForm,
  args: { categories, tags, collections: [collection] },
} satisfies Meta<typeof ItemForm>

export default meta
type Story = StoryObj<typeof meta>

export const NewItem: Story = {}

export const Editing: Story = { args: { item: { ...lamp, list_ids: [collection.id] } } }

/** The address is under "Show more details", which opens to show the problem (ITEMS-10). */
export const AddressTaken: Story = {
  beforeEach: () => {
    mocked(saveItem).mockResolvedValue({ error: "slugTaken" })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Name \*/), "Lámpara")
    await userEvent.click(canvas.getByRole("button", { name: "Save Item" }))
    await expect(await canvas.findByText("This slug is already in use.")).toBeVisible()
    await expect(canvas.getByLabelText("Slug")).toHaveValue("lampara")
  },
}
