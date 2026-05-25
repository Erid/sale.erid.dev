import { setRequestLocale, getTranslations } from "next-intl/server"
import Link from "next/link"
import { listCustomers } from "@/lib/admin/customers"
import { CustomersTable } from "@/components/admin/customers-table"
import { buttonVariants } from "@/components/ui/button"
import { UserPlus } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ q?: string }>
}

export default async function AdminCustomersPage({
  params,
  searchParams,
}: Props) {
  const { locale } = await params
  const { q } = await searchParams
  setRequestLocale(locale)

  const [customers, t] = await Promise.all([
    listCustomers(q),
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
            {customers.length} {t("count")}
          </p>
        </div>
        <Link
          href={`/${locale}/admin/customers/new`}
          className={cn(buttonVariants({ variant: "pill" }), "gap-1.5")}
        >
          <UserPlus className="h-4 w-4" />
          {t("new")}
        </Link>
      </div>

      <CustomersTable customers={customers} locale={locale} currentQ={q ?? ""} />
    </div>
  )
}
