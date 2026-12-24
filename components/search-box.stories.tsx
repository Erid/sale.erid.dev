import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn, waitFor } from "storybook/test"
import { SearchBox } from "./search-box"

const meta = {
  component: SearchBox,
  args: { placeholder: "Search items...", value: "", onSearch: fn() },
} satisfies Meta<typeof SearchBox>

export default meta
type Story = StoryObj<typeof meta>

/** "/" moves the cursor here, and the search waits until typing stops. */
export const Typing: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.keyboard("/")
    await expect(canvas.getByRole("textbox")).toHaveFocus()
    await userEvent.keyboard("lamp")
    await waitFor(() => expect(args.onSearch).toHaveBeenCalledWith("lamp"))
    await expect(args.onSearch).toHaveBeenCalledOnce()
  },
}

export const Clearing: Story = {
  args: { value: "lamp" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Clear search" }))
    await expect(args.onSearch).toHaveBeenCalledWith("")
  },
}
