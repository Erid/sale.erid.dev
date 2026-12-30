import type { Locale } from "next-intl"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { PageHeader } from "@/components/page-header"
import { CustomerForm } from "@/features/customers/customer-form"
import { Link } from "@/i18n/navigation"
import { ArrowLeft } from "lucide-react"

type Props = {
  params: Promise<{ locale: Locale }>
}

export default async function NewCustomerPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations({ locale, namespace: "admin.customerDetail" })

  return (
    <div className="space-y-6 max-w-xl">
      <Link
        href="/admin/customers"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("back")}
      </Link>
      <PageHeader title={t("newTitle")} />
      <CustomerForm />
    </div>
  )
}
