# Progress Tracker

## Phase 1 — Foundation ✅

- [x] Create Next.js project (Next.js 16, TypeScript, Tailwind 4, App Router, ESLint)
- [x] Pin Node version via `.nvmrc` (Node 24)
- [x] Install runtime dependencies (@supabase/supabase-js, @supabase/ssr, next-intl, zustand, zod, react-hook-form, lucide-react, cva, clsx, tailwind-merge)
- [x] Initialize shadcn/ui with default theme; pre-add primitives (button, card, badge, dialog, sheet, drawer, input, textarea, select, dropdown-menu, tabs, table, form, sonner, command, skeleton)
- [x] Create Supabase project via MCP (`sell-erid-dev`, ref: `vdodkiqzyhsjxnoiogff`, region: us-east-1)
- [x] Write Supabase clients: `lib/supabase/client.ts`, `server.ts`, `admin.ts`
- [x] Database schema migration (`0001_init_schema.sql`) — applied to remote
- [x] RLS policies migration (`0002_rls_policies.sql`) — applied to remote
- [x] Seed categories and tags (`0003_seed_categories_tags.sql`) — applied to remote
- [x] Create `item-images` Storage bucket with public-read + authenticated-write policies (`0004_storage_bucket.sql`) — applied to remote
- [x] Configure next-intl (locale-prefixed, en/es, browser detection, `proxy.ts`, `i18n/routing.ts`, `i18n/request.ts`, `i18n/navigation.ts`)
- [x] Seed translation files (`messages/en.json`, `messages/es.json`)
- [x] Create `app/[locale]/layout.tsx` with `NextIntlClientProvider` and `LocaleSwitcher`
- [x] Create `app/[locale]/page.tsx` placeholder
- [x] Create `app/api/health/route.ts` for connectivity check
- [x] Write project docs (`docs/PROJECT.md`, `docs/DECISIONS.md`, `docs/PROGRESS.md`)
- [x] Write `README.md`, `.env.local.example`, `.gitignore`
- [x] Verify `npm run build` succeeds
- [x] **ACTION NEEDED:** Fill in `SUPABASE_SERVICE_ROLE_KEY` and `NEXT_PUBLIC_WHATSAPP_PHONE` in `.env.local`  
       Get service role key from: https://supabase.com/dashboard/project/vdodkiqzyhsjxnoiogff/settings/api-keys

---

## Phase 2 — Public Catalog ✅

Phase 2 complete (May 2026). All routes, components, and infrastructure are in place.

- [x] Database migration: `search_items` RPC function with GIN tsvector full-text search (`0005_search_items_rpc.sql`)
- [x] Database migration: `width`/`height` NOT NULL columns on `item_images` (`0006_image_dimensions.sql`)
- [x] `lib/catalog/types.ts` — shared domain types (Item, List, ItemImage, FilterState, etc.)
- [x] `lib/catalog/image.ts` — `getImagePublicUrl` and `getImageTransformUrl` helpers
- [x] `lib/catalog/filters.ts` — Zod schema, `parseFilters`, `filtersToSearchParams`, `hasActiveFilters`
- [x] `lib/catalog/queries.ts` — `getPublicLists`, `getPublicListBySlug`, `getItemBySlug`, `getRelatedItems`, `searchItems`, `getCategories`, `getTags`
- [x] Shared catalog primitives: `price.tsx`, `condition-badge.tsx`, `item-status-badge.tsx`, `empty-state.tsx`
- [x] `components/catalog/item-card.tsx` — image-first card with badges, hover effects
- [x] `components/catalog/public-list-card.tsx` — cover collage card for lists index
- [x] `components/catalog/item-masonry.tsx` — `react-photo-album` MasonryPhotoAlbum wrapper
- [x] `components/catalog/filter-bar.tsx` — search, category, tags, condition, price range, sold toggle; mobile Sheet
- [x] `components/catalog/catalog-shell.tsx` — client orchestrator; URL-driven filters + optimistic Supabase refetch
- [x] `components/catalog/item-gallery.tsx` — client lightbox with keyboard navigation and thumbnails
- [x] `components/catalog/related-items.tsx` — RSC; same category/tags, max 6
- [x] `app/[locale]/page.tsx` — public lists index with `PublicListCard` grid
- [x] `app/[locale]/l/[listSlug]/page.tsx` + `not-found.tsx` — list detail with `CatalogShell`, `generateMetadata`
- [x] `app/[locale]/i/[itemSlug]/page.tsx` + `not-found.tsx` — item detail with gallery, metadata, related items, Phase 3 CTA placeholders, `generateMetadata` with OG/Twitter cards
- [x] Translation keys added: `home.publicLists/viewList/listsEmpty/itemCount`, full `catalog.*` namespace, `item.gallery.*`, `item.cartComingSoon`
- [x] `scripts/seed-demo.ts` — idempotent TS seeder; 8 items + picsum images + demo list; `npm run seed:demo`
- [x] `app/sitemap.ts` — all locale + list + item URLs
- [x] `app/robots.ts` — allow all, block `/admin` and `/api`

---

## Phase 3 — Cart & WhatsApp ✅

Phase 3 complete (May 2026). WhatsApp phone is fully privacy-protected; cart is persistent and list-scoped.

- [x] Database migration: `lists.whatsapp_phone` NOT NULL column with format check (`0007_list_whatsapp_phone.sql`)
- [x] Phone hidden via table-level SELECT REVOKE + per-column re-grant (excludes `whatsapp_phone`) for `anon` and `authenticated`
- [x] Remove `NEXT_PUBLIC_WHATSAPP_PHONE`; replaced with server-only `WHATSAPP_PHONE` (seed fallback only)
- [x] Update `scripts/seed-demo.ts` to set `whatsapp_phone` on the demo list
- [x] `lib/catalog/queries.ts` — explicit `LIST_SAFE_COLUMNS` constant; `getItemBySlug` returns `primaryListSlug`
- [x] `lib/catalog/types.ts` — `ItemWithDetails.primaryListSlug`
- [x] `lib/cart/types.ts` — `CartEntry`, `AddResult` types
- [x] `lib/cart/store.ts` — Zustand store with `persist` + `skipHydration`, single-list-per-cart rule
- [x] `lib/cart/checkout.ts` — `requestWhatsAppCheckout` client helper (POST to `/api/whatsapp`, returns `ready/review/all_unavailable/error`)
- [x] `lib/whatsapp/message.ts` — server-side `buildWaMeUrl` with bilingual message builder (en/es)
- [x] `app/api/whatsapp/route.ts` — POST endpoint; service_role reads phone, validates items, returns `{ url, unavailable[] }`; `no-store` + `noindex` headers
- [x] `components/cart/cart-hydrator.tsx` — SSR-safe localStorage rehydration
- [x] `components/cart/cart-button.tsx` — header button with item count badge
- [x] `components/cart/cart-drawer.tsx` — Sheet with live item revalidation, total, checkout flow, unavailable review dialog
- [x] `components/cart/add-to-cart-button.tsx` — add/remove button with different-list confirm dialog
- [x] `components/cart/cart-header-controls.tsx` — client wrapper for button + drawer state
- [x] `components/catalog/item-actions.tsx` — item page CTAs: Add to Cart + Request via WhatsApp
- [x] `app/[locale]/layout.tsx` — mounts `CartHydrator`, `CartHeaderControls`, `Toaster`
- [x] `app/[locale]/i/[itemSlug]/page.tsx` — replaces disabled placeholders with `<ItemActions>`
- [x] Translation keys: `cart.*` expanded, new `whatsapp.*` namespace (en + es)
- [x] `docs/DECISIONS.md` — ADR-006: per-list phone privacy pattern
- [x] Verified: `npm run build` clean, `seed:demo` works, `.next/` scan finds no phone digits, PostgREST rejects `whatsapp_phone` column for anon key, Supabase advisors show no new warnings

---

## Phase 4 — Admin ✅

Phase 4 complete (May 2026). Full admin section with auth, item/list CRUD, image management, and WhatsApp phone privacy preserved.

- [x] `npx shadcn@latest add form label switch checkbox alert-dialog separator tooltip popover`
- [x] `components/ui/form.tsx` — manually authored (shadcn base-nova theme uses @base-ui/react, form component not in registry)
- [x] `app/[locale]/admin/login/page.tsx` — email+password login with `<LoginForm>` client component
- [x] `components/admin/login-form.tsx` — RHF + zodResolver(loginSchema), `supabase.auth.signInWithPassword`
- [x] `app/[locale]/admin/layout.tsx` — server-side auth guard via `getClaims()`, redirect to `/admin/login`
- [x] `components/admin/admin-shell.tsx` — responsive sidebar with nav items, sign-out
- [x] `components/public-header-guard.tsx` — hides public header on `/admin/*` routes
- [x] `lib/admin/schemas.ts` — `itemSchema`, `listSchema`, `loginSchema`, `slugify` helper
- [x] `lib/admin/queries.ts` — `getDashboardStats`, `getAdminItems`, `getAdminItem`, `getAdminLists`, `getAdminList`, `getListItemIds`, slug uniqueness helpers
- [x] `app/[locale]/admin/page.tsx` — dashboard with stat cards (inventory + revenue) and quick actions
- [x] `app/[locale]/admin/items/page.tsx` — paginated items table with search, category, availability filters
- [x] `app/[locale]/admin/items/new/page.tsx` — create item form
- [x] `app/[locale]/admin/items/[id]/page.tsx` — edit item form
- [x] `components/admin/items-table.tsx` — table with thumbnails, badges, action menu (edit/delete)
- [x] `components/admin/item-form.tsx` — full CRUD form: basics, pricing, status, details, tags, lists, images sections
- [x] `components/admin/image-uploader.tsx` — direct-to-Storage upload, client-side dimension probing, drag reorder, primary, alt text, delete
- [x] Item delete: `AlertDialog` confirm → remove Storage objects → delete DB row (cascades)
- [x] `app/[locale]/admin/lists/page.tsx` — collections table with public-link copy
- [x] `app/[locale]/admin/lists/new/page.tsx` — create list form
- [x] `app/[locale]/admin/lists/[id]/page.tsx` — edit list form (fetches `whatsapp_phone` via API route)
- [x] `components/admin/lists-table.tsx` — table with public/private badges, copy link, delete
- [x] `components/admin/list-editor.tsx` — list CRUD form: details, visibility switches, WhatsApp phone, item picker
- [x] `app/api/admin/lists/[id]/phone/route.ts` — GET/PUT `whatsapp_phone` via `createAdminClient()`, auth-checked, `no-store`/`noindex` headers
- [x] Translation keys extended: full `admin.*` namespace (en + es) including `signIn.*`, `nav.*`, `itemsPage.*`, `itemForm.*`, `imageUploader.*`, `listsPage.*`, `listEditor.*`
- [x] `npm run build` passes with 0 TypeScript errors
- [x] `docs/DECISIONS.md` — ADR-007: direct browser upload with client-side dimension probing
- [x] `README.md` — admin bootstrapping documentation

---

## Phase 5 — Polish ✅

Phase 5 complete (May 2026). Bilingual content, admin taxonomy manager, category dropdown bug fix, and targeted UX polish.

- [x] Database migration: `name_en`/`description_en` sidecar columns on `items` (optional); `name_en` NOT NULL on `categories` and `tags` with backfill (`0008_bilingual_content.sql`)
- [x] Database migration: `search_items` RPC updated to cover all four text columns using `'simple'` tsvector config for bilingual FTS (`0009_search_items_bilingual.sql`)
- [x] `lib/catalog/types.ts` — `name_en`/`description_en` added to `Item`; `name_en` added to `Category` and `Tag`
- [x] `lib/i18n/localized.ts` — `pickLocalized` and `pickDescription` helpers for locale-aware display
- [x] `lib/catalog/queries.ts` — all category/tag `select` calls include `name_en`
- [x] `lib/admin/queries.ts` — category/tag selects include `name_en`; added `getAdminCategories`, `getAdminTags`, `isCategorySlugTaken`, `isTagSlugTaken` with item-count aggregation
- [x] `lib/admin/schemas.ts` — `itemSchema` extended with `name_en`/`description_en`; new `taxonomySchema` for categories and tags
- [x] `components/catalog/item-card.tsx` — uses `pickLocalized` for title and alt text
- [x] `app/[locale]/i/[itemSlug]/page.tsx` — uses `pickLocalized`/`pickDescription` for heading, description, tags, category; `generateMetadata` uses localized title/description
- [x] `app/[locale]/l/[listSlug]/page.tsx` — Twitter card added to `generateMetadata`
- [x] `components/catalog/filter-bar.tsx` — category and tag option labels use `pickLocalized`
- [x] `components/admin/item-form.tsx` — "Name (English)" and "Description (English)" optional fields added under basics section; persisted to DB
- [x] Fix category dropdown bug: `SelectValue` in `items-table.tsx` and `item-form.tsx` now renders the category name, not its UUID
- [x] `components/admin/categories-manager.tsx` — full CRUD with inline create/edit dialog, item-count display, delete confirmation
- [x] `components/admin/tags-manager.tsx` — full CRUD with inline create/edit dialog, item-count display, delete confirmation
- [x] `app/[locale]/admin/(protected)/categories/page.tsx` — categories admin page
- [x] `app/[locale]/admin/(protected)/tags/page.tsx` — tags admin page
- [x] `components/admin/admin-shell.tsx` — "Categories" and "Tags" nav entries added
- [x] `app/[locale]/loading.tsx` — masonry skeleton for catalog routes
- [x] `app/[locale]/error.tsx` — user-friendly error page with "Try again" button
- [x] `app/[locale]/admin/(protected)/error.tsx` — admin error page with "Try again" button
- [x] Translation keys extended: `admin.nav.categories/tags`, `admin.itemForm.fields.nameEn/descriptionEn`, `admin.categoriesPage.*`, `admin.tagsPage.*`, `errors.*` (en + es)
- [x] `npm run build` passes with 0 TypeScript errors; `npm run lint` shows only pre-existing warnings/errors
- [x] `get_advisors` — no new security or performance findings from the new migrations
- [x] `docs/DECISIONS.md` — ADR-008: bilingual sidecar columns + `'simple'` tsvector

---

## Phase 6 — Polish ✅

Phase 6 complete (May 2026). Mobile UX improvements, consistent sonner coverage, bulk CSV import, and drag-and-drop list ordering.

- [x] `lib/hooks/use-swipe.ts` — `useSwipe` hook for horizontal touch swipe detection (no new dependency)
- [x] `components/catalog/item-gallery.tsx` — swipe left/right to navigate images in main view and lightbox; larger touch targets on nav buttons (44 px min on mobile) for prev/next/close/zoom
- [x] `components/cart/cart-drawer.tsx` — drag handle bar at top of Sheet on mobile; Remove button bumped to 44 px tap target on mobile
- [x] `components/catalog/filter-bar.tsx` — mobile filter trigger button bumped to 44 px; search clear button has min 32 px target
- [x] `components/cart/add-to-cart-button.tsx` — `toast.success(cart.added)` on add; `toast(cart.removed)` on remove
- [x] `components/admin/admin-shell.tsx` — `toast.success(admin.signedOut)` after sign-out
- [x] `components/admin/items-table.tsx` — fix wrong i18n key on delete error (`common.error`)
- [x] Translation keys: `cart.added`, `cart.removed`, `admin.signedOut` (en + es)
- [x] `lib/admin/schemas.ts` — `csvItemSchema` + `CsvItemInput` type for CSV row validation
- [x] `app/api/admin/items/import/route.ts` — POST endpoint; auth-checked, parses CSV via papaparse, validates per-row, auto-generates slugs with uniqueness suffix, inserts via service_role, returns `{ inserted, errors[] }`
- [x] `components/admin/items-import.tsx` — file picker with drag-and-drop zone, download template link, results panel (inserted count + per-row error table), toast on complete
- [x] `app/[locale]/admin/(protected)/items/import/page.tsx` — admin import page
- [x] `app/[locale]/admin/(protected)/items/page.tsx` — "Import Items" button added next to "New Item"
- [x] `public/admin/items-template.csv` — downloadable CSV template with all supported columns
- [x] Translation keys: full `admin.itemsImport.*` namespace (en + es)
- [x] `components/admin/list-editor.tsx` — items section replaced with `@dnd-kit/sortable` `SortableContext`; each item rendered as a draggable card with thumbnail, name, grip handle, and remove button; `TouchSensor` with 250 ms delay for mobile; order persisted via existing `sort_order` mapping in `onSubmit`
- [x] `npm run build` passes with 0 TypeScript errors; no new lint errors introduced

---

## Phase 7 — Customers & Sales Tracking ✅

Phase 7 complete (May 2026). Replaced thin `item_requests` model with a full customer-centric tracking system.

- [x] `supabase/migrations/0012_customers_and_sales.sql` — drop `item_requests`; drop `payment_status`/`fulfillment_status` from `items`; create `customers` (phone-unique); create `customer_items` with partial-unique-open index and lifecycle timestamps; `sync_item_availability` trigger; `request_item` RPC; applied to remote
- [x] `supabase/migrations/0012b_fix_function_security.sql` — revoke anon/public execute on RPC and trigger functions; fix mutable `search_path`
- [x] `lib/catalog/types.ts` — drop `PaymentStatus`/`FulfillmentStatus` from `Item`; add `Customer`, `CustomerItem`, `CustomerItemState` types
- [x] `lib/admin/schemas.ts` — drop status fields from `itemSchema`/`csvItemSchema`; add `customerSchema`, `createCustomerItemSchema`
- [x] `lib/admin/customers.ts` (new) — `listCustomers`, `getCustomer`, `findCustomerByPhone`, `searchCustomers`, `createCustomer`, `updateCustomer`, `deleteCustomer` server actions
- [x] `lib/admin/requests.ts` (rewritten) — `requestItem`, `cancelRequest`, `markSold`, `setPaymentStatus`, `setFulfillmentStatus`, `getActiveRecord`
- [x] `lib/admin/queries.ts` — updated `getDashboardStats` (stats from `customer_items`); new `getRecentCustomerItems`, `getSalesActivity`; `AdminItemRow.activeRecord`
- [x] `components/admin/request-dialog.tsx` (new) — customer picker combobox (search + inline create)
- [x] `components/catalog/admin-item-panel.tsx` — refactored to use `RequestDialog` and lifecycle actions; shows `currentCustomer` card with WhatsApp/call/profile links
- [x] `app/[locale]/i/[itemSlug]/page.tsx` — passes `activeRecord` instead of `latestRequest`
- [x] `components/admin/customers-table.tsx` (new) — searchable table with activity badges
- [x] `components/admin/customer-form.tsx` (new) — create/edit customer form with delete
- [x] `components/admin/customer-activity.tsx` (new) — active / completed / cancelled record sections with inline actions
- [x] `app/[locale]/admin/(protected)/customers/page.tsx` (new) — customer list page
- [x] `app/[locale]/admin/(protected)/customers/[id]/page.tsx` (new) — customer detail with activity
- [x] `app/[locale]/admin/(protected)/customers/new/page.tsx` (new) — new customer page
- [x] `components/admin/sales-table.tsx` (new) — sales activity table with filter and inline actions
- [x] `app/[locale]/admin/(protected)/sales/page.tsx` (new) — sales / activity feed page
- [x] `components/admin/items-table.tsx` — Customer column; removed payment filter; "View customer" dropdown action
- [x] `components/admin/item-form.tsx` — removed availability/payment/fulfillment fields (status is now derived)
- [x] `app/api/admin/items/import/route.ts` — removed payment/fulfillment columns from CSV importer
- [x] `public/admin/items-template.csv` — regenerated without status columns
- [x] `components/admin/admin-shell.tsx` — Customers and Sales nav entries
- [x] `app/[locale]/admin/(protected)/page.tsx` — updated stat cards (totalCustomers, needsFollowUp); recent activity feed; quick-action buttons for Customers/Sales
- [x] Translation keys: `admin.nav.customers/sales`, `admin.requestDialog.*`, `admin.customersPage.*`, `admin.customerForm.*`, `admin.customerDetail.*`, `admin.salesPage.*`; removed obsolete `admin.itemPanel.requestDialog.*`, `admin.itemPanel.latestRequest`, `admin.stats.paid/delivered` (en + es)
- [x] `npm run build` passes with 0 TypeScript errors; all 35 routes registered
- [x] `get_advisors` — new function security issues resolved (revoked anon execute, fixed search_path)
- [x] `docs/PROJECT.md` — updated Item schema; added Customers and Customer Items entity descriptions
