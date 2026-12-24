import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, mocked } from "storybook/test"
import { collection, items } from "@/tests/fixtures"
import { saveCollection } from "./actions"
import { CollectionEditor } from "./collection-editor"

const meta = {
  component: CollectionEditor,
  args: { items },
} satisfies Meta<typeof CollectionEditor>

export default meta
type Story = StoryObj<typeof meta>

export const NewCollection: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save Collection" }))
    await expect(await canvas.findByText("Name is required.")).toBeVisible()
  },
}

export const Editing: Story = {
  args: {
    collection: {
      ...collection,
      whatsapp_phone: "+12025550100",
      item_ids: items.map((item) => item.id),
    },
  },
}

/** Reported next to the field (COLLECTIONS-7). */
export const AddressTaken: Story = {
  args: { collection: { ...collection, whatsapp_phone: "+12025550100", item_ids: [] } },
  beforeEach: () => {
    mocked(saveCollection).mockResolvedValue({ error: "slugTaken" })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save Collection" }))
    await expect(await canvas.findByText("This slug is already in use.")).toBeVisible()
  },
}
