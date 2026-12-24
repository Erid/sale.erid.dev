import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { fn } from "storybook/test"
import { EmptyState } from "./empty-state"

const meta = {
  component: EmptyState,
  args: { title: "No items match your filters." },
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

export const TitleOnly: Story = {}

export const WithActions: Story = {
  args: {
    description: "Try adjusting your search or clearing filters.",
    action: { label: "Clear filters", onClick: fn() },
    secondaryAction: { label: "Back to collections", onClick: fn() },
  },
}
