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

## Phase 2 — Public Catalog

- [ ] Public list page (`/en/l/[listSlug]`)
- [ ] Pinterest-style masonry grid (`MasonryGrid` component)
- [ ] `ItemCard` component (image, name, price, condition badge, sold/requested badge)
- [ ] Item detail page (`/en/i/[itemSlug]`)
- [ ] Image gallery / viewer (`ItemGallery` component)
- [ ] `RelatedItems` component (same category + shared tags)
- [ ] Search (full-text via `tsvector` index)
- [ ] Filters: category, tags, condition, availability, price range
- [ ] Toggle show/hide sold items (respects `lists.show_sold_items`)
- [ ] SEO metadata per list and item page

---

## Phase 3 — Cart & WhatsApp

- [ ] Cart store with Zustand (`lib/cart.ts`)
- [ ] `CartDrawer` component
- [ ] Add/remove items, show total
- [ ] Warn if cart items are no longer available (status revalidation)
- [ ] Generate WhatsApp checkout message with `wa.me` link
- [ ] Single-item "Request via WhatsApp" button on item detail page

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
