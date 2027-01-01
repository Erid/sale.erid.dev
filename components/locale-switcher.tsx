"use client"

import { useLocale, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { usePathname, useRouter } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"
import { cn } from "@/lib/utils"

interface LocaleSwitcherProps {
  className?: string
  /** Shows what the button does. Otherwise it shows only the language's code. */
  long?: boolean
}

/** Shows the same page in the other language, with its filters and scroll position. */
export function LocaleSwitcher({ className, long = false }: LocaleSwitcherProps) {
  const t = useTranslations("nav")
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const other = routing.locales.find((candidate) => candidate !== locale) ?? routing.defaultLocale

  return (
    <Button
      variant="ghost"
      lang={other}
      className={cn(!long && "px-2.5 uppercase", className)}
      onClick={() =>
        router.replace(pathname + window.location.search, { locale: other, scroll: false })
      }
    >
      {long ? (
        t("switchLanguage")
      ) : (
        <>
          {other}
          <span className="sr-only"> {t("otherLanguage")}</span>
        </>
      )}
    </Button>
  )
}
