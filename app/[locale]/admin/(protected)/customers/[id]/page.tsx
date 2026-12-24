import type { Locale } from "next-intl"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"
import { CustomerActivity } from "@/features/customers/customer-activity"
import { CustomerForm } from "@/features/customers/customer-form"
import { getCustomer } from "@/features/customers/queries"
import { Link } from "@/i18n/navigation"
import { PhoneDisplay } from "@/components/ui/phone-display"
import { ArrowLeft } from "lucide-react"

type Props = {
  params: Promise<{ locale: Locale; id: string }>
}

export default async function AdminCustomerDetailPage({ params }: Props) {
  const { locale, id } = await params
  setRequestLocale(locale)

  const [customer, t] = await Promise.all([
    getCustomer(id),
    getTranslations({ locale, namespace: "admin.customerDetail" }),
  ])

  if (!customer) notFound()

  return (
    <div className="space-y-8 max-w-3xl">
      <Link
        href="/admin/customers"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("back")}
      </Link>

      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
          {customer.name}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          <PhoneDisplay phone={customer.phone} />
        </p>
      </div>

      <section>
        <h2 className="text-sm font-semibold mb-3">{t("details")}</h2>
        <CustomerForm customer={customer} />
      </section>

      <section>
        <h2 className="text-sm font-semibold mb-3">{t("activity")}</h2>
        <CustomerActivity records={customer.records} />
      </section>
    </div>
  )
}
