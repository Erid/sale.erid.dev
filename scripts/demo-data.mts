import type { Database } from "@/lib/supabase/database"

type Insert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"]

export type DemoItem = Omit<Insert<"items">, "category_id"> & {
  category: string
  tags: string[]
  /** Slugs of the collections that show it. */
  lists: string[]
  /** Files in scripts/demo-photos. The first one is the main photo. */
  photos: (keyof typeof PHOTO_SIZES)[]
  sale?: Omit<Insert<"customer_items">, "item_id" | "customer_id"> & { customer?: string }
}

/** Only ever created on local Supabase. */
export const seller = { email: "seller@example.com", password: "local-seller" }

/** Width and height of each file in scripts/demo-photos. They were generated for this project. */
export const PHOTO_SIZES = {
  ceramic: [750, 1000],
  espresso: [1000, 750],
  lamp: [750, 1000],
  mixer: [1000, 1000],
  monstera: [667, 1000],
  table: [1000, 563],
} as const

const HOUSE = "demo-casa-escazu"
const KITCHEN = "demo-cocina-cafe"
const LIVING_ROOM = "demo-plantas-sala"

// Numbers with 555-01xx are reserved for fiction, so nobody gets a message.
const whatsapp_phone = "12025550100"

export const lists: Insert<"lists">[] = [
  {
    slug: HOUSE,
    name: "Casa en Escazú",
    description: "Nos mudamos en enero: muebles, café y artículos de hogar en Guachipelín, Escazú.",
    is_public: true,
    whatsapp_phone,
    created_at: daysAgo(1),
  },
  {
    slug: KITCHEN,
    name: "Cocina y Café",
    description: "Electrodomésticos pequeños, cerámica y equipo de café en San Antonio, Heredia.",
    is_public: true,
    whatsapp_phone,
    created_at: daysAgo(2),
  },
  {
    slug: LIVING_ROOM,
    name: "Plantas y Sala",
    description: "Plantas en maceta, lámparas y decoración de sala.",
    is_public: true,
    whatsapp_phone,
    created_at: daysAgo(3),
  },
]

export const customers = [
  { name: "Ana Solano", phone: "+12025550101" },
  { name: "Luis Mora", phone: "+12025550102" },
  { name: "Sofía Vargas", phone: "+12025550103" },
  { name: "Carlos Jiménez", phone: "+12025550104" },
]

// Between them, the items cover every condition, both currencies, each step of a sale, an item
// without a photo and items without an English name.
export const items: DemoItem[] = [
  {
    slug: "demo-brass-floor-lamp",
    name: "Lámpara de pie de bronce con pantalla de lino",
    name_en: "Brass Floor Lamp with Linen Shade",
    description:
      "Base de bronce cepillado con pantalla de lino crudo. El cable original y el interruptor de pie funcionan bien.",
    description_en:
      "Brushed brass stem with an off-white linen shade. The original cord and foot switch work well.",
    price: 45,
    currency: "USD",
    comparison_price: 110,
    comparison_url: "https://www.example.com/lamp",
    condition: "excellent",
    category: "home",
    tags: ["decor"],
    location_area: "Guachipelín, Escazú",
    lists: [HOUSE, LIVING_ROOM],
    photos: ["lamp", "monstera"],
    sale: {
      customer: "Carlos Jiménez",
      requested_at: daysAgo(5),
      payment_status: "paid",
      paid_at: daysAgo(1),
    },
  },
  {
    slug: "demo-espresso-machine",
    name: "Cafetera espresso de acero inoxidable con molinillo integrado",
    description:
      "Con portafiltro de 58 mm y tolva integrada. Descalcificada hace poco y lista para usar.",
    price: 95000,
    currency: "CRC",
    condition: "good",
    category: "kitchen",
    tags: ["kitchen"],
    location_area: "Guachipelín, Escazú",
    lists: [HOUSE, KITCHEN],
    photos: ["espresso"],
    sale: { customer: "Ana Solano", requested_at: daysAgo(3) },
  },
  {
    slug: "demo-oak-dining-table",
    name: "Mesa de comedor de roble macizo (6 puestos)",
    name_en: "Solid Oak Dining Table (6 seats)",
    description: "Tapa de roble macizo con 4 sillas a juego. Tiene marcas leves de uso diario.",
    description_en: "Solid oak top with four matching chairs. Light surface marks from daily use.",
    price: 185000,
    currency: "CRC",
    condition: "good",
    category: "furniture",
    tags: ["wooden", "bundle"],
    location_area: "Guachipelín, Escazú",
    lists: [HOUSE],
    photos: ["table"],
    sale: {
      customer: "Luis Mora",
      requested_at: daysAgo(6),
      fulfillment_status: "delivered",
      delivered_at: daysAgo(4),
    },
  },
  {
    slug: "demo-stand-mixer",
    name: "Batidora de pedestal de 4,3 L con tazón",
    name_en: "Stand Mixer, 4.5 qt, with Bowl",
    description: "Incluye el tazón de acero inoxidable, el globo, el gancho amasador y la paleta.",
    description_en: "Includes the stainless bowl, whisk, dough hook and flat beater.",
    price: 120000,
    currency: "CRC",
    condition: "like_new",
    category: "kitchen",
    tags: ["kitchen", "barely-used"],
    location_area: "San Antonio, Heredia",
    lists: [HOUSE, KITCHEN],
    photos: ["mixer"],
    sale: {
      customer: "Sofía Vargas",
      requested_at: daysAgo(7),
      payment_status: "paid",
      paid_at: daysAgo(2),
    },
  },
  {
    slug: "demo-folding-chairs",
    name: "Juego de 6 sillas plegables de madera para terraza",
    description:
      "Madera maciza, firmes, pero necesitan una mano de aceite para exterior. Se venden las 6 juntas.",
    price: 32000,
    currency: "CRC",
    quantity: 6,
    condition: "fair",
    category: "furniture",
    tags: ["wooden", "bundle"],
    location_area: "Guachipelín, Escazú",
    lists: [HOUSE],
    photos: [],
  },
  {
    slug: "demo-monstera-plant",
    name: "Monstera deliciosa en maceta de barro",
    name_en: "Monstera Deliciosa in Clay Pot",
    description: "Planta sana, de un metro de alto, en maceta de barro con plato.",
    description_en: "Healthy plant, one metre tall, in a clay pot with a saucer.",
    price: 18000,
    currency: "CRC",
    condition: "good",
    category: "home",
    tags: ["decor"],
    location_area: "Guachipelín, Escazú",
    lists: [HOUSE, LIVING_ROOM],
    photos: ["monstera"],
    // Sold in person, so there is no customer.
    sale: {
      state: "sold",
      requested_at: daysAgo(8),
      sold_at: daysAgo(8),
      payment_status: "paid",
      paid_at: daysAgo(8),
      fulfillment_status: "delivered",
      delivered_at: daysAgo(8),
    },
  },
  {
    slug: "demo-pour-over-set",
    name: "Juego de café pour-over de cerámica artesanal",
    name_en: "Handmade Ceramic Pour-Over Set",
    description: "Gotero y 2 tazas moteadas. Una taza está un poco despostillada en el borde.",
    description_en: "Dripper and 2 speckled mugs. One mug has a small chip on the rim.",
    price: 22,
    currency: "USD",
    condition: "needs_repair",
    category: "kitchen",
    tags: ["kitchen", "bundle"],
    location_area: "San Antonio, Heredia",
    lists: [HOUSE, KITCHEN, LIVING_ROOM],
    photos: ["ceramic"],
    sale: { customer: "Ana Solano", requested_at: daysAgo(0.2) },
  },
  {
    slug: "demo-bedside-lamp",
    name: "Lámpara de mesa con base de cerámica",
    name_en: "Ceramic Bedside Lamp",
    description: "Luz cálida para la mesa de noche. Sin usar, con bombillo LED.",
    description_en: "Warm light for a bedside table. Never used, LED bulb included.",
    price: 24000,
    currency: "CRC",
    condition: "new",
    category: "home",
    tags: ["decor"],
    location_area: "Guachipelín, Escazú",
    lists: [HOUSE],
    photos: ["lamp"],
  },
  {
    slug: "demo-coffee-grinder",
    name: "Molinillo de café con tamper de acero",
    name_en: "Coffee Grinder with Steel Tamper",
    description: "Muelas cónicas de acero recién calibradas, con tamper de 58 mm.",
    description_en: "Freshly calibrated conical steel burrs, with a 58 mm tamper.",
    price: 35,
    currency: "USD",
    condition: "excellent",
    category: "kitchen",
    tags: ["kitchen"],
    location_area: "San Antonio, Heredia",
    lists: [HOUSE, KITCHEN],
    photos: ["espresso"],
  },
  {
    slug: "demo-entryway-bench",
    name: "Banca de madera de laurel para la entrada",
    name_en: "Solid Laurel Entryway Bench",
    description: "Hecha a mano en madera de laurel. Caben dos personas.",
    description_en: "Handmade in laurel wood. Seats two.",
    price: 75,
    currency: "USD",
    condition: "good",
    category: "furniture",
    tags: ["wooden"],
    location_area: "Rohrmoser, San José",
    lists: [HOUSE],
    photos: ["table"],
  },
]

/** Relative to today, so the dashboard's waiting times look the same whenever the data is added. */
function daysAgo(days: number) {
  const day = 24 * 60 * 60 * 1000
  return new Date(Date.now() - days * day).toISOString()
}
