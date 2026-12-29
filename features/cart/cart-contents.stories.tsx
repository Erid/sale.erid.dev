import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn, mocked, screen } from "storybook/test"
import { id, lamp, plant, table } from "@/tests/fixtures"
import { CartContents } from "./cart-contents"
import type { CartItem } from "./queries"
import { loadCartItems, openChat, requestCheckout } from "./requests"
import { useCart } from "./store"

const lampInCart = inCart(lamp)
const deskInCart: CartItem = {
  ...inCart(table),
  details: { ...inCart(table).details!, name_en: "Desk", availability_status: "available" },
}
const soldInCart = inCart(plant)

const meta = {
  component: CartContents,
  args: { onDone: fn() },
  // The drawer that holds it.
  decorators: (Story) => (
    <div className="flex h-[36rem] max-w-sm flex-col bg-popover">
      <Story />
    </div>
  ),
} satisfies Meta<typeof CartContents>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}

/** Each currency has its own total (CART-6). */
export const TwoCurrencies: Story = {
  beforeEach: () => fill(lampInCart, deskInCart),
  play: async ({ args, canvas, userEvent }) => {
    mocked(requestCheckout).mockResolvedValue({ url: "https://wa.me/", unavailable: [] })
    await canvas.findByText("Floor lamp")
    // Each amount appears beside its item and again as a total.
    await expect(canvas.getAllByText("$45")).toHaveLength(2)
    await expect(canvas.getAllByText(/₡/)).toHaveLength(2)
    await userEvent.click(canvas.getByRole("button", { name: "Send WhatsApp Request" }))
    await expect(openChat).toHaveBeenCalledWith("https://wa.me/")
    await expect(args.onDone).toHaveBeenCalledOnce()
  },
}

/** Items that can't be requested stay listed but don't count (CART-5). */
export const SomeUnavailable: Story = {
  beforeEach: () => fill(lampInCart, soldInCart, { id: id(109), details: null }),
  play: async ({ canvas }) => {
    const warning = await canvas.findByText("Some items in your cart are no longer available.")
    await expect(warning).toBeVisible()
    await expect(canvas.getByText("No longer available")).toBeVisible()
    // The lamp and the total.
    await expect(canvas.getAllByText("$45")).toHaveLength(2)
  },
}

/** The buyer decides what to do about items that sold in the meantime (CART-8). */
export const Review: Story = {
  beforeEach: () => fill(lampInCart, deskInCart),
  play: async ({ canvas, userEvent }) => {
    mocked(requestCheckout).mockResolvedValue({
      url: "https://wa.me/",
      unavailable: [
        { ...deskInCart, details: { ...deskInCart.details!, availability_status: "sold" } },
      ],
    })
    await canvas.findByText("Desk")
    await userEvent.click(canvas.getByRole("button", { name: "Send WhatsApp Request" }))
    await expect(await screen.findByRole("alertdialog")).toHaveTextContent("Desk (sold)")
  },
}

/** A buyer who has checked out too often is asked to wait, and keeps the cart (CART-13). */
export const Limited: Story = {
  beforeEach: () => fill(lampInCart),
  play: async ({ args, canvas, userEvent }) => {
    mocked(requestCheckout).mockResolvedValue("limited")
    await canvas.findByText("Floor lamp")
    await userEvent.click(canvas.getByRole("button", { name: "Send WhatsApp Request" }))
    await expect(await screen.findByText(/^Too many requests/)).toBeVisible()
    await expect(openChat).not.toHaveBeenCalled()
    await expect(args.onDone).not.toHaveBeenCalled()
    await expect(canvas.getByText("Floor lamp")).toBeVisible()
  },
}

export const FailedToLoad: Story = {
  beforeEach: () => {
    fill(lampInCart)
    mocked(loadCartItems).mockResolvedValue(null)
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Couldn't load your cart.")).toBeVisible()
  },
}

function fill(...items: CartItem[]) {
  mocked(loadCartItems).mockResolvedValue(items)
  for (const { id } of items) useCart.getState().add(id, ["casa-escazu"])
}

function inCart(item: typeof lamp): CartItem {
  return { id: item.id, details: { ...item, photo: item.images[0] } }
}
