import { z } from "zod"
import { slugSchema } from "@/lib/slug"

/** Categories and tags have the same fields and screens. An item has one category and many tags. */
export const taxonomyKindSchema = z.enum(["categories", "tags"])

export type TaxonomyKind = z.infer<typeof taxonomyKindSchema>

// Messages are keys of `validation` in messages/*.json. FormMessage translates them.
export const termSchema = z.object({
  name: z.string().min(1, "spanishNameRequired").max(200, "nameTooLong"),
  name_en: z.string().trim().max(200, "nameTooLong"),
  slug: slugSchema,
})

export type TermInput = z.infer<typeof termSchema>
