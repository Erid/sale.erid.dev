import { setRequestLocale, getTranslations } from "next-intl/server"
import Link from "next/link"
import { CustomerForm } from "@/components/admin/customer-form"
import { ArrowLeft } from "lucide-react"

type Props = {
  params: Promise<{ locale: string }>
}

export default async function NewCustomerPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations({ locale, namespace: "admin.customerDetail" })

  return (
    <div className="space-y-6 max-w-xl">
      <Link
        href={`/${locale}/admin/customers`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("back")}
      </Link>
      <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
        {t("newTitle")}
      </h1>
      <CustomerForm mode="create" locale={locale} />
    </div>
  )
}
