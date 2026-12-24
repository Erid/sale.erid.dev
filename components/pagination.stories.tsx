import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn } from "storybook/test"
import { Pagination } from "./pagination"

const meta = {
  component: Pagination,
  args: { page: 1, pageSize: 50, total: 120, onPageChange: fn() },
} satisfies Meta<typeof Pagination>

export default meta
type Story = StoryObj<typeof meta>

export const FirstPage: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText("1–50 of 120")).toBeVisible()
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled()
    await userEvent.click(canvas.getByRole("button", { name: "Next" }))
    await expect(args.onPageChange).toHaveBeenCalledWith(2)
  },
}

export const LastPage: Story = {
  args: { page: 3 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("101–120 of 120")).toBeVisible()
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled()
  },
}
