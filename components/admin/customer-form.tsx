"use client"

import { useState, useTransition } from "react"
import { useRouter } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Loader2, Trash2 } from "lucide-react"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { PhoneInput } from "@/components/ui/phone-input"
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
import { Separator } from "@/components/ui/separator"
import { customerSchema, type CustomerInput } from "@/lib/admin/schemas"
import { createCustomer, updateCustomer, deleteCustomer } from "@/lib/admin/customers"
import type { Customer } from "@/lib/catalog/types"

interface CustomerFormProps {
  mode: "create" | "edit"
  initial?: Customer
  locale: string
}

export function CustomerForm({ mode, initial, locale }: CustomerFormProps) {
  const t = useTranslations("admin.customerForm")
  const router = useRouter()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [, startTransition] = useTransition()

  const form = useForm<CustomerInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(customerSchema) as any,
    defaultValues: {
      name: initial?.name ?? "",
      phone: initial?.phone ?? "",
      notes: initial?.notes ?? "",
    },
  })

  const onSubmit = async (values: CustomerInput) => {
    if (mode === "create") {
      const { data, error } = await createCustomer(values)
      if (error === "phone_taken") {
        form.setError("phone", { message: t("phoneTaken") })
        return
      }
      if (error) {
        toast.error(t("error"))
        return
      }
      toast.success(t("createSuccess"))
      router.push(
        `/${locale}/admin/customers/${data!.id}` as Parameters<
          typeof router.push
        >[0]
      )
    } else {
      const { error } = await updateCustomer(initial!.id, values)
      if (error === "phone_taken") {
        form.setError("phone", { message: t("phoneTaken") })
        return
      }
      if (error) {
        toast.error(t("error"))
        return
      }
      toast.success(t("updateSuccess"))
      startTransition(() => router.refresh())
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    const { error } = await deleteCustomer(initial!.id)
    setIsDeleting(false)
    if (error === "has_history") {
      toast.error(t("hasHistory"))
      setShowDeleteConfirm(false)
      return
    }
    if (error) {
      toast.error(t("error"))
      setShowDeleteConfirm(false)
      return
    }
    toast.success(t("deleteSuccess"))
    router.push(
      `/${locale}/admin/customers` as Parameters<typeof router.push>[0]
    )
  }

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Separator />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.name")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("fields.namePlaceholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.phone")}</FormLabel>
                <FormControl>
                  <PhoneInput
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={field.disabled}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.notes")}</FormLabel>
                <FormControl>
                  <Textarea
                    rows={3}
                    placeholder={t("fields.notesPlaceholder")}
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("saving")}
                </>
              ) : (
                t("save")
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                router.push(
                  `/${locale}/admin/customers` as Parameters<
                    typeof router.push
                  >[0]
                )
              }
            >
              {t("cancel")}
            </Button>
            {mode === "edit" && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="ml-auto text-muted-foreground hover:text-destructive"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </form>
      </Form>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteConfirmDescription", { name: initial?.name ?? "" })}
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
              {isDeleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
