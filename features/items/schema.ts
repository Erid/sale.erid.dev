import { z } from "zod"
import { CONDITIONS, CURRENCIES } from "@/lib/domain"
import { slugSchema } from "@/lib/slug"

// Messages are keys of `validation` in messages/*.json. FormMessage translates them.

const name = z.string("nameRequired").min(1, "nameRequired").max(200, "nameTooLong")
// Inputs hold text, so numbers may arrive as text. An empty one counts as 0.
const price = z.coerce.number<number | string>("priceInvalid").min(0, "priceInvalid")
const quantity = z.coerce
  .number<number | string>("quantityInvalid")
  .int("quantityInvalid")
  .min(0, "quantityInvalid")
const condition = z.enum(CONDITIONS, "conditionInvalid")
const currency = z.enum(CURRENCIES, "currencyInvalid")
const empty = z.literal("")
// The item page links to it, so a scheme that runs code, such as `javascript:`, must not get in.
const webAddress = z.url({ protocol: /^https?$/, error: "urlInvalid" })

/** The item form. Optional fields the seller leaves out are empty text. */
export const itemSchema = z.object({
  name,
  name_en: z.string().max(200, "nameTooLong"),
  slug: slugSchema,
  description: z.string(),
  description_en: z.string(),
  price,
  currency,
  quantity,
  condition,
  category_id: z.uuid().nullable(),
  location_area: z.string(),
  comparison_url: z.union([empty, webAddress], "urlInvalid"),
  comparison_price: z.union([empty, price], "priceInvalid"),
  tag_ids: z.array(z.uuid()),
  list_ids: z.array(z.uuid()),
})

export type ItemInput = z.input<typeof itemSchema>

/** A photo whose file is already in storage. */
export const photoSchema = z.object({
  item_id: z.uuid(),
  storage_path: z.string().min(1),
  width: z.int().positive(),
  height: z.int().positive(),
})

export type PhotoInput = z.infer<typeof photoSchema>

/** One row of an imported CSV file. Empty cells are left out, so the defaults apply to them. */
export const csvRowSchema = z.preprocess(
  withoutEmptyCells,
  z.object({
    name,
    description: z.string().optional(),
    price: price.default(0),
    currency: currency.default("USD"),
    quantity: quantity.default(1),
    condition: condition.default("good"),
    location_area: z.string().optional(),
    comparison_url: webAddress.optional(),
    /** Addresses of photos, separated by "|". */
    image_url: z.string().default(""),
  }),
)

export type CsvRow = Record<string, string>

function withoutEmptyCells(row: unknown) {
  if (typeof row !== "object" || row === null) return row
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value !== ""))
}
