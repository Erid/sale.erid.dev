import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, mocked, screen } from "storybook/test"
import { ana } from "@/tests/fixtures"
import { deleteCustomer, saveCustomer } from "./actions"
import { CustomerForm } from "./customer-form"

const meta = {
  component: CustomerForm,
  args: { customer: ana },
} satisfies Meta<typeof CustomerForm>

export default meta
type Story = StoryObj<typeof meta>

export const NewCustomer: Story = {
  args: { customer: undefined },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))
    await expect(await canvas.findByText("Name is required.")).toBeVisible()
  },
}

/** What the seller typed stays (CUSTOMERS-2). */
export const PhoneTaken: Story = {
  beforeEach: () => {
    mocked(saveCustomer).mockResolvedValue({ error: "phoneTaken" })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Name/), " Mora")
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))
    await expect(await canvas.findByText("This phone number is already registered.")).toBeVisible()
    await expect(canvas.getByLabelText(/^Name/)).toHaveValue("Ana Solano Mora")
  },
}

/** Someone with history can't be deleted (CUSTOMERS-8). */
export const DeletingRefused: Story = {
  beforeEach: () => {
    mocked(deleteCustomer).mockResolvedValue({ error: "hasHistory" })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Delete" }))
    const dialog = await screen.findByRole("alertdialog")
    await userEvent.click(
      [...dialog.querySelectorAll("button")].find((button) => button.textContent === "Delete")!,
    )
    await screen.findByText("Cannot delete a customer with transaction history.")
  },
}
