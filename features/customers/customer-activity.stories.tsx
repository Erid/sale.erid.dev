import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { sales } from "@/tests/fixtures"
import { CustomerActivity } from "./customer-activity"

const meta = {
  component: CustomerActivity,
  args: { records: Object.values(sales) },
} satisfies Meta<typeof CustomerActivity>

export default meta
type Story = StoryObj<typeof meta>

export const EveryGroup: Story = {}

export const Nothing: Story = { args: { records: [] } }
