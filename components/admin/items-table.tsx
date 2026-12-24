"use client"

import { useRouter, usePathname } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import Image from "next/image"
import Link from "next/link"
import { useState, useTransition, useCallback } from "react"
import { toast } from "sonner"
import { MoreHorizontal, Pencil, Trash2, User } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { getImagePublicUrl } from "@/lib/catalog/image"
import type { AdminItemRow } from "@/lib/admin/queries"
import type { Category } from "@/lib/catalog/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ItemStatusBadge } from "@/components/catalog/item-status-badge"
import { ConditionBadge } from "@/components/catalog/condition-badge"
import { Price } from "@/components/catalog/price"

interface AdminItemsTableProps {
  items: AdminItemRow[]
  total: number
  categories: Category[]
  locale: string
  currentQ: string
  currentCategory: string
  currentAvailability: string
  currentPage: number
}

export function AdminItemsTable({
  items,
  total,
  categories,
  locale,
  currentQ,
  currentCategory,
  currentAvailability,
  currentPage,
}: AdminItemsTableProps) {
  const t = useTranslations("admin")
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()
  const [deleteTarget, setDeleteTarget] = useState<AdminItemRow | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const updateSearch = useCallback(
    (params: Record<string, string>) => {
      const sp = new URLSearchParams()
      const merged = {
        q: currentQ,
        category: currentCategory,
        availability: currentAvailability,
        page: String(currentPage),
        ...params,
      }
      for (const [k, v] of Object.entries(merged)) {
        if (v && v !== "all") sp.set(k, v)
      }
      startTransition(() => {
        router.replace(`${pathname}?${sp.toString()}` as Parameters<typeof router.replace>[0])
      })
    },
    [currentQ, currentCategory, currentAvailability, currentPage, pathname, router],
  )

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    const supabase = createClient()

    if (deleteTarget.images.length > 0) {
      const paths = deleteTarget.images.map((img) => img.storage_path)
      await supabase.storage.from("item-images").remove(paths)
    }

    const { error } = await supabase.from("items").delete().eq("id", deleteTarget.id)
    if (error) {
      toast.error(t("common.error"))
    } else {
      toast.success(t("itemsPage.deleted"))
      router.refresh()
    }
    setIsDeleting(false)
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3">
        <Input
          placeholder={t("itemsPage.searchPlaceholder")}
          defaultValue={currentQ}
          className="w-full sm:w-64"
          onChange={(e) => {
            const val = e.target.value
            const timer = setTimeout(() => updateSearch({ q: val, page: "1" }), 400)
            return () => clearTimeout(timer)
          }}
        />
        <Select
          value={currentCategory || "all"}
          onValueChange={(v) =>
            updateSearch({ category: v === "all" || !v ? "" : (v as string), page: "1" })
          }
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder={t("itemsPage.allCategories")}>
              {currentCategory === "" || !currentCategory
                ? t("itemsPage.allCategories")
                : (categories.find((c) => c.id === currentCategory)?.name ??
                  t("itemsPage.allCategories"))}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("itemsPage.allCategories")}</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={currentAvailability || "all"}
          onValueChange={(v) => updateSearch({ availability: (v as string) || "all", page: "1" })}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("itemsPage.allStatuses")}</SelectItem>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="requested">Requested</SelectItem>
            <SelectItem value="sold">Sold</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-12 text-center">{t("itemsPage.empty")}</p>
      ) : (
        <>
          {/* ── Mobile card list (< md) ──────────────────────────── */}
          <div className="md:hidden rounded-2xl border border-border/50 overflow-hidden shadow-soft divide-y divide-border/40">
            {items.map((item) => {
              const primaryImage = item.images.find((img) => img.is_primary) ?? item.images[0]
              const customer = item.activeRecord?.customer
              return (
                <div key={item.id} className="flex items-center gap-3 px-3 py-3 bg-card">
                  {/* Thumbnail */}
                  <Link href={`/${locale}/admin/items/${item.id}`} className="shrink-0">
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-muted ring-1 ring-border/40">
                      {primaryImage ? (
                        <Image
                          src={getImagePublicUrl(primaryImage.storage_path)}
                          alt={primaryImage.alt_text ?? item.name}
                          width={56}
                          height={56}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-muted-foreground text-xs">—</span>
                        </div>
                      )}
                    </div>
                  </Link>

                  {/* Info */}
                  <Link href={`/${locale}/admin/items/${item.id}`} className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate leading-tight">{item.name}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <Price
                        amount={item.price}
                        currency={item.currency}
                        className="text-sm font-semibold"
                      />
                      <ItemStatusBadge status={item.availability_status} className="text-xs" />
                    </div>
                    {item.category && (
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {item.category.name}
                      </p>
                    )}
                    {customer && (
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        <User className="inline h-3 w-3 mr-0.5" />
                        {customer.name}
                      </p>
                    )}
                  </Link>

                  {/* Actions */}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Actions</span>
                        </Button>
                      }
                    />
                    <DropdownMenuContent align="end">
                      <DropdownMenuLinkItem href={`/${locale}/admin/items/${item.id}`}>
                        <Pencil className="h-4 w-4 mr-2" />
                        {t("itemsPage.edit")}
                      </DropdownMenuLinkItem>
                      {customer && (
                        <DropdownMenuLinkItem href={`/${locale}/admin/customers/${customer.id}`}>
                          <User className="h-4 w-4 mr-2" />
                          View customer
                        </DropdownMenuLinkItem>
                      )}
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onSelect={() => setDeleteTarget(item)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )
            })}
          </div>

          {/* ── Desktop table (≥ md) ──────────────────────────────── */}
          <div className="hidden md:block rounded-2xl border border-border/50 overflow-hidden shadow-soft">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">{t("itemsPage.table.image")}</TableHead>
                  <TableHead>{t("itemsPage.table.name")}</TableHead>
                  <TableHead>{t("itemsPage.table.price")}</TableHead>
                  <TableHead>{t("itemsPage.table.availability")}</TableHead>
                  <TableHead className="hidden lg:table-cell">
                    {t("itemsPage.table.customer")}
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    {t("itemsPage.table.condition")}
                  </TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const primaryImage = item.images.find((img) => img.is_primary) ?? item.images[0]
                  const customer = item.activeRecord?.customer
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-muted shrink-0 ring-1 ring-border/40">
                          {primaryImage ? (
                            <Image
                              src={getImagePublicUrl(primaryImage.storage_path)}
                              alt={primaryImage.alt_text ?? item.name}
                              width={48}
                              height={48}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <span className="text-muted-foreground text-xs">—</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <Link
                            href={`/${locale}/admin/items/${item.id}`}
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
                        </div>
                      </TableCell>
                      <TableCell>
                        <Price amount={item.price} currency={item.currency} className="text-sm" />
                      </TableCell>
                      <TableCell>
                        <ItemStatusBadge status={item.availability_status} />
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {customer ? (
                          <Link
                            href={`/${locale}/admin/customers/${customer.id}`}
                            className="flex items-center gap-1.5 text-xs hover:text-primary transition-colors"
                          >
                            <User className="h-3 w-3 text-muted-foreground" />
                            {customer.name}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <ConditionBadge condition={item.condition} />
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Actions</span>
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end">
                            <DropdownMenuLinkItem href={`/${locale}/admin/items/${item.id}`}>
                              <Pencil className="h-4 w-4 mr-2" />
                              {t("itemsPage.edit")}
                            </DropdownMenuLinkItem>
                            {customer && (
                              <DropdownMenuLinkItem
                                href={`/${locale}/admin/customers/${customer.id}`}
                              >
                                <User className="h-4 w-4 mr-2" />
                                View customer
                              </DropdownMenuLinkItem>
                            )}
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onSelect={() => setDeleteTarget(item)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* Pagination */}
      {total > 50 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {Math.min((currentPage - 1) * 50 + 1, total)}–
            {Math.min(currentPage * 50, total)} of {total}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1 || isPending}
              onClick={() => updateSearch({ page: String(currentPage - 1) })}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage * 50 >= total || isPending}
              onClick={() => updateSearch({ page: String(currentPage + 1) })}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Delete confirm dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete item</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ? t("itemsPage.deleteConfirm", { name: deleteTarget.name }) : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
