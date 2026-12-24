import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, mocked } from "storybook/test"
import { importItems } from "./actions"
import { ItemsImport } from "./items-import"

const csv = new File(["name,price\nLamp,20\nDesk,cheap\n"], "items.csv", { type: "text/csv" })

const meta = {
  component: ItemsImport,
} satisfies Meta<typeof ItemsImport>

export default meta
type Story = StoryObj<typeof meta>

export const Start: Story = {}

/** Valid rows are created, and the others say what is wrong with them (ITEMS-5). */
export const SomeRowsSkipped: Story = {
  beforeEach: () => {
    mocked(importItems).mockResolvedValue([
      { imported: true, problems: [] },
      { imported: false, problems: ["Price must be 0 or more."] },
    ])
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.upload(canvasElement.querySelector("input[type=file]")!, csv)
    await userEvent.click(canvas.getByRole("button", { name: "Import" }))
    await expect(await canvas.findByText("1 item imported.")).toBeVisible()
    await expect(canvas.getByText(/Price must be 0 or more/)).toBeVisible()
  },
}
