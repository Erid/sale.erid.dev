import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { collection, id, lamp } from "@/tests/fixtures"
import { Home } from "./home"

const meta = {
  component: Home,
  args: {
    collections: [
      collection,
      { ...collection, id: id(402), name: "Garage", item_count: 1, cover_photos: lamp.images },
      { ...collection, id: id(403), name: "Books", item_count: 0, cover_photos: [] },
    ],
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Home>

export default meta
type Story = StoryObj<typeof meta>

export const Collections: Story = {}

/** One collection fills the width on a desktop. */
export const OneCollection: Story = { args: { collections: [collection] } }

export const Empty: Story = { args: { collections: [] } }

export const InSpanish: Story = { globals: { locale: "es" } }
