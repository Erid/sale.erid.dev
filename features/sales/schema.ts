import { z } from "zod"
import { customerSchema } from "@/features/customers/schema"

/** Who asks for an item: a customer by id, or the details of a new one. */
export const requestSchema = z.object({
  item_id: z.uuid(),
  customer: z.union([z.object({ id: z.uuid() }), customerSchema]),
  notes: z.string().trim(),
})

export type RequestInput = z.infer<typeof requestSchema>

/** Keys of `admin.saleErrors` in messages/*.json. */
export type SaleError = "alreadyRequested" | "alreadySold" | "phoneTaken" | "changed" | "failed"
