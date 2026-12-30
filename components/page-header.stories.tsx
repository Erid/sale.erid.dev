import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect } from "storybook/test"
import { Button } from "@/components/ui/button"
import { PageHeader } from "./page-header"

const meta = {
  component: PageHeader,
  args: { title: "Customers" },
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const TitleOnly: Story = {
  play: ({ canvas }) =>
    expect(canvas.getByRole("heading", { level: 1, name: "Customers" })).toBeVisible(),
}

export const WithDescriptionAndAction: Story = {
  args: { description: "12 customers", action: <Button>New Customer</Button> },
}

export const OnAPhone: Story = {
  args: {
    title: "Bulk import",
    description: "Every request and sale, with what is still pending.",
    action: <Button>New Customer</Button>,
  },
  globals: { viewport: { value: "mobile1" } },
}
