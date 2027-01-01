import type { Database } from "@/lib/supabase/database"

type Insert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"]

export type DemoItem = Omit<Insert<"items">, "category_id"> & {
  category: string
  tags: string[]
  /** Names the pictures to fetch from picsum.photos. */
  photo: string
  sale?: Omit<Insert<"customer_items">, "item_id" | "customer_id"> & { customerPhone?: string }
}

/** Only ever created on local Supabase. */
export const seller = { email: "seller@example.com", password: "local-seller" }

// Numbers with 555-01xx are reserved for fiction, so nobody gets a message.
export const list: Insert<"lists"> = {
  slug: "demo",
  name: "Venta de garaje de prueba",
  description: "Artículos de ejemplo para probar el catálogo.",
  is_public: true,
  show_sold_items: true,
  whatsapp_phone: "12025550100",
}

export const customers = [
  { name: "Ana Demo", phone: "+12025550101" },
  { name: "Luis Demo", phone: "+12025550102" },
]

const now = new Date().toISOString()

export const items: DemoItem[] = [
  {
    slug: "demo-wooden-puzzle-set",
    name: "Rompecabezas de madera",
    name_en: "Wooden Puzzle Set",
    description: "Estilo Montessori: formas, animales y números. Casi sin uso.",
    description_en: "Montessori-style shapes, animals and numbers. Barely used.",
    price: 15,
    currency: "USD",
    condition: "excellent",
    category: "toys",
    tags: ["montessori", "wooden", "toddler"],
    location_area: "Guachipelín, Escazú",
    photo: "puzzle",
  },
  {
    slug: "demo-board-game-bundle",
    name: "Lote de juegos de mesa",
    name_en: "Board Game Bundle",
    description: "Catan, Ticket to Ride, Pandemic, Codenames y Azul. Todos completos.",
    description_en: "Catan, Ticket to Ride, Pandemic, Codenames and Azul. All complete.",
    price: 45000,
    currency: "CRC",
    condition: "good",
    category: "misc",
    tags: ["board-game", "bundle"],
    location_area: "Guachipelín, Escazú",
    photo: "games",
    sale: { state: "open", customerPhone: "+12025550101" },
  },
  {
    slug: "demo-baby-carrier",
    name: "Portabebés",
    name_en: "Baby Carrier",
    description: "Se usó unos seis meses. Lavado y en muy buen estado.",
    description_en: "Used for about six months. Washed and in great shape.",
    price: 60,
    currency: "USD",
    condition: "like_new",
    category: "baby-kids",
    tags: ["toddler", "barely-used"],
    location_area: "Guachipelín, Escazú",
    photo: "baby",
    sale: { state: "sold", sold_at: now, customerPhone: "+12025550102" },
  },
  {
    slug: "demo-kitchen-aid-mixer",
    name: "Batidora de pedestal",
    name_en: "Stand Mixer",
    description: "4,3 litros, con el tazón y los accesorios originales.",
    description_en: "4.5 quarts, with the original bowl and attachments.",
    price: 120000,
    currency: "CRC",
    condition: "new",
    category: "kitchen",
    tags: ["kitchen", "barely-used"],
    location_area: "Guachipelín, Escazú",
    comparison_url: "https://www.kitchenaid.com/mixers.html",
    photo: "kitchen",
  },
  {
    slug: "demo-childrens-books-set",
    name: "Libros infantiles",
    name_en: "Children's Books Set",
    description: "20 libros para niños de 2 a 6 años, en español e inglés.",
    description_en: "20 books for ages 2 to 6, in Spanish and English.",
    price: 18,
    currency: "USD",
    condition: "good",
    category: "books",
    tags: ["toddler", "bundle"],
    location_area: "Guachipelín, Escazú",
    photo: "books",
    sale: {
      state: "sold",
      sold_at: now,
      payment_status: "paid",
      paid_at: now,
      fulfillment_status: "delivered",
      delivered_at: now,
    },
  },
  {
    slug: "demo-wooden-bookshelf",
    name: "Estante de madera",
    name_en: "Wooden Bookshelf",
    description: "Blanco, con cuatro canastas. Tiene algunos rayones abajo.",
    description_en: "White, with four baskets. Some scratches on the bottom edge.",
    price: 55,
    currency: "USD",
    condition: "good",
    category: "furniture",
    tags: ["wooden"],
    location_area: "San Rafael, Escazú",
    photo: "shelf",
  },
  {
    slug: "demo-monstera-plant",
    name: "Monstera deliciosa",
    name_en: "Monstera Deliciosa",
    description: "Grande y sana, de un metro de alto, en maceta de barro.",
    description_en: "Large and healthy, one metre tall, in a terracotta pot.",
    price: 25000,
    currency: "CRC",
    condition: "excellent",
    category: "home",
    tags: ["decor"],
    location_area: "Guachipelín, Escazú",
    photo: "plant",
  },
  {
    slug: "demo-road-bike",
    name: "Bicicleta de ruta",
    name_en: "Road Bike",
    description: "Talla M. Necesita pastillas de freno nuevas.",
    description_en: "Size M. Needs new brake pads.",
    price: 200,
    currency: "USD",
    condition: "fair",
    category: "misc",
    tags: [],
    location_area: "San Rafael, Escazú",
    photo: "bike",
  },
]
