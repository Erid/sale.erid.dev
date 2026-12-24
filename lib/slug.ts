import { z } from "zod"

/** The part of an address that names one item, collection, category or tag. */
export const slugSchema = z
  .string()
  .min(1, "slugRequired")
  .regex(/^[a-z0-9-]+$/, "slugInvalid")

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s]+/g, "-")
    .replace(/-+/g, "-")
}
