import { PackageOpen } from "lucide-react"
import { useTranslations } from "next-intl"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

export default function NotFound() {
  const t = useTranslations("common")

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-32 text-center px-4">
      <div className="rounded-full bg-muted p-5">
        <PackageOpen className="h-10 w-10 text-muted-foreground" />
      </div>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">{t("notFound")}</h2>
        <p className="text-muted-foreground text-sm max-w-xs">{t("notFoundHint")}</p>
      </div>
      <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
        {t("backToCollections")}
      </Link>
    </div>
  )
}
