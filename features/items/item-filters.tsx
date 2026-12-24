import { useTranslations } from "next-intl"
import { SearchBox } from "@/components/search-box"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Category } from "@/lib/domain"
import type { ItemFilters as Filters } from "./queries"

interface ItemFiltersProps {
  filters: Filters
  categories: Category[]
  onChange: (changed: Partial<Filters>) => void
}

export function ItemFilters({ filters, categories, onChange }: ItemFiltersProps) {
  const t = useTranslations("admin.itemsPage")
  const tStatus = useTranslations("item.availability")
  const categoryName = (id: string) =>
    categories.find((category) => category.id === id)?.name ?? t("allCategories")

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex w-full sm:w-64">
        <SearchBox
          placeholder={t("searchPlaceholder")}
          value={filters.q}
          onSearch={(q) => onChange({ q })}
        />
      </div>
      <Select
        value={filters.category || "all"}
        onValueChange={(value) => onChange({ category: !value || value === "all" ? "" : value })}
      >
        <SelectTrigger className="w-48" aria-label={t("category")}>
          <SelectValue>{categoryName}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("allCategories")}</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={filters.availability}
        onValueChange={(value) => onChange({ availability: value ?? "all" })}
      >
        <SelectTrigger className="w-40" aria-label={t("table.availability")}>
          <SelectValue>
            {(value: Filters["availability"]) =>
              value === "all" ? t("allStatuses") : tStatus(value)
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("allStatuses")}</SelectItem>
          <SelectItem value="available">{tStatus("available")}</SelectItem>
          <SelectItem value="requested">{tStatus("requested")}</SelectItem>
          <SelectItem value="sold">{tStatus("sold")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
