import { useTranslations } from "next-intl"
import { MoreHorizontal, Pencil, Trash2, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Link } from "@/i18n/navigation"
import type { ItemRow } from "./queries"

interface ItemMenuProps {
  item: ItemRow
  onDelete: () => void
}

/** What a seller can do with one item of the table. */
export function ItemMenu({ item, onDelete }: ItemMenuProps) {
  const t = useTranslations("admin.itemsPage")
  const tCommon = useTranslations("common")

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0">
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">{tCommon("actions")}</span>
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuLinkItem render={<Link href={`/admin/items/${item.id}`} />}>
          <Pencil className="h-4 w-4 mr-2" />
          {t("edit")}
        </DropdownMenuLinkItem>
        {item.customer && (
          <DropdownMenuLinkItem render={<Link href={`/admin/customers/${item.customer.id}`} />}>
            <User className="h-4 w-4 mr-2" />
            {t("viewCustomer")}
          </DropdownMenuLinkItem>
        )}
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={onDelete}>
          <Trash2 className="h-4 w-4 mr-2" />
          {tCommon("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
