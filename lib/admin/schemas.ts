import { z } from "zod"

// ---------------------------------------------------------------------------
// Slug helpers
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
})

export type LoginInput = z.infer<typeof loginSchema>

// ---------------------------------------------------------------------------
// Item
// ---------------------------------------------------------------------------

export const itemSchema = z.object({
  name: z.string().min(1, "Name is required.").max(200),
  name_en: z.string().max(200).nullable().optional(),
  slug: z
    .string()
    .min(1, "Slug is required.")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug may only contain lowercase letters, numbers, and hyphens."
    ),
  description: z.string().nullable().optional(),
  description_en: z.string().nullable().optional(),
  price: z.preprocess(
    (v) => (v === "" || v === null ? 0 : Number(v)),
    z.number().min(0, "Price must be 0 or more.")
  ),
  currency: z.enum(["USD", "CRC"]),
  quantity: z.preprocess(
    (v) => (v === "" || v === null ? 0 : Number(v)),
    z.number().int().min(0, "Quantity must be 0 or more.")
  ),
  condition: z.enum([
    "new",
    "like_new",
    "excellent",
    "good",
    "fair",
    "needs_repair",
  ]),
  availability_status: z.enum(["available", "requested", "sold"]),
  payment_status: z.enum(["unpaid", "paid"]),
  fulfillment_status: z.enum(["pending_pickup", "delivered"]),
  category_id: z.string().uuid().nullable().optional(),
  location_area: z.string().nullable().optional(),
  comparison_url: z
    .string()
    .url("Enter a valid URL.")
    .nullable()
    .optional()
    .or(z.literal("")),
  comparison_price: z
    .preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
      z.number().min(0).nullable().optional()
    ),
  tag_ids: z.array(z.string().uuid()).default([]),
  list_ids: z.array(z.string().uuid()).default([]),
})

export type ItemInput = z.infer<typeof itemSchema>

// ---------------------------------------------------------------------------
// List
// ---------------------------------------------------------------------------

export const listSchema = z.object({
  name: z.string().min(1, "Name is required."),
  slug: z
    .string()
    .min(1, "Slug is required.")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug may only contain lowercase letters, numbers, and hyphens."
    ),
  description: z.string().nullable().optional(),
  is_public: z.boolean().default(false),
  show_sold_items: z.boolean().default(true),
  whatsapp_phone: z
    .string()
    .regex(/^[0-9]{8,15}$/, "Phone must be 8–15 digits only."),
  item_ids: z.array(z.string().uuid()).default([]),
})

export type ListInput = z.infer<typeof listSchema>

// ---------------------------------------------------------------------------
// Taxonomy (categories and tags)
// ---------------------------------------------------------------------------

export const taxonomySchema = z.object({
  name: z.string().min(1, "Spanish name is required.").max(200),
  name_en: z.string().min(1, "English name is required.").max(200),
  slug: z
    .string()
    .min(1, "Slug is required.")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug may only contain lowercase letters, numbers, and hyphens."
    ),
})

export type TaxonomyInput = z.infer<typeof taxonomySchema>

// ---------------------------------------------------------------------------
// CSV import (items only — no taxonomy, lists, or images)
// ---------------------------------------------------------------------------

export const csvItemSchema = z.object({
  name: z.string().min(1, "Name is required.").max(200),
  slug: z.string().max(200).optional(),
  description: z.string().optional(),
  price: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 0 : Number(v)),
    z.number().min(0, "Price must be 0 or more.")
  ),
  currency: z.enum(["USD", "CRC"]).default("USD"),
  quantity: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 1 : Number(v)),
    z.number().int().min(0, "Quantity must be 0 or more.")
  ),
  condition: z
    .enum(["new", "like_new", "excellent", "good", "fair", "needs_repair"])
    .default("good"),
  availability_status: z
    .enum(["available", "requested", "sold"])
    .default("available"),
  payment_status: z.enum(["unpaid", "paid"]).default("unpaid"),
  fulfillment_status: z
    .enum(["pending_pickup", "delivered"])
    .default("pending_pickup"),
  location_area: z.string().optional(),
  comparison_url: z
    .string()
    .url("Enter a valid URL.")
    .optional()
    .or(z.literal("")),
})

export type CsvItemInput = z.infer<typeof csvItemSchema>
