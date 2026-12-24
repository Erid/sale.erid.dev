import { z } from "zod"

// Messages are keys of `validation` in messages/*.json. FormMessage translates them.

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
  email: z.string().email("emailInvalid"),
  password: z.string().min(1, "passwordRequired"),
})

export type LoginInput = z.infer<typeof loginSchema>

// ---------------------------------------------------------------------------
// Item
// ---------------------------------------------------------------------------

export const itemSchema = z.object({
  name: z.string().min(1, "nameRequired").max(200, "nameTooLong"),
  name_en: z.string().max(200, "nameTooLong").nullable().optional(),
  slug: z
    .string()
    .min(1, "slugRequired")
    .regex(/^[a-z0-9-]+$/, "slugInvalid"),
  description: z.string().nullable().optional(),
  description_en: z.string().nullable().optional(),
  price: z.preprocess(
    (v) => (v === "" || v === null ? 0 : Number(v)),
    z.number("priceInvalid").min(0, "priceInvalid"),
  ),
  currency: z.enum(["USD", "CRC"], "currencyInvalid"),
  quantity: z.preprocess(
    (v) => (v === "" || v === null ? 0 : Number(v)),
    z.number("quantityInvalid").int("quantityInvalid").min(0, "quantityInvalid"),
  ),
  condition: z.enum(
    ["new", "like_new", "excellent", "good", "fair", "needs_repair"],
    "conditionInvalid",
  ),
  category_id: z.string().uuid().nullable().optional(),
  location_area: z.string().nullable().optional(),
  comparison_url: z.string().url("urlInvalid").nullable().optional().or(z.literal("")),
  comparison_price: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number("priceInvalid").min(0, "priceInvalid").nullable().optional(),
  ),
  tag_ids: z.array(z.string().uuid()).default([]),
  list_ids: z.array(z.string().uuid()).default([]),
})

export type ItemInput = z.infer<typeof itemSchema>

// ---------------------------------------------------------------------------
// List
// ---------------------------------------------------------------------------

export const listSchema = z.object({
  name: z.string().min(1, "nameRequired"),
  slug: z
    .string()
    .min(1, "slugRequired")
    .regex(/^[a-z0-9-]+$/, "slugInvalid"),
  description: z.string().nullable().optional(),
  is_public: z.boolean().default(false),
  show_sold_items: z.boolean().default(true),
  whatsapp_phone: z.string().regex(/^\+[0-9]{7,15}$/, "phoneInvalid"),
  item_ids: z.array(z.string().uuid()).default([]),
})

export type ListInput = z.infer<typeof listSchema>

// ---------------------------------------------------------------------------
// Taxonomy (categories and tags)
// ---------------------------------------------------------------------------

export const taxonomySchema = z.object({
  name: z.string().min(1, "spanishNameRequired").max(200, "nameTooLong"),
  name_en: z.string().trim().max(200, "nameTooLong"),
  slug: z
    .string()
    .min(1, "slugRequired")
    .regex(/^[a-z0-9-]+$/, "slugInvalid"),
})

export type TaxonomyInput = z.infer<typeof taxonomySchema>

// ---------------------------------------------------------------------------
// CSV import (items only — no taxonomy, lists, or images)
// ---------------------------------------------------------------------------

export const csvItemSchema = z.object({
  name: z.string().min(1, "nameRequired").max(200, "nameTooLong"),
  description: z.string().optional(),
  price: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 0 : Number(v)),
    z.number("priceInvalid").min(0, "priceInvalid"),
  ),
  currency: z.enum(["USD", "CRC"], "currencyInvalid").default("USD"),
  quantity: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 1 : Number(v)),
    z.number("quantityInvalid").int("quantityInvalid").min(0, "quantityInvalid"),
  ),
  condition: z
    .enum(["new", "like_new", "excellent", "good", "fair", "needs_repair"], "conditionInvalid")
    .default("good"),
  location_area: z.string().optional(),
  comparison_url: z.string().url("urlInvalid").optional().or(z.literal("")),
  image_url: z.string().optional(),
})

export type CsvItemInput = z.infer<typeof csvItemSchema>

// ---------------------------------------------------------------------------
// Customer
// ---------------------------------------------------------------------------

export const customerSchema = z.object({
  name: z.string().min(1, "nameRequired").max(200, "nameTooLong"),
  phone: z.string().regex(/^\+[0-9]{7,15}$/, "phoneInvalid"),
  notes: z.string().max(1000, "notesTooLong").nullable().optional(),
})

export type CustomerInput = z.infer<typeof customerSchema>
