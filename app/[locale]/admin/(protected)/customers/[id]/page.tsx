import { setRequestLocale, getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"
import Link from "next/link"
import { getCustomer } from "@/lib/admin/customers"
import { CustomerForm } from "@/components/admin/customer-form"
import { CustomerActivity } from "@/components/admin/customer-activity"
import { PhoneDisplay } from "@/components/ui/phone-display"
import { ArrowLeft } from "lucide-react"

type Props = {
  params: Promise<{ locale: string; id: string }>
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
      {/* Back */}
      <Link
        href={`/${locale}/admin/customers`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("back")}
      </Link>

      {/* Header */}
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
          {customer.name}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          <PhoneDisplay phone={customer.phone} />
        </p>
      </div>

      {/* Edit form */}
      <section>
        <h2 className="text-sm font-semibold mb-3">{t("details")}</h2>
        <CustomerForm mode="edit" initial={customer} locale={locale} />
      </section>

      {/* Activity */}
      <section>
        <h2 className="text-sm font-semibold mb-3">{t("activity")}</h2>
        <CustomerActivity records={customer.records} locale={locale} />
      </section>
    </div>
  )
}
