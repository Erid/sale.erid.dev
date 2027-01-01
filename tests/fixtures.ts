import type { CatalogItem } from "@/features/catalog/queries"
import type { Category, Customer, Item, ItemImage, Tag } from "@/lib/domain"

// Sample data for stories. The numbers are reserved for fiction.

const created = { created_at: "2026-11-03T15:00:00Z", updated_at: "2026-11-03T15:00:00Z" }

/** The files in tests/photos. First, because the samples below need it. */
const SIZES = { lamp: [800, 1000], table: [1000, 750], plant: [800, 800] } as const

/** A stable id, so a story looks the same every time. */
export function id(n: number) {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`
}

export const categories: Category[] = [
  { id: id(1), name: "Hogar", name_en: "Home", slug: "home" },
  { id: id(2), name: "Muebles", name_en: "Furniture", slug: "furniture" },
  { id: id(3), name: "Juguetes", name_en: "Toys", slug: "toys" },
  { id: id(4), name: "Libros", name_en: "Books", slug: "books" },
  { id: id(5), name: "Cocina", name_en: "Kitchen", slug: "kitchen" },
]

export const tags: Tag[] = [
  { id: id(11), name: "Madera", name_en: "Wooden", slug: "wooden" },
  { id: id(12), name: "Decoración", name_en: "Decor", slug: "decor" },
  { id: id(13), name: "Poco uso", name_en: "Barely used", slug: "barely-used" },
]

const lampPhotos = [photo(21, "lamp"), photo(22, "plant", false)]

export const lamp: CatalogItem = {
  ...item(101, "Lámpara de pie", "Floor lamp"),
  description: "De bronce, con pantalla de lino. Funciona perfectamente.",
  description_en: "Brass, with a linen shade. Works perfectly.",
  price: 45,
  condition: "excellent",
  category_id: categories[0].id,
  category: categories[0],
  location_area: "Guachipelín, Escazú",
  images: lampPhotos,
  tags: [tags[1], tags[2]],
}

export const table: CatalogItem = {
  ...item(102, "Mesa de comedor", "Dining table"),
  price: 85000,
  currency: "CRC",
  availability_status: "requested",
  category_id: categories[1].id,
  category: categories[1],
  images: [photo(23, "table")],
  tags: [tags[0]],
}

export const plant: CatalogItem = {
  ...item(103, "Monstera", null),
  price: 12.5,
  availability_status: "sold",
  category_id: categories[0].id,
  category: categories[0],
  images: [photo(24, "plant")],
}

export const items = [lamp, table, plant]

export const ana: Customer = {
  id: id(201),
  name: "Ana Solano",
  phone: "+12025550101",
  notes: "Prefers to pick up in the evening.",
  ...created,
}

export const luis: Customer = {
  id: id(202),
  name: "Luis Mora",
  phone: "+12025550102",
  notes: null,
  ...created,
}

function item(n: number, name: string, name_en: string | null): CatalogItem {
  const base: Item = {
    id: id(n),
    name,
    name_en,
    slug: `item-${n}`,
    description: null,
    description_en: null,
    price: 0,
    currency: "USD",
    quantity: 1,
    condition: "good",
    availability_status: "available",
    category_id: null,
    location_area: null,
    comparison_url: null,
    comparison_price: null,
    ...created,
  }
  return { ...base, images: [], tags: [], category: null }
}

function photo(n: number, file: keyof typeof SIZES, is_primary = true): ItemImage {
  const [width, height] = SIZES[file]
  return {
    id: id(n),
    item_id: id(100),
    storage_path: `${file}.svg`,
    alt_text: null,
    sort_order: is_primary ? 0 : 1,
    is_primary,
    width,
    height,
    created_at: created.created_at,
  }
}

const requestOf = {
  id: id(301),
  item_id: table.id,
  customer_id: ana.id,
  state: "open" as const,
  payment_status: "unpaid" as const,
  fulfillment_status: "pending_pickup" as const,
  notes: "Can pick it up on Saturday.",
  requested_at: "2026-12-01T15:00:00Z",
  sold_at: null,
  cancelled_at: null,
  paid_at: null,
  delivered_at: null,
  refunded_at: null,
  item: table,
}

/** Records in every state, as the sales page and a customer's page show them. */
export const sales = {
  request: { ...requestOf, customer: ana },
  unpaid: {
    ...requestOf,
    id: id(302),
    customer: luis,
    customer_id: luis.id,
    item: lamp,
    notes: null,
    state: "sold" as const,
    fulfillment_status: "delivered" as const,
    sold_at: "2026-12-05T15:00:00Z",
    delivered_at: "2026-12-05T15:00:00Z",
  },
  complete: {
    ...requestOf,
    id: id(303),
    customer: null,
    customer_id: null,
    item: plant,
    notes: null,
    state: "sold" as const,
    payment_status: "paid" as const,
    fulfillment_status: "delivered" as const,
    sold_at: "2026-12-08T15:00:00Z",
    paid_at: "2026-12-08T15:00:00Z",
    delivered_at: "2026-12-08T15:00:00Z",
  },
  cancelled: {
    ...requestOf,
    id: id(304),
    customer: ana,
    state: "cancelled" as const,
    cancelled_at: "2026-12-02T15:00:00Z",
  },
  refunded: {
    ...requestOf,
    id: id(305),
    customer: luis,
    customer_id: luis.id,
    item: lamp,
    state: "refunded" as const,
    payment_status: "paid" as const,
    fulfillment_status: "delivered" as const,
    sold_at: "2026-12-05T15:00:00Z",
    refunded_at: "2026-12-10T15:00:00Z",
  },
}

export const collection = {
  id: id(401),
  name: "Casa en Escazú",
  slug: "casa-escazu",
  description: "Nos mudamos en enero y casi todo se vende.",
  is_public: true,
  show_sold_items: true,
  ...created,
  item_count: 3,
  changed_at: created.updated_at,
  cover_photos: items.map((item) => item.images[0]),
}
