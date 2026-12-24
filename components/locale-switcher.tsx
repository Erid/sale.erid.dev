"use client"

import { useLocale, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { usePathname, useRouter } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"

interface LocaleSwitcherProps {
  className?: string
  /** An icon before the name of the language. */
  children?: React.ReactNode
}

/** Shows the same page in the other language, with its filters and scroll position. */
export function LocaleSwitcher({ className, children }: LocaleSwitcherProps) {
  const t = useTranslations("nav")
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const other = routing.locales.find((candidate) => candidate !== locale) ?? routing.defaultLocale

  return (
    <Button
      variant="ghost"
      size="sm"
      lang={other}
      className={className}
      onClick={() =>
        router.replace(pathname + window.location.search, { locale: other, scroll: false })
      }
    >
      {children}
      {t("switchLanguage")}
    </Button>
  )
}
