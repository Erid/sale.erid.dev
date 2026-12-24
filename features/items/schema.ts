import { z } from "zod"

/** One row of an imported CSV file. Empty cells are left out, so the defaults apply to them. */
export const csvRowSchema = z.preprocess(
  withoutEmptyCells,
  // Messages are keys of `validation` in messages/*.json.
  z.object({
    name: z.string("nameRequired").max(200, "nameTooLong"),
    description: z.string().optional(),
    price: z.coerce.number("priceInvalid").min(0, "priceInvalid").default(0),
    currency: z.enum(["USD", "CRC"], "currencyInvalid").default("USD"),
    quantity: z.coerce
      .number("quantityInvalid")
      .int("quantityInvalid")
      .min(0, "quantityInvalid")
      .default(1),
    condition: z
      .enum(["new", "like_new", "excellent", "good", "fair", "needs_repair"], "conditionInvalid")
      .default("good"),
    location_area: z.string().optional(),
    comparison_url: z.url("urlInvalid").optional(),
    /** Addresses of photos, separated by "|". */
    image_url: z.string().default(""),
  }),
)

export type CsvRow = Record<string, string>

function withoutEmptyCells(row: unknown) {
  if (typeof row !== "object" || row === null) return row
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value !== ""))
}
