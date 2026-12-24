import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn, mocked } from "storybook/test"
import { saveTerm } from "./actions"
import { TermForm } from "./term-form"

const meta = {
  component: TermForm,
  args: { kind: "tags", onSaved: fn(), onCancel: fn() },
} satisfies Meta<typeof TermForm>

export default meta
type Story = StoryObj<typeof meta>

/** The address follows the name, and one already in use is reported next to it. */
export const AddressTaken: Story = {
  beforeEach: () => {
    mocked(saveTerm).mockResolvedValue({ error: "slugTaken" })
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Name \(Spanish\)/), "Madera")
    await expect(canvas.getByLabelText(/^Slug/)).toHaveValue("madera")
    await userEvent.click(canvas.getByRole("button", { name: "Save Tag" }))
    await expect(await canvas.findByText("This slug is already in use.")).toBeVisible()
    await expect(args.onSaved).not.toHaveBeenCalled()
  },
}
