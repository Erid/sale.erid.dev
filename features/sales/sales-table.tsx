"use client"

import { useTransition } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Loader2, Package, User } from "lucide-react"
import { Price } from "@/components/catalog/price"
import { Pagination } from "@/components/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Link, useRouter } from "@/i18n/navigation"
import { formatDate } from "@/lib/format-date"
import { cn } from "@/lib/utils"
import type { SaleRow, SalesFilter } from "./queries"
import { SaleActions } from "./sale-actions"
import { FulfillmentBadge, PaymentBadge, SaleStateBadge } from "./sale-badges"

interface SalesTableProps {
  sales: SaleRow[]
  /** How many records match the filter, on every page. */
  total: number
  filter: SalesFilter
  page: number
  pageSize: number
}

export function SalesTable({ sales, total, filter, page, pageSize }: SalesTableProps) {
  const t = useTranslations("admin.salesPage")
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const filterLabels: Record<SalesFilter, string> = {
    all: t("filter.all"),
    needs_follow_up: t("filter.needsFollowUp"),
    open: t("filter.open"),
    sold: t("filter.sold"),
    cancelled: t("filter.cancelled"),
    refunded: t("filter.refunded"),
  }

  // The filter lives in the address, so a filtered table can be reloaded or shared.
  function show(filter: SalesFilter, page: number) {
    const params = new URLSearchParams()
    if (filter !== "all") params.set("filter", filter)
    if (page > 1) params.set("page", String(page))
    startTransition(() => router.replace(`/admin/sales?${params}`))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <Select value={filter} onValueChange={(value) => show(value as SalesFilter, 1)}>
          <SelectTrigger className="w-48">
            <SelectValue>{filterLabels[filter]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {Object.entries(filterLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{t("count", { count: total })}</span>
        {isPending && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      {sales.length === 0 ? (
        <p className="text-sm text-muted-foreground py-12 text-center">{t("empty")}</p>
      ) : (
        <div className="rounded-2xl border border-border/50 overflow-hidden shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("table.item")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("table.customer")}</TableHead>
                <TableHead>{t("table.state")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("table.payment")}</TableHead>
                <TableHead className="hidden lg:table-cell">{t("table.fulfillment")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("table.date")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((sale) => (
                <SaleTableRow key={sale.id} sale={sale} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        disabled={isPending}
        onPageChange={(page) => show(filter, page)}
      />
    </div>
  )
}

function SaleTableRow({ sale }: { sale: SaleRow }) {
  const locale = useLocale()
  const { item } = sale
  const isCancelled = sale.state === "cancelled"

  return (
    <TableRow>
      <TableCell className="whitespace-normal">
        <div className="flex items-start gap-2">
          <Package className="mt-1 h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <div className="min-w-0 space-y-1">
            <Link
              href={`/i/${item.slug}`}
              className="block break-words text-sm font-medium hover:text-primary transition-colors"
            >
              {item.name}
            </Link>
            <Price
              amount={item.price}
              currency={item.currency}
              className="block text-xs text-muted-foreground"
            />
            <CustomerLink sale={sale} className="md:hidden" />
            <SaleActions sale={sale} className="pt-1" />
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <CustomerLink sale={sale} />
      </TableCell>
      <TableCell>
        <SaleStateBadge state={sale.state} />
      </TableCell>
      <TableCell className={cn("hidden sm:table-cell", isCancelled && "opacity-50")}>
        <PaymentBadge status={sale.payment_status} />
      </TableCell>
      <TableCell className={cn("hidden lg:table-cell", isCancelled && "opacity-50")}>
        <FulfillmentBadge status={sale.fulfillment_status} />
      </TableCell>
      <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
        {formatDate(sale.requested_at, locale)}
      </TableCell>
    </TableRow>
  )
}

function CustomerLink({ sale, className }: { sale: SaleRow; className?: string }) {
  const t = useTranslations("admin.saleActions")
  if (!sale.customer)
    return <p className={cn("text-sm text-muted-foreground", className)}>{t("noCustomer")}</p>

  return (
    <Link
      href={`/admin/customers/${sale.customer.id}`}
      className={cn(
        "flex items-center gap-1.5 text-sm hover:text-primary transition-colors",
        className,
      )}
    >
      <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      {sale.customer.name}
    </Link>
  )
}
