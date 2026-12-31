import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, screen } from "storybook/test"
import { id, lamp } from "@/tests/fixtures"
import { AddToCartButton } from "./add-to-cart-button"
import { useCart } from "./store"

const meta = {
  component: AddToCartButton,
  args: { itemId: lamp.id, listSlugs: ["casa-escazu"], isAvailable: true },
} satisfies Meta<typeof AddToCartButton>

export default meta
type Story = StoryObj<typeof meta>

export const AddAndRemove: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add to Cart" }))
    await userEvent.click(await canvas.findByRole("button", { name: "In Cart · Remove" }))
    await expect(canvas.getByRole("button", { name: "Add to Cart" })).toBeVisible()
  },
}

export const NotAvailable: Story = { args: { isAvailable: false } }

/** Replacing a cart from another collection asks first (CART-3). */
export const OtherCollection: Story = {
  beforeEach: () => {
    useCart.getState().add(id(109), ["garage"])
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add to Cart" }))
    await userEvent.click(await screen.findByRole("button", { name: "Clear and add" }))
    await expect(useCart.getState().entries).toEqual([{ itemId: lamp.id, listSlug: "casa-escazu" }])
  },
}
