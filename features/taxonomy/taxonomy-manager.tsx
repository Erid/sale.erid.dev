"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { orFailed } from "@/lib/or-failed"
import { useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import { Pencil, Trash2, Plus } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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
import { deleteTerm } from "./actions"
import type { TermRow } from "./queries"
import type { TaxonomyKind } from "./schema"
import { TermForm } from "./term-form"

interface TaxonomyManagerProps {
  kind: TaxonomyKind
  terms: TermRow[]
}

/** The categories screen and the tags screen. */
export function TaxonomyManager({ kind, terms }: TaxonomyManagerProps) {
  const t = useTranslations(`admin.${kind}Page`)
  const tCommon = useTranslations("common")
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<TermRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TermRow | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleFormSuccess = () => {
    setDialogOpen(false)
    setEditTarget(null)
    router.refresh()
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    const { error } = await orFailed(deleteTerm(kind, deleteTarget.id))
    setIsDeleting(false)
    setDeleteTarget(null)
    if (error) {
      toast.error(t("deleteError"))
      return
    }
    toast.success(t("deleted"))
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("title")}
        action={
          <Button
            onClick={() => {
              setEditTarget(null)
              setDialogOpen(true)
            }}
            size="sm"
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            {t("new")}
          </Button>
        }
      />

      {terms.length === 0 ? (
        <p className="text-muted-foreground text-sm py-8 text-center">{t("empty")}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("table.name")}</TableHead>
              <TableHead>{t("table.nameEn")}</TableHead>
              <TableHead>{t("table.slug")}</TableHead>
              <TableHead>{t("table.items")}</TableHead>
              <TableHead className="w-16">
                <span className="sr-only">{tCommon("actions")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {terms.map((term) => (
              <TableRow key={term.id}>
                <TableCell className="font-medium">{term.name}</TableCell>
                <TableCell className="text-muted-foreground">{term.name_en}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-mono text-xs">
                    {term.slug}
                  </Badge>
                </TableCell>
                <TableCell>{term.item_count}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={tCommon("edit")}
                      onClick={() => {
                        setEditTarget(term)
                        setDialogOpen(true)
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      aria-label={tCommon("delete")}
                      onClick={() => setDeleteTarget(term)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Create / Edit dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditTarget(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editTarget ? t("editTitle") : t("createTitle")}</DialogTitle>
          </DialogHeader>
          <TermForm
            kind={kind}
            term={editTarget ?? undefined}
            onSaved={handleFormSuccess}
            onCancel={() => {
              setDialogOpen(false)
              setEditTarget(null)
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && deleteTarget.item_count > 0
                ? t("deleteInUseWarning", { count: deleteTarget.item_count })
                : t("deleteConfirm", { name: deleteTarget?.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? t("deleting") : t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
