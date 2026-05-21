"use client"

import { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import {
  Pencil,
  Trash2,
  Link2,
  MoreHorizontal,
  Globe,
  Lock,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { AdminListRow } from "@/lib/admin/queries"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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

interface AdminListsTableProps {
  lists: AdminListRow[]
  locale: string
}

export function AdminListsTable({ lists, locale }: AdminListsTableProps) {
  const t = useTranslations("admin")
  const router = useRouter()
  const [deleteTarget, setDeleteTarget] = useState<AdminListRow | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const siteUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_SITE_URL ?? "")

  const handleCopyLink = async (list: AdminListRow) => {
    const url = `${siteUrl}/${locale}/l/${list.slug}`
    await navigator.clipboard.writeText(url)
    toast.success(t("listsPage.linkCopied"))
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    const supabase = createClient()
    const { error } = await supabase
      .from("lists")
      .delete()
      .eq("id", deleteTarget.id)
    if (error) {
      toast.error(t("common.error"))
    } else {
      toast.success(t("listsPage.deleted"))
      router.refresh()
    }
    setIsDeleting(false)
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-4">
      {lists.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          {t("listsPage.empty")}
        </p>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("listsPage.table.name")}</TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("listsPage.table.slug")}
                </TableHead>
                <TableHead className="hidden sm:table-cell">
                  {t("listsPage.table.public")}
                </TableHead>
                <TableHead className="hidden sm:table-cell">
                  {t("listsPage.table.items")}
                </TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {lists.map((list) => (
                <TableRow key={list.id}>
                  <TableCell>
                    <Link
                      href={`/${locale}/admin/lists/${list.id}`}
                      className="font-medium text-sm hover:underline"
                    >
                      {list.name}
                    </Link>
                    {list.description && (
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {list.description}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {list.slug}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {list.is_public ? (
                      <Badge variant="default" className="gap-1 text-xs">
                        <Globe className="h-3 w-3" />
                        Public
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1 text-xs">
                        <Lock className="h-3 w-3" />
                        Private
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-sm">
                    {list.item_count}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Actions</span>
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() => {
                            window.location.href = `/${locale}/admin/lists/${list.id}`
                          }}
                        >
                          <Pencil className="h-4 w-4 mr-2" />
                          {t("listsPage.edit")}
                        </DropdownMenuItem>
                        {list.is_public && (
                          <DropdownMenuItem
                            onSelect={() => handleCopyLink(list)}
                          >
                            <Link2 className="h-4 w-4 mr-2" />
                            {t("listsPage.copyLink")}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() => setDeleteTarget(list)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete collection</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? t("listsPage.deleteConfirm", { name: deleteTarget.name })
                : ""}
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
