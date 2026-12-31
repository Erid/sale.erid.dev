import type { Metadata } from "next"
import type { Locale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { BrandMark } from "@/components/brand-mark"
import { LocaleSwitcher } from "@/components/locale-switcher"
import { LoginForm } from "@/features/accounts/login-form"
import { isSeller } from "@/features/accounts/queries"
import { redirect } from "@/i18n/navigation"

type Props = {
  params: Promise<{ locale: Locale }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "admin.signIn" })
  return { title: t("title"), robots: "noindex" }
}

export default async function AdminLoginPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  if (await isSeller()) redirect({ href: "/admin", locale })

  const t = await getTranslations("admin.signIn")

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm text-center">
        <BrandMark size={28} className="mb-6 justify-center" />
        <h1 className="mb-6 text-2xl font-extrabold tracking-tight">{t("title")}</h1>
        <div className="mb-4 rounded-2xl border border-border bg-card p-6 text-left shadow-soft">
          <LoginForm />
        </div>
        <LocaleSwitcher />
      </div>
    </div>
  )
}
