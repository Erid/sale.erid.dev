"use client"

import { useTranslations } from "next-intl"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Price } from "@/components/catalog/price"
import {
  Package,
  List,
  TrendingUp,
  ShoppingCart,
  CheckCircle,
  DollarSign,
  Clock,
  Users,
  AlertCircle,
  Truck,
  CreditCard,
  MessageSquare,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type {
  DashboardStats,
  FollowUpBuckets,
  FollowUpRecord,
  ListRevenue,
} from "@/lib/admin/queries"
import { useState, useTransition } from "react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

// ---------------------------------------------------------------------------
// Stat card (inventory counters)
// ---------------------------------------------------------------------------

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ElementType
  tone?: "terracotta" | "sage" | "amber" | "stone" | "ink"
}

function StatCard({ title, value, icon: Icon, tone = "ink" }: StatCardProps) {
  const iconBg: Record<string, string> = {
    terracotta: "bg-terracotta/10 text-terracotta",
    sage: "bg-sage text-sage-fg",
    amber: "bg-amber-warm text-amber-warm-fg",
    stone: "bg-stone text-stone-fg",
    ink: "bg-muted text-muted-foreground",
  }
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-4 shadow-soft space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
        <div className={cn("rounded-lg p-1.5", iconBg[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="font-serif text-3xl font-semibold text-foreground">{value}</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Financial summary card
// ---------------------------------------------------------------------------

interface FinancialCardProps {
  title: string
  usdAmount: number
  crcAmount: number
  description?: string
  icon: React.ElementType
  tone?: "terracotta" | "sage" | "amber"
}

function FinancialCard({
  title,
  usdAmount,
  crcAmount,
  description,
  icon: Icon,
  tone = "terracotta",
}: FinancialCardProps) {
  const iconBg: Record<string, string> = {
    terracotta: "bg-terracotta/10 text-terracotta",
    sage: "bg-sage text-sage-fg",
    amber: "bg-amber-warm text-amber-warm-fg",
  }
  const hasAny = usdAmount > 0 || crcAmount > 0
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5 shadow-soft space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
        <div className={cn("rounded-lg p-1.5", iconBg[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {hasAny ? (
        <div className="space-y-1">
          {usdAmount > 0 && (
            <Price
              amount={usdAmount}
              currency="USD"
              className="block font-serif text-2xl font-bold text-foreground"
            />
          )}
          {crcAmount > 0 && (
            <Price
              amount={crcAmount}
              currency="CRC"
              className={cn(
                "block",
                usdAmount > 0
                  ? "text-sm text-muted-foreground"
                  : "font-serif text-2xl font-bold text-foreground",
              )}
            />
          )}
        </div>
      ) : (
        <p className="font-serif text-2xl font-bold text-muted-foreground/50">—</p>
      )}
      {description && (
        <p className="text-xs text-muted-foreground border-t border-border/40 pt-3">
          {description}
        </p>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Follow-up record row with inline actions
// ---------------------------------------------------------------------------

interface FollowUpRowProps {
  record: FollowUpRecord
  locale: string
  onAction: () => void
}

function FollowUpRow({ record, locale, onAction }: FollowUpRowProps) {
  const t = useTranslations("admin.dashboard")
  const [, startTransition] = useTransition()

  const handleMarkPaid = () => {
    startTransition(async () => {
      const supabase = createClient()
      const now = new Date().toISOString()

      // If already delivered, mark as sold at the same time
      const updates =
        record.fulfillment_status === "delivered"
          ? { payment_status: "paid", paid_at: now, state: "sold", sold_at: now }
          : { payment_status: "paid", paid_at: now }

      const { error } = await supabase.from("customer_items").update(updates).eq("id", record.id)
      if (error) {
        toast.error("Failed to update")
        return
      }
      toast.success(record.fulfillment_status === "delivered" ? "Marked as sold" : "Marked as paid")
      onAction()
    })
  }

  const handleMarkDelivered = () => {
    startTransition(async () => {
      const supabase = createClient()
      const now = new Date().toISOString()

      // If already paid, mark as sold at the same time
      const updates =
        record.payment_status === "paid"
          ? { fulfillment_status: "delivered", delivered_at: now, state: "sold", sold_at: now }
          : { fulfillment_status: "delivered", delivered_at: now }

      const { error } = await supabase.from("customer_items").update(updates).eq("id", record.id)
      if (error) {
        toast.error("Failed to update")
        return
      }
      toast.success(record.payment_status === "paid" ? "Marked as sold" : "Marked as delivered")
      onAction()
    })
  }

  const item = record.item
  const customer = record.customer

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString(locale === "es" ? "es-CR" : "en-US", {
      month: "short",
      day: "numeric",
    })
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-3">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/${locale}/admin/items/${record.item_id}`}
            className="text-sm font-medium truncate hover:underline"
          >
            {item?.name ?? "—"}
          </Link>
          {item && (
            <Price
              amount={item.price}
              currency={item.currency as "USD" | "CRC"}
              className="text-sm text-muted-foreground shrink-0"
            />
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <Link
            href={`/${locale}/admin/customers/${record.customer_id}`}
            className="text-xs text-muted-foreground hover:underline truncate"
          >
            {customer?.name ?? "—"}
          </Link>
          <span className="text-xs text-muted-foreground/50">·</span>
          <span className="text-xs text-muted-foreground">{formatDate(record.requested_at)}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {record.state === "open" && (
          <>
            <button
              onClick={handleMarkPaid}
              className="text-xs rounded-lg border border-border bg-background px-2.5 py-1 font-medium hover:bg-muted transition-colors"
            >
              {t("markPaid")}
            </button>
            <button
              onClick={handleMarkDelivered}
              className="text-xs rounded-lg border border-sage bg-sage/10 text-sage-fg px-2.5 py-1 font-medium hover:bg-sage/20 transition-colors"
            >
              {t("markDelivered")}
            </button>
          </>
        )}
        {record.state === "sold" && record.payment_status === "unpaid" && (
          <button
            onClick={handleMarkPaid}
            className="text-xs rounded-lg border border-border bg-background px-2.5 py-1 font-medium hover:bg-muted transition-colors"
          >
            {t("markPaid")}
          </button>
        )}
        {record.state === "sold" && record.fulfillment_status === "pending_pickup" && (
          <button
            onClick={handleMarkDelivered}
            className="text-xs rounded-lg border border-sage bg-sage/10 text-sage-fg px-2.5 py-1 font-medium hover:bg-sage/20 transition-colors"
          >
            {t("markDelivered")}
          </button>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Collapsible follow-up section
// ---------------------------------------------------------------------------

interface FollowUpSectionProps {
  title: string
  description: string
  records: FollowUpRecord[]
  tone: "amber" | "terracotta" | "stone"
  icon: React.ElementType
  locale: string
  onAction: () => void
}

function FollowUpSection({
  title,
  description,
  records,
  tone,
  icon: Icon,
  locale,
  onAction,
}: FollowUpSectionProps) {
  const [open, setOpen] = useState(true)

  const toneBadge: Record<string, string> = {
    amber: "bg-amber-warm/10 text-amber-warm-fg border-amber-warm/20",
    terracotta: "bg-terracotta/10 text-terracotta border-terracotta/20",
    stone: "bg-stone text-stone-fg border-stone/20",
  }
  const toneIcon: Record<string, string> = {
    amber: "text-amber-warm-fg",
    terracotta: "text-terracotta",
    stone: "text-stone-fg",
  }

  return (
    <div className="rounded-2xl border border-border/50 bg-card shadow-soft overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left"
      >
        <Icon className={cn("h-4 w-4 shrink-0", toneIcon[tone])} />
        <span className="flex-1 text-sm font-medium">{title}</span>
        {records.length > 0 ? (
          <span
            className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border", toneBadge[tone])}
          >
            {records.length}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground/50">0</span>
        )}
      </button>
      {open && (
        <div className="divide-y divide-border/40 border-t border-border/40">
          {records.length > 0 ? (
            <>
              <p className="px-4 py-2 text-xs text-muted-foreground bg-muted/30">{description}</p>
              {records.map((r) => (
                <FollowUpRow key={r.id} record={r} locale={locale} onAction={onAction} />
              ))}
            </>
          ) : (
            <div className="px-4 py-3">
              <p className="text-xs text-muted-foreground/60">All clear</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main dashboard client component
// ---------------------------------------------------------------------------

interface DashboardClientProps {
  stats: DashboardStats
  followUp: FollowUpBuckets
  listRevenue: ListRevenue[]
  locale: string
}

export function DashboardClient({
  stats,
  followUp: initialFollowUp,
  listRevenue,
  locale,
}: DashboardClientProps) {
  const t = useTranslations("admin")
  const td = useTranslations("admin.dashboard")
  const [followUp, setFollowUp] = useState(initialFollowUp)

  const byCurrencyCount = t("stats.byCurrencyCount", {
    usd: stats.byCurrency.USD.itemCount,
    crc: stats.byCurrency.CRC.itemCount,
  })

  const refreshFollowUp = async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("customer_items")
      .select(
        "id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, paid_at, delivered_at, customers(id, name, phone), items(id, name, slug, price, currency)",
      )
      .in("state", ["open", "sold"])
      .order("requested_at", { ascending: true })

    if (!data) return

    const records = (data as unknown[]).map((r) => {
      const row = r as Record<string, unknown>
      const { customers, items, ...rest } = row
      return { ...rest, customer: customers, item: items } as unknown as FollowUpRecord
    })

    setFollowUp({
      deliveredAwaitingPayment: records.filter(
        (r) =>
          r.state === "sold" &&
          r.payment_status === "unpaid" &&
          r.fulfillment_status === "delivered",
      ),
      paidAwaitingDelivery: records.filter(
        (r) =>
          r.state === "sold" &&
          r.payment_status === "paid" &&
          r.fulfillment_status === "pending_pickup",
      ),
      requestedNoAction: records.filter((r) => r.state === "open"),
    })
  }

  const totalFollowUp =
    followUp.deliveredAwaitingPayment.length +
    followUp.paidAwaitingDelivery.length +
    followUp.requestedNoAction.length

  const listsWithRevenue = listRevenue.filter((l) => l.paidRevenue.USD > 0 || l.paidRevenue.CRC > 0)

  return (
    <div className="space-y-8 max-w-5xl pb-20 lg:pb-0">
      {/* Header */}
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
          {t("nav.dashboard")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {stats.totalItems} items · {byCurrencyCount}
        </p>
      </div>

      {/* Inventory stats */}
      <section>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          {td("inventory")}
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <StatCard
            title={t("stats.available")}
            value={stats.available}
            icon={ShoppingCart}
            tone="sage"
          />
          <StatCard
            title={t("stats.requested")}
            value={stats.requested}
            icon={Clock}
            tone="amber"
          />
          <StatCard title={t("stats.sold")} value={stats.sold} icon={CheckCircle} tone="stone" />
          <StatCard
            title={t("stats.totalItems")}
            value={stats.totalItems}
            icon={Package}
            tone="ink"
          />
          <StatCard
            title={t("stats.totalCustomers")}
            value={stats.totalCustomers}
            icon={Users}
            tone="ink"
          />
          <StatCard
            title={t("stats.needsFollowUp")}
            value={stats.needsFollowUp}
            icon={AlertCircle}
            tone="terracotta"
          />
        </div>
      </section>

      {/* Financial summary */}
      <section>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          {td("financial")}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FinancialCard
            title={t("stats.paidRevenue")}
            usdAmount={stats.byCurrency.USD.paidRevenue}
            crcAmount={stats.byCurrency.CRC.paidRevenue}
            description="Sold items with payment confirmed"
            icon={CheckCircle}
            tone="sage"
          />
          <FinancialCard
            title={t("stats.toCollect")}
            usdAmount={stats.byCurrency.USD.toCollect}
            crcAmount={stats.byCurrency.CRC.toCollect}
            description="Sold but payment not yet received"
            icon={CreditCard}
            tone="terracotta"
          />
          <FinancialCard
            title={t("stats.toDeliver")}
            usdAmount={stats.byCurrency.USD.toDeliver}
            crcAmount={stats.byCurrency.CRC.toDeliver}
            description="Paid but not yet handed over"
            icon={Truck}
            tone="amber"
          />
        </div>
      </section>

      {/* Follow-up buckets */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {td("followUp")}
          </p>
          {totalFollowUp > 0 && (
            <span className="text-xs bg-terracotta/10 text-terracotta font-semibold px-2 py-0.5 rounded-full">
              {totalFollowUp}
            </span>
          )}
        </div>
        {totalFollowUp === 0 ? (
          <div className="rounded-2xl border border-border/50 bg-card shadow-soft px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">{td("followUpEmpty")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <FollowUpSection
              title={td("deliveredAwaitingPayment")}
              description={td("deliveredAwaitingPaymentDesc")}
              records={followUp.deliveredAwaitingPayment}
              tone="terracotta"
              icon={CreditCard}
              locale={locale}
              onAction={refreshFollowUp}
            />
            <FollowUpSection
              title={td("paidAwaitingDelivery")}
              description={td("paidAwaitingDeliveryDesc")}
              records={followUp.paidAwaitingDelivery}
              tone="amber"
              icon={Truck}
              locale={locale}
              onAction={refreshFollowUp}
            />
            <FollowUpSection
              title={td("requestedNoAction")}
              description={td("requestedNoActionDesc")}
              records={followUp.requestedNoAction}
              tone="stone"
              icon={MessageSquare}
              locale={locale}
              onAction={refreshFollowUp}
            />
          </div>
        )}
      </section>

      {/* Per-list revenue */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {td("listRevenue")}
          </p>
          <Link href={`/${locale}/admin/lists`} className="text-xs text-primary hover:underline">
            {td("viewAll")}
          </Link>
        </div>
        <div className="rounded-2xl border border-border/50 bg-card shadow-soft divide-y divide-border/40">
          {listsWithRevenue.length > 0 ? (
            listsWithRevenue.map((list) => (
              <div key={list.id} className="flex items-center gap-3 px-4 py-3">
                <Link
                  href={`/${locale}/admin/lists/${list.id}`}
                  className="flex-1 text-sm font-medium hover:underline truncate"
                >
                  {list.name}
                </Link>
                <div className="flex items-center gap-3 shrink-0">
                  {list.paidRevenue.USD > 0 && (
                    <Price
                      amount={list.paidRevenue.USD}
                      currency="USD"
                      className="text-sm font-semibold"
                    />
                  )}
                  {list.paidRevenue.CRC > 0 && (
                    <Price
                      amount={list.paidRevenue.CRC}
                      currency="CRC"
                      className="text-sm font-semibold"
                    />
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="px-4 py-4">
              <p className="text-sm text-muted-foreground">{td("listRevenueEmpty")}</p>
            </div>
          )}
        </div>
      </section>

      {/* Quick actions */}
      <section>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/${locale}/admin/items/new`}
            className={cn(buttonVariants({ variant: "pill" }), "gap-1.5")}
          >
            <Package className="h-4 w-4" />
            New Item
          </Link>
          <Link
            href={`/${locale}/admin/customers`}
            className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
          >
            <Users className="h-4 w-4" />
            {t("nav.customers")}
          </Link>
          <Link
            href={`/${locale}/admin/sales`}
            className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
          >
            <DollarSign className="h-4 w-4" />
            {t("nav.sales")}
          </Link>
          <Link
            href={`/${locale}/admin/lists`}
            className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
          >
            <List className="h-4 w-4" />
            {t("nav.lists")}
          </Link>
          <Link
            href={`/${locale}`}
            target="_blank"
            className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
          >
            <TrendingUp className="h-4 w-4" />
            View Public Site
          </Link>
        </div>
      </section>
    </div>
  )
}
