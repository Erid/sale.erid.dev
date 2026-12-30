import { z } from "zod"
import { phoneSchema } from "@/lib/phone-utils"
import { slugSchema } from "@/lib/slug"

// Messages are keys of `validation` in messages/*.json. FormMessage translates them.
export const collectionSchema = z.object({
  name: z.string().min(1, "nameRequired"),
  slug: slugSchema,
  description: z.string(),
  is_public: z.boolean(),
  show_sold_items: z.boolean(),
  whatsapp_phone: phoneSchema,
  /** In the order they appear in the collection. */
  item_ids: z.array(z.uuid()),
})

export type CollectionInput = z.infer<typeof collectionSchema>
