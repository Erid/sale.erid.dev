"use client"

import { useRouter, usePathname } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { useState, useTransition, useCallback } from "react"
import Link from "next/link"
import { User, ChevronRight, Phone, MessageCircle } from "lucide-react"
import { Input } from "@/components/ui/input"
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
import type { CustomerRow } from "@/lib/admin/customers"

interface CustomersTableProps {
  customers: CustomerRow[]
  locale: string
  currentQ: string
}

export function CustomersTable({
  customers,
  locale,
  currentQ,
}: CustomersTableProps) {
  const t = useTranslations("admin.customersPage")
  const router = useRouter()
  const pathname = usePathname()
  const [, startTransition] = useTransition()
  const [q, setQ] = useState(currentQ)

  const updateSearch = useCallback(
    (val: string) => {
      const sp = new URLSearchParams()
      if (val) sp.set("q", val)
      startTransition(() => {
        router.replace(
          `${pathname}?${sp.toString()}` as Parameters<
            typeof router.replace
          >[0]
        )
      })
    },
    [pathname, router]
  )

  function formatDate(iso: string | null) {
    if (!iso) return "—"
    return new Date(iso).toLocaleDateString(locale === "es" ? "es-CR" : "en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  return (
    <div className="space-y-4">
      <Input
        placeholder={t("searchPlaceholder")}
        defaultValue={currentQ}
        className="w-full sm:w-72"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          const val = e.target.value
          const timer = setTimeout(() => updateSearch(val), 400)
          return () => clearTimeout(timer)
        }}
      />

      {customers.length === 0 ? (
        <p className="text-sm text-muted-foreground py-12 text-center">
          {t("empty")}
        </p>
      ) : (
        <div className="rounded-2xl border border-border/50 overflow-hidden shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("table.name")}</TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("table.phone")}
                </TableHead>
                <TableHead className="hidden sm:table-cell">
                  {t("table.activity")}
                </TableHead>
                <TableHead className="hidden lg:table-cell">
                  {t("table.lastActivity")}
                </TableHead>
                <TableHead className="w-8" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow
                  key={customer.id}
                  className="cursor-pointer hover:bg-muted/30"
                  onClick={() =>
                    (window.location.href = `/${locale}/admin/customers/${customer.id}`)
                  }
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{customer.name}</p>
                        {/* Mobile: show phone + inline action links */}
                        <div className="flex items-center gap-2 md:hidden">
                          <span className="text-xs text-muted-foreground">
                            <PhoneDisplay phone={customer.phone} />
                          </span>
                          <a
                            href={`tel:${customer.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                            aria-label="Call"
                          >
                            <Phone className="h-3 w-3" />
                          </a>
                          <a
                            href={`https://wa.me/${customer.phone.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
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
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                      >
                        <Phone className="h-3 w-3" />
                        Call
                      </a>
                      <a
                        href={`https://wa.me/${customer.phone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-md border border-[#25D366]/40 px-1.5 py-0.5 text-xs text-[#25D366] hover:bg-[#25D366]/10 transition-colors"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WA
                      </a>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex gap-1.5">
                      {customer.active_count > 0 && (
                        <Badge variant="amber" className="text-xs">
                          {customer.active_count} active
                        </Badge>
                      )}
                      {customer.completed_count > 0 && (
                        <Badge variant="sage" className="text-xs hidden md:inline-flex">
                          {customer.completed_count} sold
                        </Badge>
                      )}
                      {customer.cancelled_count > 0 && (
                        <Badge variant="secondary" className="text-xs hidden lg:inline-flex">
                          {customer.cancelled_count} cancelled
                        </Badge>
                      )}
                      {customer.total_count === 0 && (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                    {formatDate(customer.last_activity_at)}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/${locale}/admin/customers/${customer.id}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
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
