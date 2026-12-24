"use client"

import { useLocale, useTranslations } from "next-intl"
import { Link, useRouter } from "@/i18n/navigation"
import { User, Phone, MessageCircle } from "lucide-react"
import { SearchBox } from "@/components/search-box"
import { Badge } from "@/components/ui/badge"
import { PhoneDisplay } from "@/components/ui/phone-display"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "@/lib/format-date"
import type { CustomerRow } from "./queries"

interface CustomersTableProps {
  customers: CustomerRow[]
  search: string
}

export function CustomersTable({ customers, search }: CustomersTableProps) {
  const t = useTranslations("admin.customersPage")
  const locale = useLocale()
  const router = useRouter()

  function handleSearch(q: string) {
    router.replace(q ? `/admin/customers?${new URLSearchParams({ q })}` : "/admin/customers")
  }

  return (
    <div className="space-y-4">
      <div className="flex w-full sm:w-80">
        <SearchBox placeholder={t("searchPlaceholder")} value={search} onSearch={handleSearch} />
      </div>

      {customers.length === 0 ? (
        <p className="text-sm text-muted-foreground py-12 text-center">
          {search ? t("noResults") : t("empty")}
        </p>
      ) : (
        <div className="rounded-2xl border border-border/50 overflow-hidden shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("table.name")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("table.phone")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("table.activity")}</TableHead>
                <TableHead className="hidden lg:table-cell">{t("table.lastActivity")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id} className="hover:bg-muted/30">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <Link
                          href={`/admin/customers/${customer.id}`}
                          className="font-medium text-sm hover:underline"
                        >
                          {customer.name}
                        </Link>
                        {/* Mobile: show phone + inline action links */}
                        <div className="flex items-center gap-2 md:hidden">
                          <span className="text-xs text-muted-foreground">
                            <PhoneDisplay phone={customer.phone} />
                          </span>
                          <a
                            href={`tel:${customer.phone}`}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                            aria-label={t("call")}
                          >
                            <Phone className="h-3 w-3" />
                          </a>
                          <a
                            href={`https://wa.me/${customer.phone.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#25D366] hover:text-[#25D366]/80 transition-colors"
                            aria-label="WhatsApp"
                          >
                            <MessageCircle className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <div className="flex items-center gap-2">
                      <PhoneDisplay phone={customer.phone} className="text-muted-foreground" />
                      <a
                        href={`tel:${customer.phone}`}
                        className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                      >
                        <Phone className="h-3 w-3" />
                        {t("call")}
                      </a>
                      <a
                        href={`https://wa.me/${customer.phone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[#25D366]/40 px-1.5 py-0.5 text-xs hover:bg-[#25D366]/10 transition-colors"
                      >
                        <MessageCircle className="h-3 w-3 text-[#25D366]" />
                        WA
                      </a>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex gap-1.5">
                      {customer.active_count > 0 && (
                        <Badge variant="amber" className="text-xs">
                          {t("activeCount", { count: customer.active_count })}
                        </Badge>
                      )}
                      {customer.sold_count > 0 && (
                        <Badge variant="sage" className="text-xs hidden md:inline-flex">
                          {t("soldCount", { count: customer.sold_count })}
                        </Badge>
                      )}
                      {customer.cancelled_count > 0 && (
                        <Badge variant="secondary" className="text-xs hidden lg:inline-flex">
                          {t("cancelledCount", { count: customer.cancelled_count })}
                        </Badge>
                      )}
                      {!customer.last_activity_at && (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                    {customer.last_activity_at
                      ? formatDate(customer.last_activity_at, locale)
                      : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
