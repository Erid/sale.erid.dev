"use client"

import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import { Pencil, Trash2, Plus } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import {
  taxonomySchema,
  type TaxonomyInput,
  slugify,
} from "@/lib/admin/schemas"
import type { AdminCategoryRow } from "@/lib/admin/queries"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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

interface CategoriesManagerProps {
  categories: AdminCategoryRow[]
}

function CategoryForm({
  initial,
  onSuccess,
  onCancel,
}: {
  initial?: AdminCategoryRow
  onSuccess: () => void
  onCancel: () => void
}) {
  const t = useTranslations("admin.categoriesPage")
  const [saving, setSaving] = useState(false)

  const form = useForm<TaxonomyInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(taxonomySchema) as any,
    defaultValues: {
      name: initial?.name ?? "",
      name_en: initial?.name_en ?? "",
      slug: initial?.slug ?? "",
    },
  })

  const watchName = useWatch({ control: form.control, name: "name" })

  // Auto-fill slug only on create
  if (!initial && watchName) {
    const auto = slugify(watchName)
    if (form.getValues("slug") !== auto) {
      form.setValue("slug", auto, { shouldValidate: false })
    }
  }

  const onSubmit = async (values: TaxonomyInput) => {
    setSaving(true)
    const supabase = createClient()
    if (initial) {
      const { error } = await supabase
        .from("categories")
        .update({
          name: values.name,
          name_en: values.name_en,
          slug: values.slug,
        })
        .eq("id", initial.id)
      if (error) {
        if (error.code === "23505") {
          form.setError("slug", { message: t("slugTaken") })
          setSaving(false)
          return
        }
        toast.error(t("error"))
        setSaving(false)
        return
      }
      toast.success(t("updateSuccess"))
    } else {
      const { error } = await supabase
        .from("categories")
        .insert({
          name: values.name,
          name_en: values.name_en,
          slug: values.slug,
        })
      if (error) {
        if (error.code === "23505") {
          form.setError("slug", { message: t("slugTaken") })
          setSaving(false)
          return
        }
        toast.error(t("error"))
        setSaving(false)
        return
      }
      toast.success(t("createSuccess"))
    }
    setSaving(false)
    onSuccess()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("fields.name")}</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <details open={initial?.name_en ? true : undefined}>
          <summary className="cursor-pointer">{t("translation")}</summary>
          <FormField
            control={form.control}
            name="name_en"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.nameEn")}</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </details>
        <FormField
          control={form.control}
          name="slug"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("fields.slug")}</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormDescription>{t("fields.slugHint")}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-2 justify-end pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={saving}
          >
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? t("saving") : t("save")}
          </Button>
        </div>
      </form>
    </Form>
  )
}

export function CategoriesManager({
  categories: initialCategories,
}: CategoriesManagerProps) {
  const t = useTranslations("admin.categoriesPage")
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<AdminCategoryRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminCategoryRow | null>(
    null
  )
  const [isDeleting, setIsDeleting] = useState(false)

  const handleFormSuccess = () => {
    setDialogOpen(false)
    setEditTarget(null)
    router.refresh()
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    const supabase = createClient()
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", deleteTarget.id)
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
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
      </div>

      {initialCategories.length === 0 ? (
        <p className="text-muted-foreground text-sm py-8 text-center">
          {t("empty")}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("table.name")}</TableHead>
              <TableHead>{t("table.nameEn")}</TableHead>
              <TableHead>{t("table.slug")}</TableHead>
              <TableHead>{t("table.items")}</TableHead>
              <TableHead className="w-16" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {initialCategories.map((cat) => (
              <TableRow key={cat.id}>
                <TableCell className="font-medium">{cat.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {cat.name_en}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-mono text-xs">
                    {cat.slug}
                  </Badge>
                </TableCell>
                <TableCell>{cat.item_count}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        setEditTarget(cat)
                        setDialogOpen(true)
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(cat)}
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
            <DialogTitle>
              {editTarget ? t("editTitle") : t("createTitle")}
            </DialogTitle>
          </DialogHeader>
          <CategoryForm
            initial={editTarget ?? undefined}
            onSuccess={handleFormSuccess}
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
            <AlertDialogCancel disabled={isDeleting}>
              {t("cancel")}
            </AlertDialogCancel>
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
