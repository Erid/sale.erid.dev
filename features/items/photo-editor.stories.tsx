import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, mocked, screen } from "storybook/test"
import { lamp } from "@/tests/fixtures"
import { setMainPhoto } from "./photo-actions"
import { PhotoEditor } from "./photo-editor"

const meta = {
  component: PhotoEditor,
  args: { itemId: lamp.id, initialPhotos: lamp.images },
} satisfies Meta<typeof PhotoEditor>

export default meta
type Story = StoryObj<typeof meta>

export const Photos: Story = {}

export const WithoutPhotos: Story = { args: { initialPhotos: [] } }

/** A change that can't be saved is undone on screen (ITEMS-15). */
export const SavingFails: Story = {
  beforeEach: () => {
    mocked(setMainPhoto).mockResolvedValue({ error: "failed" })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Set as primary" }))
    await screen.findByText("Failed to save the photos.")
    await expect(canvas.getByRole("button", { name: "Set as primary" })).toBeVisible()
  },
}
