"use client"

import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"

export default function AdminError({
  retry,
}: {
  /** Loads the page's data again, which `reset` doesn't. */
  retry: () => void
}) {
  const t = useTranslations("errors")

  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <h2 className="text-xl font-semibold">{t("somethingWentWrong")}</h2>
      <p className="text-muted-foreground text-sm max-w-sm">{t("tryAgainHint")}</p>
      <Button onClick={() => retry()}>{t("tryAgain")}</Button>
    </div>
  )
}
