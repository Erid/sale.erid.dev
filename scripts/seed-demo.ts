/**
 * Demo seed script — creates a public "demo" list with 8 sample items.
 * Run with: npm run seed:demo
 *
 * Idempotent: deletes items with slug prefix "demo-" and the "demo" list first.
 * Images are downloaded from picsum.photos and uploaded to Supabase Storage.
 */

import { createClient } from "@supabase/supabase-js";
import probe from "probe-image-size";
import { Readable } from "stream";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// ---------------------------------------------------------------------------
// Demo data
// ---------------------------------------------------------------------------

const DEMO_ITEMS = [
  {
    slug: "demo-wooden-puzzle-set",
    name: "Wooden Puzzle Set",
    description: "Montessori-style wooden puzzles. Shapes, animals, and numbers. Excellent condition, barely used.",
    price: 15,
    currency: "USD" as const,
    quantity: 1,
    condition: "excellent" as const,
    availability_status: "available" as const,
    payment_status: "unpaid" as const,
    fulfillment_status: "pending_pickup" as const,
    category_slug: "toys",
    tag_slugs: ["montessori", "wooden", "toddler"],
    location_area: "Living Room",
    picsum_seed: "puzzle",
  },
  {
    slug: "demo-board-game-bundle",
    name: "Board Game Bundle",
    description: "5 board games: Catan, Ticket to Ride, Pandemic, Codenames, Azul. All complete with original pieces.",
    price: 45000,
    currency: "CRC" as const,
    quantity: 1,
    condition: "good" as const,
    availability_status: "available" as const,
    payment_status: "unpaid" as const,
    fulfillment_status: "pending_pickup" as const,
    category_slug: "misc",
    tag_slugs: ["board-game", "bundle"],
    location_area: "Game Room",
    picsum_seed: "games",
  },
  {
    slug: "demo-baby-carrier",
    name: "Ergobaby Carrier",
    description: "Ergobaby Omni 360 carrier. Used for about 6 months. Washed and in great shape.",
    price: 60,
    currency: "USD" as const,
    quantity: 1,
    condition: "like_new" as const,
    availability_status: "available" as const,
    payment_status: "unpaid" as const,
    fulfillment_status: "pending_pickup" as const,
    category_slug: "baby-kids",
    tag_slugs: ["toddler", "barely-used"],
    location_area: "Bedroom 1",
    picsum_seed: "baby",
  },
  {
    slug: "demo-kitchen-aid-mixer",
    name: "Stand Mixer",
    description: "KitchenAid Classic 4.5 qt stand mixer. Barely used, with original bowl and attachments.",
    price: 120000,
    currency: "CRC" as const,
    quantity: 1,
    condition: "new" as const,
    availability_status: "requested" as const,
    payment_status: "unpaid" as const,
    fulfillment_status: "pending_pickup" as const,
    category_slug: "kitchen",
    tag_slugs: ["kitchen", "barely-used"],
    location_area: "Kitchen",
    comparison_url: "https://www.kitchenaid.com/mixers.html",
    picsum_seed: "kitchen",
  },
  {
    slug: "demo-childrens-books-set",
    name: "Children's Books Set",
    description: "20 books for ages 2–6. Mix of Spanish and English. Eric Carle, Dr. Seuss, and more.",
    price: 18,
    currency: "USD" as const,
    quantity: 1,
    condition: "good" as const,
    availability_status: "available" as const,
    payment_status: "unpaid" as const,
    fulfillment_status: "pending_pickup" as const,
    category_slug: "books",
    tag_slugs: ["toddler", "bundle"],
    location_area: "Bedroom 2",
    picsum_seed: "books",
  },
  {
    slug: "demo-wooden-bookshelf",
    name: "Wooden Bookshelf",
    description: "IKEA Kallax 2x4 unit in white. Includes 4 fabric baskets. Some minor scratches on bottom edge.",
    price: 55,
    currency: "USD" as const,
    quantity: 1,
    condition: "good" as const,
    availability_status: "available" as const,
    payment_status: "unpaid" as const,
    fulfillment_status: "pending_pickup" as const,
    category_slug: "furniture",
    tag_slugs: ["wooden"],
    location_area: "Office",
    picsum_seed: "shelf",
  },
  {
    slug: "demo-monstera-plant",
    name: "Monstera Deliciosa",
    description: "Large, healthy Monstera. Approx 1m tall in a terracotta pot. Thrives indoors.",
    price: 25000,
    currency: "CRC" as const,
    quantity: 1,
    condition: "excellent" as const,
    availability_status: "available" as const,
    payment_status: "unpaid" as const,
    fulfillment_status: "pending_pickup" as const,
    category_slug: "home",
    tag_slugs: ["decor"],
    location_area: "Living Room",
    picsum_seed: "plant",
  },
  {
    slug: "demo-road-bike",
    name: "Road Bike 700c",
    description: "Trek FX3 road bike, size M. Sold as-is. Needs new brake pads but otherwise rides well.",
    price: 200,
    currency: "USD" as const,
    quantity: 1,
    condition: "fair" as const,
    availability_status: "sold" as const,
    payment_status: "paid" as const,
    fulfillment_status: "delivered" as const,
    category_slug: "misc",
    tag_slugs: [],
    location_area: "Garage",
    picsum_seed: "bike",
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function downloadImage(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.statusText}`);
  const ab = await res.arrayBuffer();
  return Buffer.from(ab);
}

async function probeBuffer(
  buffer: Buffer
): Promise<{ width: number; height: number }> {
  const result = await probe(Readable.from(buffer));
  return { width: result.width, height: result.height };
}

async function uploadImage(
  buffer: Buffer,
  storagePath: string,
  contentType = "image/jpeg"
): Promise<string> {
  const { error } = await supabase.storage
    .from("item-images")
    .upload(storagePath, buffer, {
      contentType,
      upsert: true,
    });
  if (error) throw error;
  return storagePath;
}

// ---------------------------------------------------------------------------
// Cleanup existing demo data
// ---------------------------------------------------------------------------

async function cleanup() {
  console.log("🧹 Cleaning up existing demo data...");

  // Get demo list
  const { data: demoList } = await supabase
    .from("lists")
    .select("id")
    .eq("slug", "demo")
    .single();

  if (demoList) {
    await supabase.from("list_items").delete().eq("list_id", demoList.id);
    await supabase.from("lists").delete().eq("id", demoList.id);
  }

  // Delete items with demo- slug prefix
  const { data: demoItems } = await supabase
    .from("items")
    .select("id")
    .like("slug", "demo-%");

  if (demoItems && demoItems.length > 0) {
    const ids = demoItems.map((i) => i.id);
    // item_images will cascade delete
    await supabase.from("item_tags").delete().in("item_id", ids);
    await supabase.from("items").delete().in("id", ids);
  }

  console.log("  ✓ Cleanup complete");
}

// ---------------------------------------------------------------------------
// Main seed
// ---------------------------------------------------------------------------

async function seed() {
  await cleanup();

  // Fetch category and tag lookups
  const { data: categories } = await supabase
    .from("categories")
    .select("id, slug");
  const { data: tags } = await supabase.from("tags").select("id, slug");

  const catBySlug = new Map(
    (categories ?? []).map((c) => [c.slug, c.id])
  );
  const tagBySlug = new Map((tags ?? []).map((t) => [t.slug, t.id]));

  // Create demo list
  const { data: list, error: listErr } = await supabase
    .from("lists")
    .insert({
      name: "Demo Garage Sale",
      slug: "demo",
      description: "A curated selection of items available for purchase. Contact us via WhatsApp to reserve.",
      is_public: true,
      show_sold_items: true,
      whatsapp_phone: process.env.WHATSAPP_PHONE ?? "50660010684",
    })
    .select()
    .single();

  if (listErr) throw listErr;
  console.log(`✓ Created list "${list.name}" (slug: demo)`);

  let sortOrder = 0;
  for (const itemData of DEMO_ITEMS) {
    const {
      slug,
      tag_slugs,
      category_slug,
      picsum_seed,
      comparison_url,
      ...fields
    } = itemData;

    // Create item
    const { data: item, error: itemErr } = await supabase
      .from("items")
      .insert({
        ...fields,
        slug,
        category_id: catBySlug.get(category_slug) ?? null,
        comparison_url: comparison_url ?? null,
      })
      .select()
      .single();

    if (itemErr) throw itemErr;

    // Add tags
    if (tag_slugs.length > 0) {
      const tagInserts = tag_slugs
        .map((ts) => tagBySlug.get(ts))
        .filter(Boolean)
        .map((tagId) => ({ item_id: item.id, tag_id: tagId }));
      if (tagInserts.length > 0) {
        await supabase.from("item_tags").insert(tagInserts);
      }
    }

    // Download and upload image (2 images per item)
    for (let imgIdx = 0; imgIdx < 2; imgIdx++) {
      const imageUrl = `https://picsum.photos/seed/${picsum_seed}_${imgIdx}/800/1000`;
      console.log(`  ↓ Downloading image for ${slug} (${imgIdx + 1}/2)...`);

      const buffer = await downloadImage(imageUrl);
      const { width, height } = await probeBuffer(buffer);
      const storagePath = `${item.id}/${imgIdx}.jpg`;

      await uploadImage(buffer, storagePath);

      await supabase.from("item_images").insert({
        item_id: item.id,
        storage_path: storagePath,
        alt_text: `${item.name} — image ${imgIdx + 1}`,
        sort_order: imgIdx,
        is_primary: imgIdx === 0,
        width,
        height,
      });
    }

    // Add to list
    await supabase.from("list_items").insert({
      list_id: list.id,
      item_id: item.id,
      sort_order: sortOrder++,
    });

    console.log(
      `  ✓ ${item.name} (${item.availability_status}, ${item.currency} ${item.price})`
    );
  }

  console.log("\n🎉 Demo seed complete!");
  console.log(`   List: /en/l/demo`);
  console.log(`   Items: ${DEMO_ITEMS.length}`);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
