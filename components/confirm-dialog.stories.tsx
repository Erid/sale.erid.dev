import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn, mocked, screen, waitFor } from "storybook/test"
import { ConfirmDialog } from "./confirm-dialog"

const meta = {
  component: ConfirmDialog,
  args: {
    open: true,
    title: "Delete collection",
    description: 'Are you sure you want to delete "Garage"?',
    confirmLabel: "Delete",
    cancelLabel: "Cancel",
    onConfirm: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof ConfirmDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Confirming: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }))
    await expect(args.onConfirm).toHaveBeenCalledOnce()
    await expect(args.onClose).toHaveBeenCalledOnce()
  },
}

/** Escape closes it without confirming. */
export const WithDetails: Story = {
  args: { children: <p className="text-sm">Its 3 items stay in the inventory.</p> },
  play: async ({ args, userEvent }) => {
    await screen.findByRole("alertdialog")
    await userEvent.keyboard("{Escape}")
    await expect(args.onClose).toHaveBeenCalledOnce()
    await expect(args.onConfirm).not.toHaveBeenCalled()
  },
}

/** It waits for the action: neither Escape nor a second click does anything until it ends. */
export const Deleting: Story = {
  args: { destructive: true },
  play: async ({ args, userEvent }) => {
    const action = Promise.withResolvers<void>()
    mocked(args.onConfirm).mockReturnValue(action.promise)
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }))
    await expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled()
    await expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    await userEvent.keyboard("{Escape}")
    await expect(args.onClose).not.toHaveBeenCalled()

    action.resolve()
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce())
    await expect(args.onConfirm).toHaveBeenCalledOnce()
    await expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled()
  },
}
