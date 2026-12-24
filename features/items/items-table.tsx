"use client"

import { useOptimistic, useState, useTransition } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { User } from "lucide-react"
import { orFailed } from "@/lib/or-failed"
import { ConditionBadge } from "@/components/condition-badge"
import { ItemStatusBadge } from "@/components/item-status-badge"
import { Price } from "@/components/price"
import { Pagination } from "@/components/pagination"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Link, useRouter } from "@/i18n/navigation"
import type { Category } from "@/lib/domain"
import { deleteItem } from "./actions"
import { ItemFilters } from "./item-filters"
import { ItemMenu } from "./item-menu"
import { ItemThumbnail } from "./item-thumbnail"
import type { ItemFilters as Filters, ItemRow } from "./queries"

interface ItemsTableProps {
  items: ItemRow[]
  /** How many items match the filters, on every page. */
  total: number
  page: number
  pageSize: number
  filters: Filters
  categories: Category[]
}

export function ItemsTable({ items, total, page, pageSize, filters, categories }: ItemsTableProps) {
  const t = useTranslations("admin.itemsPage")
  const tCommon = useTranslations("common")
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  // Shows a choice at once, and keeps it when another one follows before the server answers.
  const [shownFilters, showFilters] = useOptimistic(filters)
  const [deleteTarget, setDeleteTarget] = useState<ItemRow | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const isFiltered = filters.q || filters.category || filters.availability !== "all"

  // Every filter lives in the address, so a filtered table can be reloaded or shared.
  function show(changed: Partial<Filters & { page: number }>) {
    const next = { ...shownFilters, page: 1, ...changed }
    const params = new URLSearchParams()
    if (next.q) params.set("q", next.q)
    if (next.category) params.set("category", next.category)
    if (next.availability !== "all") params.set("availability", next.availability)
    if (next.page > 1) params.set("page", String(next.page))
    startTransition(() => {
      showFilters(next)
      router.replace(`/admin/items?${params}`)
    })
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    const { error } = await orFailed(deleteItem(deleteTarget.id))
    if (error) toast.error(t("deleteError"))
    else toast.success(t("deleted"))
    setIsDeleting(false)
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-4">
      <ItemFilters filters={shownFilters} categories={categories} onChange={show} />

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-12 text-center">
          {isFiltered ? t("noResults") : t("empty")}
        </p>
      ) : (
        <>
          <div className="md:hidden rounded-2xl border border-border/50 overflow-hidden shadow-soft divide-y divide-border/40">
            {items.map((item) => (
              <MobileItem key={item.id} item={item} onDelete={() => setDeleteTarget(item)} />
            ))}
          </div>
          <div className="hidden md:block rounded-2xl border border-border/50 overflow-hidden shadow-soft">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">{t("table.image")}</TableHead>
                  <TableHead>{t("table.name")}</TableHead>
                  <TableHead>{t("table.price")}</TableHead>
                  <TableHead>{t("table.availability")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("table.customer")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("table.condition")}</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">{tCommon("actions")}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <DesktopItem key={item.id} item={item} onDelete={() => setDeleteTarget(item)} />
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        disabled={isPending}
        onPageChange={(page) => show({ page })}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && t("deleteConfirm", { name: deleteTarget.name })}
              {deleteTarget && deleteTarget.sales_count > 0 && (
                <strong className="mt-2 block">
                  {t("deleteHistory", { count: deleteTarget.sales_count })}
                </strong>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{tCommon("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? tCommon("deleting") : tCommon("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

interface ItemProps {
  item: ItemRow
  onDelete: () => void
}

function MobileItem({ item, onDelete }: ItemProps) {
  return (
    <div className="flex items-center gap-3 px-3 py-3 bg-card">
      <Link href={`/admin/items/${item.id}`} className="flex flex-1 min-w-0 items-center gap-3">
        <ItemThumbnail item={item} size={56} />
        <div className="min-w-0">
          <p className="text-sm font-medium truncate leading-tight">{item.name}</p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <Price amount={item.price} currency={item.currency} className="text-sm font-semibold" />
            <ItemStatusBadge status={item.availability_status} className="text-xs" />
          </div>
          {item.category && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.category.name}</p>
          )}
          {item.customer && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              <User className="inline h-3 w-3 mr-0.5" />
              {item.customer.name}
            </p>
          )}
        </div>
      </Link>
      <ItemMenu item={item} onDelete={onDelete} />
    </div>
  )
}

function DesktopItem({ item, onDelete }: ItemProps) {
  return (
    <TableRow>
      <TableCell>
        <ItemThumbnail item={item} size={48} />
      </TableCell>
      <TableCell>
        <Link
          href={`/admin/items/${item.id}`}
          className="font-serif font-medium text-sm hover:text-primary transition-colors"
        >
          {item.name}
        </Link>
        <p className="text-xs text-muted-foreground">{item.slug}</p>
        {item.category && (
          <Badge variant="outline" className="text-xs mt-1">
            {item.category.name}
          </Badge>
        )}
      </TableCell>
      <TableCell>
        <Price amount={item.price} currency={item.currency} className="text-sm" />
      </TableCell>
      <TableCell>
        <ItemStatusBadge status={item.availability_status} />
      </TableCell>
      <TableCell className="hidden lg:table-cell">
        {item.customer ? (
          <Link
            href={`/admin/customers/${item.customer.id}`}
            className="flex items-center gap-1.5 text-xs hover:text-primary transition-colors"
          >
            <User className="h-3 w-3 text-muted-foreground" />
            {item.customer.name}
          </Link>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        )}
      </TableCell>
      <TableCell className="hidden lg:table-cell">
        <ConditionBadge condition={item.condition} />
      </TableCell>
      <TableCell>
        <ItemMenu item={item} onDelete={onDelete} />
      </TableCell>
    </TableRow>
  )
}
