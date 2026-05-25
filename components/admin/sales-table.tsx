"use client"

import { useRouter, usePathname } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { useTransition, useCallback } from "react"
import Link from "next/link"
import { Loader2, Package, User } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { Price } from "@/components/catalog/price"
import { cancelRequest, markSold, setPaymentStatus, setFulfillmentStatus } from "@/lib/admin/requests"
import type { CustomerItem, PaymentStatus, FulfillmentStatus } from "@/lib/catalog/types"
import type { SalesFilter } from "@/lib/admin/queries"
import { cn } from "@/lib/utils"

interface SalesTableProps {
  records: CustomerItem[]
  total: number
  locale: string
  currentFilter: SalesFilter
  currentPage: number
}

function formatDate(iso: string | null, loc: string) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString(loc === "es" ? "es-CR" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export function SalesTable({
  records,
  total,
  locale,
  currentFilter,
  currentPage,
}: SalesTableProps) {
  const t = useTranslations("admin.salesPage")
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()

  const updateParams = useCallback(
    (params: Record<string, string>) => {
      const sp = new URLSearchParams()
      const merged = {
        filter: currentFilter,
        page: String(currentPage),
        ...params,
      }
      for (const [k, v] of Object.entries(merged)) {
        if (v && v !== "all") sp.set(k, v)
      }
      startTransition(() => {
        router.replace(
          `${pathname}?${sp.toString()}` as Parameters<typeof router.replace>[0]
        )
      })
    },
    [currentFilter, currentPage, pathname, router]
  )

  function handleAction(fn: () => Promise<{ error?: string }>) {
    startTransition(async () => {
      const { error } = await fn()
      if (error) toast.error(error)
      else router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      {/* Filter toolbar */}
      <div className="flex flex-wrap gap-3 items-center">
        <Select
          value={currentFilter}
          onValueChange={(v) =>
            updateParams({ filter: v as SalesFilter, page: "1" })
          }
        >
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filter.all")}</SelectItem>
            <SelectItem value="needs_follow_up">
              {t("filter.needsFollowUp")}
            </SelectItem>
            <SelectItem value="open">{t("filter.open")}</SelectItem>
            <SelectItem value="sold">{t("filter.sold")}</SelectItem>
            <SelectItem value="cancelled">{t("filter.cancelled")}</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{total} records</span>
        {isPending && (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* Table */}
      {records.length === 0 ? (
        <p className="text-sm text-muted-foreground py-12 text-center">
          {t("empty")}
        </p>
      ) : (
        <div className="rounded-2xl border border-border/50 overflow-hidden shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("table.item")}</TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("table.customer")}
                </TableHead>
                <TableHead>{t("table.state")}</TableHead>
                <TableHead className="hidden sm:table-cell">
                  {t("table.payment")}
                </TableHead>
                <TableHead className="hidden lg:table-cell">
                  {t("table.fulfillment")}
                </TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("table.date")}
                </TableHead>
                <TableHead className="hidden xl:table-cell">
                  {t("table.actions")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((record) => {
                const item = record.item as (CustomerItem["item"] & {
                  name?: string
                  slug?: string
                  price?: number
                  currency?: string
                }) | undefined
                const customer = record.customer

                return (
                  <TableRow key={record.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <div>
                          {item?.slug ? (
                            <Link
                              href={`/${locale}/i/${item.slug}`}
                              className="text-sm font-medium hover:text-primary transition-colors"
                            >
                              {item.name}
                            </Link>
                          ) : (
                            <span className="text-sm font-medium">
                              {item?.name ?? "—"}
                            </span>
                          )}
                          {item?.price != null && item?.currency && (
                            <Price
                              amount={item.price}
                              currency={item.currency as "USD" | "CRC"}
                              className="text-xs text-muted-foreground block"
                            />
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {customer ? (
                        <Link
                          href={`/${locale}/admin/customers/${customer.id}`}
                          className="flex items-center gap-1.5 text-sm hover:text-primary transition-colors"
                        >
                          <User className="h-3.5 w-3.5 text-muted-foreground" />
                          {customer.name}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StateBadge state={record.state} />
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge
                        variant={
                          record.payment_status === "paid" ? "sage" : "secondary"
                        }
                        className={cn(
                          "text-xs",
                          record.state === "cancelled" && "opacity-50"
                        )}
                      >
                        {record.payment_status === "paid"
                          ? t("paid")
                          : t("unpaid")}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <Badge
                        variant={
                          record.fulfillment_status === "delivered"
                            ? "sage"
                            : "secondary"
                        }
                        className={cn(
                          "text-xs",
                          record.state === "cancelled" && "opacity-50"
                        )}
                      >
                        {record.fulfillment_status === "delivered"
                          ? t("delivered")
                          : t("pendingPickup")}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                      {formatDate(record.requested_at, locale)}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      <div className="flex gap-1.5">
                        {record.state === "open" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              disabled={isPending}
                              onClick={() =>
                                handleAction(() =>
                                  markSold({ customerItemId: record.id })
                                )
                              }
                            >
                              {t("markSold")}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs text-muted-foreground hover:text-destructive"
                              disabled={isPending}
                              onClick={() =>
                                handleAction(() => cancelRequest(record.id))
                              }
                            >
                              {t("cancel")}
                            </Button>
                          </>
                        )}
                        {record.state === "sold" &&
                          record.payment_status === "unpaid" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              disabled={isPending}
                              onClick={() =>
                                handleAction(() =>
                                  setPaymentStatus(
                                    record.id,
                                    "paid" as PaymentStatus
                                  )
                                )
                              }
                            >
                              {t("markPaid")}
                            </Button>
                          )}
                        {record.state === "sold" &&
                          record.fulfillment_status === "pending_pickup" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              disabled={isPending}
                              onClick={() =>
                                handleAction(() =>
                                  setFulfillmentStatus(
                                    record.id,
                                    "delivered" as FulfillmentStatus
                                  )
                                )
                              }
                            >
                              {t("markDelivered")}
                            </Button>
                          )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Pagination */}
      {total > 50 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {Math.min((currentPage - 1) * 50 + 1, total)}–
            {Math.min(currentPage * 50, total)} of {total}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1 || isPending}
              onClick={() => updateParams({ page: String(currentPage - 1) })}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage * 50 >= total || isPending}
              onClick={() => updateParams({ page: String(currentPage + 1) })}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function StateBadge({ state }: { state: string }) {
  if (state === "open")
    return (
      <Badge variant="amber" className="text-xs">
        Requested
      </Badge>
    )
  if (state === "sold")
    return (
      <Badge variant="stone" className="text-xs">
        Sold
      </Badge>
    )
  return (
    <Badge variant="secondary" className="text-xs">
      Cancelled
    </Badge>
  )
}
