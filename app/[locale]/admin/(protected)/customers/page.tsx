import type { Locale } from "next-intl"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { CustomersTable } from "@/features/customers/customers-table"
import { getCustomers } from "@/features/customers/queries"
import { Link } from "@/i18n/navigation"
import { buttonVariants } from "@/components/ui/button"
import { UserPlus } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<{ q?: string }>
}

export default async function AdminCustomersPage({ params, searchParams }: Props) {
  const { locale } = await params
  const { q = "" } = await searchParams
  setRequestLocale(locale)

  const [customers, t] = await Promise.all([
    getCustomers(q),
    getTranslations({ locale, namespace: "admin.customersPage" }),
  ])

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("count", { count: customers.length })}
          </p>
        </div>
        <Link
          href={"/admin/customers/new"}
          className={cn(buttonVariants({ variant: "pill" }), "gap-1.5")}
        >
          <UserPlus className="h-4 w-4" />
          {t("new")}
        </Link>
      </div>

      <CustomersTable customers={customers} search={q} />
    </div>
  )
}
