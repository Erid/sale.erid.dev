# Database Schema — sell.erid.dev

> **Source of truth:** always reflect the latest migration in `supabase/migrations/`.  
> Last sync: migration `0015_relax_whatsapp_phone.sql`

---

## Entity Relationship Overview

```
categories ──< items >──< item_images
                │
                ├──< item_tags >── tags
                ├──< list_items >── lists
                └──< customer_items >── customers
```

---

## Tables

### `categories`
> One per item. Seeded: Toys, Books, Baby/Kids, Home, Kitchen, Electronics, Clothes, Furniture, Misc.

| Column       | Type        | Constraints               | Notes                            |
| ------------ | ----------- | ------------------------- | -------------------------------- |
| `id`         | uuid        | PK, default gen_random_uuid() |                              |
| `name`       | text        | NOT NULL                  | Spanish name (primary)           |
| `name_en`    | text        | NOT NULL                  | English name (added in 0008)     |
| `slug`       | text        | UNIQUE NOT NULL           | URL-safe                         |
| `created_at` | timestamptz | NOT NULL, default now()   |                                  |

---

### `tags`
> Many-to-many with items via `item_tags`. Seeded: Montessori, Toddler, Board Game, Wooden, Barely Used, Bundle, Kitchen, Decor.

| Column    | Type | Constraints                   | Notes                        |
| --------- | ---- | ----------------------------- | ---------------------------- |
| `id`      | uuid | PK, default gen_random_uuid() |                              |
| `name`    | text | NOT NULL                      | Spanish name (primary)       |
| `name_en` | text | NOT NULL                      | English name (added in 0008) |
| `slug`    | text | UNIQUE NOT NULL               | URL-safe                     |
| `created_at` | timestamptz | NOT NULL, default now() | Added in 0010             |

---

### `items`
> Core catalog entity. One row per for-sale object.

| Column                | Type          | Constraints / Default                  | Notes                                             |
| --------------------- | ------------- | -------------------------------------- | ------------------------------------------------- |
| `id`                  | uuid          | PK, default gen_random_uuid()          |                                                   |
| `name`                | text          | NOT NULL                               | Spanish name (primary)                            |
| `name_en`             | text          | nullable                               | English name (added in 0008)                      |
| `slug`                | text          | UNIQUE NOT NULL                        | URL-safe; used in `/en/i/[slug]`                  |
| `description`         | text          | nullable                               | Spanish description                               |
| `description_en`      | text          | nullable                               | English description (added in 0008)               |
| `price`               | numeric(10,2) | NOT NULL, default 0                    |                                                   |
| `currency`            | text          | NOT NULL, default `'USD'`              | CHECK: `USD` or `CRC` only                        |
| `quantity`            | int           | NOT NULL, default 1                    |                                                   |
| `condition`           | text          | NOT NULL, default `'good'`             | See enum below                                    |
| `availability_status` | text          | NOT NULL, default `'available'`        | Derived — managed by trigger (see below)          |
| `comparison_url`      | text          | nullable                               | Link to similar item online                       |
| `comparison_price`    | numeric(10,2) | nullable                               | Used to show savings badge (added in 0011)        |
| `category_id`         | uuid          | FK → categories(id) ON DELETE SET NULL |                                                   |
| `location_area`       | text          | nullable                               | e.g. "Garage", "Bedroom 2"                        |
| `created_at`          | timestamptz   | NOT NULL, default now()                |                                                   |
| `updated_at`          | timestamptz   | NOT NULL, default now()                | Auto-updated by `items_set_updated_at` trigger    |

**`condition` enum:** `new` · `like_new` · `excellent` · `good` · `fair` · `needs_repair`

**`availability_status` enum:** `available` · `requested` · `sold`  
Managed automatically by the `customer_items_sync_availability` trigger:
- `sold` → if any `customer_items` row has `state = 'sold'`
- `requested` → if any `customer_items` row has `state = 'open'`
- `available` → otherwise (includes `refunded` / `cancelled` / no rows)

**Indexes:**
- `items_search_idx` — GIN on `to_tsvector('simple', name || description || name_en || description_en)` (bilingual FTS)
- `items_slug_idx` — btree on `slug`
- `items_category_idx` — btree on `category_id`
- `items_availability_idx` — btree on `availability_status`
- `items_created_at_idx` — btree on `created_at DESC`

---

### `item_images`

| Column         | Type        | Constraints                              | Notes                                              |
| -------------- | ----------- | ---------------------------------------- | -------------------------------------------------- |
| `id`           | uuid        | PK, default gen_random_uuid()            |                                                    |
| `item_id`      | uuid        | NOT NULL, FK → items(id) ON DELETE CASCADE |                                                  |
| `storage_path` | text        | NOT NULL                                 | Path in `item-images` Supabase Storage bucket      |
| `alt_text`     | text        | nullable                                 |                                                    |
| `sort_order`   | int         | NOT NULL, default 0                      | Display order; 0 = first                           |
| `is_primary`   | boolean     | NOT NULL, default false                  | Used as card thumbnail                             |
| `width`        | int         | NOT NULL                                 | Pixel width — must be provided on insert (0011)    |
| `height`       | int         | NOT NULL                                 | Pixel height — must be provided on insert (0011)   |
| `created_at`   | timestamptz | NOT NULL, default now()                  |                                                    |

**Storage bucket:** `item-images` (public read, 10 MB max, images only)  
**Upload path convention:** `{item_id}/{filename}` or `{item_id}/{uuid}.jpg`  
**Public URL:** `https://vdodkiqzyhsjxnoiogff.supabase.co/storage/v1/object/public/item-images/{path}`

**Indexes:**
- `item_images_item_id_sort_idx` — btree on `(item_id, sort_order)`

---

### `item_tags`
> Many-to-many join between items and tags.

| Column    | Type | Constraints                                |
| --------- | ---- | ------------------------------------------ |
| `item_id` | uuid | PK composite, FK → items(id) ON DELETE CASCADE |
| `tag_id`  | uuid | PK composite, FK → tags(id) ON DELETE CASCADE  |

**Indexes:**
- `item_tags_tag_idx` — btree on `tag_id`

---

### `lists`
> Shareable Pinterest-style boards. Items belong to lists via `list_items`.

| Column            | Type        | Constraints                        | Notes                                                   |
| ----------------- | ----------- | ---------------------------------- | ------------------------------------------------------- |
| `id`              | uuid        | PK, default gen_random_uuid()      |                                                         |
| `name`            | text        | NOT NULL                           |                                                         |
| `slug`            | text        | UNIQUE NOT NULL                    | Used in `/en/l/[slug]`                                  |
| `description`     | text        | nullable                           |                                                         |
| `is_public`       | boolean     | NOT NULL, default false            | When false, hidden from anon users                      |
| `show_sold_items` | boolean     | NOT NULL, default true             | Controls sold items in public view                      |
| `whatsapp_phone`  | text        | NOT NULL                           | Per-list phone; column-grant hidden from anon/auth (0007) |
| `created_at`      | timestamptz | NOT NULL, default now()            |                                                         |
| `updated_at`      | timestamptz | NOT NULL, default now()            | Auto-updated by `lists_set_updated_at` trigger          |

**`whatsapp_phone` format check:** `^[0-9+\s\-().]{7,25}$` (E.164 compatible, relaxed in 0015)  
**Column-level security:** `anon` and `authenticated` roles cannot SELECT `whatsapp_phone` — only `service_role` can (used in `/api/whatsapp` route handler).

**Indexes:**
- `lists_public_slug_idx` — partial btree on `slug WHERE is_public = true`

---

### `list_items`
> Many-to-many join between lists and items, with ordering.

| Column       | Type | Constraints                                    |
| ------------ | ---- | ---------------------------------------------- |
| `list_id`    | uuid | PK composite, FK → lists(id) ON DELETE CASCADE |
| `item_id`    | uuid | PK composite, FK → items(id) ON DELETE CASCADE |
| `sort_order` | int  | NOT NULL, default 0                            |

**Indexes:**
- `list_items_list_sort_idx` — btree on `(list_id, sort_order)`
- `list_items_item_idx` — btree on `item_id`

---

### `customers`
> Tracks buyers. Phone is the unique identifier.

| Column       | Type        | Constraints                           | Notes                             |
| ------------ | ----------- | ------------------------------------- | --------------------------------- |
| `id`         | uuid        | PK, default gen_random_uuid()         |                                   |
| `name`       | text        | NOT NULL                              |                                   |
| `phone`      | text        | NOT NULL, UNIQUE                      | Format: `^[0-9+\s\-().]{7,25}$`  |
| `notes`      | text        | nullable                              | Free text                         |
| `created_at` | timestamptz | NOT NULL, default now()               |                                   |
| `updated_at` | timestamptz | NOT NULL, default now()               | Auto-updated by trigger           |

**Indexes:**
- `customers_name_idx` — btree on `lower(name)`
- `customers_phone_idx` — btree on `phone`

---

### `customer_items`
> One row per customer-item lifecycle interaction. Replaced the old `item_requests` table (dropped in 0012).

| Column               | Type        | Constraints / Default          | Notes                                          |
| -------------------- | ----------- | ------------------------------ | ---------------------------------------------- |
| `id`                 | uuid        | PK, default gen_random_uuid()  |                                                |
| `item_id`            | uuid        | NOT NULL, FK → items(id) ON DELETE CASCADE |                                  |
| `customer_id`        | uuid        | NOT NULL, FK → customers(id) ON DELETE RESTRICT | Prevents orphan deletion    |
| `state`              | text        | NOT NULL, default `'open'`     | See enum below                                 |
| `payment_status`     | text        | NOT NULL, default `'unpaid'`   | `unpaid` / `paid`                              |
| `fulfillment_status` | text        | NOT NULL, default `'pending_pickup'` | `pending_pickup` / `delivered`           |
| `notes`              | text        | nullable                       | Per-request notes                              |
| `requested_at`       | timestamptz | NOT NULL, default now()        | Record creation time                           |
| `sold_at`            | timestamptz | nullable                       | Set when `state → sold`                        |
| `cancelled_at`       | timestamptz | nullable                       | Set when `state → cancelled`                   |
| `paid_at`            | timestamptz | nullable                       | Set when `payment_status → paid`               |
| `delivered_at`       | timestamptz | nullable                       | Set when `fulfillment_status → delivered`      |
| `refunded_at`        | timestamptz | nullable                       | Set when `state → refunded` (added in 0014)    |

**`state` enum:** `open` · `cancelled` · `sold` · `refunded`  
- `refunded` causes `sync_item_availability` to set the item back to `available`.

**Partial unique index:** `customer_items_one_open_per_item_idx` on `(item_id) WHERE state = 'open'`  
→ Prevents more than one open request per item at a time.

**Indexes:**
- `customer_items_item_idx` — btree on `(item_id, requested_at DESC)`
- `customer_items_customer_idx` — btree on `(customer_id, requested_at DESC)`

---

## Functions / RPCs

### `set_updated_at()` — trigger function
Reusable trigger that sets `updated_at = now()` before each UPDATE. Used by `items` and `lists` and `customers`.

### `sync_item_availability()` — trigger function
Fires AFTER INSERT/UPDATE/DELETE on `customer_items`.  
Recalculates `items.availability_status`:
- `sold` → any `customer_items` row with `state = 'sold'`
- `requested` → any row with `state = 'open'`  
- `available` → all other cases

### `search_items(query text, list_slug text)` — RPC
Full-text search over items using `'simple'` dictionary (bilingual — covers both Spanish and English columns).  
Optionally scoped to a public list. Returns `setof public.items`, ranked by relevance then `created_at DESC`.  
Granted to `anon` and `authenticated`; RLS on `items` still applies.

### `request_item(p_item_id, p_phone, p_name, p_notes, p_req_notes)` — RPC
Atomically upserts a `customers` row (by phone) then inserts an `open` `customer_items` row.  
Raises a `23505 unique_violation` if the item already has an open request.  
Returns the new `customer_items.id`.

---

## Row Level Security

| Table            | Anon                                    | Authenticated | Notes                             |
| ---------------- | --------------------------------------- | ------------- | --------------------------------- |
| `categories`     | SELECT                                  | ALL           |                                   |
| `tags`           | SELECT                                  | ALL           |                                   |
| `lists`          | SELECT where `is_public = true`         | ALL           | `whatsapp_phone` hidden via column grant |
| `list_items`     | SELECT where list is public             | ALL           |                                   |
| `items`          | SELECT if in a public list              | ALL           |                                   |
| `item_images`    | SELECT if item is in a public list      | ALL           |                                   |
| `item_tags`      | SELECT if item is in a public list      | ALL           |                                   |
| `customers`      | none                                    | ALL           | `customers_admin_all` policy      |
| `customer_items` | none                                    | ALL           | `customer_items_admin_all` policy |

**Admin model:** any authenticated Supabase user is admin — no role table, no email allow-list.

---

## Migration History

| File                              | Summary                                                                   |
| --------------------------------- | ------------------------------------------------------------------------- |
| `0001_init_schema.sql`            | Initial schema: categories, items, item_images, tags, item_tags, lists, list_items |
| `0002_rls_policies.sql`           | RLS policies for all public tables                                        |
| `0003_seed_categories_tags.sql`   | Seed data: categories and tags                                            |
| `0004_storage_bucket.sql`         | `item-images` storage bucket setup                                        |
| `0005_search_items_rpc.sql`       | `search_items` RPC (initial, English-only)                                |
| `0006_image_dimensions.sql`       | Add `width` and `height` to `item_images`                                 |
| `0007_list_whatsapp_phone.sql`    | Add `whatsapp_phone` to `lists`; column-level grant to hide from anon     |
| `0008_bilingual_content.sql`      | Add `name_en`/`description_en` to items, `name_en` to categories & tags  |
| `0009_search_items_bilingual.sql` | Rebuild `search_items` RPC with bilingual `'simple'` FTS                  |
| `0010_tags_created_at.sql`        | Add `created_at` to `tags`                                                |
| `0011_item_requests.sql`          | Add `comparison_price` to items; add `item_requests` table (later dropped)|
| `0012_customers_and_sales.sql`    | Drop `item_requests`; add `customers` + `customer_items`; drop `payment_status`/`fulfillment_status` from items; add `sync_item_availability` trigger; add `request_item` RPC |
| `0013_fix_search_items_rpc.sql`   | Recompile `search_items` after column drops; reset stale `availability_status` |
| `0014_add_refunded_state.sql`     | Add `refunded` to `customer_items.state`; add `refunded_at` column        |
| `0015_relax_whatsapp_phone.sql`   | Relax `whatsapp_phone` constraint to accept E.164 format                  |
