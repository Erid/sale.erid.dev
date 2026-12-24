import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  disabled?: boolean
  onPageChange: (page: number) => void
}

export function Pagination({ page, pageSize, total, disabled, onPageChange }: PaginationProps) {
  const t = useTranslations("common")
  if (total <= pageSize) return null

  return (
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      <span>
        {t("pageRange", {
          from: Math.min((page - 1) * pageSize + 1, total),
          to: Math.min(page * pageSize, total),
          total,
        })}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1 || disabled}
          onClick={() => onPageChange(page - 1)}
        >
          {t("previous")}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page * pageSize >= total || disabled}
          onClick={() => onPageChange(page + 1)}
        >
          {t("next")}
        </Button>
      </div>
    </div>
  )
}
