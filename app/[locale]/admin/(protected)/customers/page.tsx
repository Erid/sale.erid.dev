import type { Locale } from "next-intl"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { CustomersTable } from "@/features/customers/customers-table"
import { getCustomers } from "@/features/customers/queries"
import { Link } from "@/i18n/navigation"
import { PageHeader } from "@/components/page-header"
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
      <PageHeader
        title={t("title")}
        description={t("count", { count: customers.length })}
        action={
          <Link
            href={"/admin/customers/new"}
            className={cn(buttonVariants({ variant: "pill" }), "gap-1.5")}
          >
            <UserPlus className="h-4 w-4" />
            {t("new")}
          </Link>
        }
      />

      <CustomersTable customers={customers} search={q} />
    </div>
  )
}
