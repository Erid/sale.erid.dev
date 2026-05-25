import { redirect } from "@/i18n/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { createClient } from "@/lib/supabase/server"
import { LoginForm } from "@/components/admin/login-form"

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "admin.signIn" })
  return { title: t("title"), robots: "noindex" }
}

export default async function AdminLoginPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (data?.claims) {
    redirect({ href: "/admin", locale })
  }

  const t = await getTranslations({ locale, namespace: "admin.signIn" })

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("title")}
          </h1>
        </div>
        <div className="rounded-xl border bg-card p-6 shadow-soft">
          <LoginForm />
        </div>
      </div>
    </div>
  )
}
