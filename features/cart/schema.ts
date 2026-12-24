import { z } from "zod"

export const MAX_ITEMS = 50

/** The items a buyer has chosen from one collection. */
export const selectionSchema = z.object({
  listSlug: z.string().min(1).max(100),
  itemIds: z.array(z.uuid()).min(1).max(MAX_ITEMS),
})

export const checkoutSchema = selectionSchema.extend({
  locale: z.enum(["en", "es"]).default("en"),
})

export type Selection = z.infer<typeof selectionSchema>
export type CheckoutInput = z.infer<typeof checkoutSchema>
