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

## Phase 4 — Admin

- [ ] Admin login page (`/en/admin/login`)
- [ ] Auth guard middleware for `/admin/*` routes
- [ ] Dashboard with stat cards (total, available, requested, paid, delivered, sold, revenue)
- [ ] Item list page with search + filters (`/en/admin/items`)
- [ ] Create/edit item form (`ItemForm` component)
- [ ] Image upload with drag-and-drop reorder (`ImageUploader` component)
- [ ] Status management: availability, payment, fulfillment
- [ ] List management (`/en/admin/lists` — `ListEditor` component)
- [ ] Assign items to lists, set sort_order
- [ ] Copy public share link from admin
- [ ] Toggle list public/private and show_sold_items

---

## Phase 5 — Polish

- [ ] Better mobile UX (touch-friendly, swipe gestures)
- [ ] Loading skeletons and empty states
- [ ] Toast notifications (sonner)
- [ ] Error boundaries and user-friendly error pages
- [ ] Open Graph / Twitter Card metadata for shared URLs
- [ ] Seed real items (CSV import or manual)
- [ ] Deployment config (Vercel, env vars, domain)
- [ ] Bulk CSV import (nice-to-have)
- [ ] Duplicate item action (nice-to-have)
- [ ] Drag-and-drop item ordering in lists (nice-to-have)
