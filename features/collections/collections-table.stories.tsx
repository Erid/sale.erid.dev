import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { collection, id } from "@/tests/fixtures"
import { CollectionsTable } from "./collections-table"

const meta = {
  component: CollectionsTable,
  args: {
    collections: [collection, { ...collection, id: id(402), name: "Garage", is_public: false }],
    revenue: [{ id: collection.id, name: collection.name, paidRevenue: { USD: 45, CRC: 85000 } }],
    locale: "en",
  },
} satisfies Meta<typeof CollectionsTable>

export default meta
type Story = StoryObj<typeof meta>

export const PublicAndPrivate: Story = {}

export const Empty: Story = { args: { collections: [], revenue: [] } }
