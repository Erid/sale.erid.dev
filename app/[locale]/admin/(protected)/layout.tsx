import type { Locale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { isSeller } from "@/features/accounts/queries"
import { SellerShell } from "@/features/accounts/seller-shell"
import { redirect } from "@/i18n/navigation"

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export default async function SellerLayout({ children, params }: Props) {
  // The root layout has already turned away anything that isn't a language.
  const locale = (await params).locale as Locale
  setRequestLocale(locale)

  // proxy.ts sends visitors away first. This is the second lock, in case its matcher misses a path.
  if (!(await isSeller())) redirect({ href: "/admin/login", locale })

  return <SellerShell>{children}</SellerShell>
}
