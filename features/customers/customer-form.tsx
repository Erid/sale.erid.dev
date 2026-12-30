"use client"

import { useState } from "react"
import { orFailed } from "@/lib/or-failed"
import { useRouter } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Loader2, Trash2 } from "lucide-react"
import { Field } from "@/components/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { PhoneInput } from "@/components/ui/phone-input"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Separator } from "@/components/ui/separator"
import { customerSchema, type CustomerInput } from "./schema"
import { deleteCustomer, saveCustomer } from "./actions"
import type { Customer } from "@/lib/domain"

interface CustomerFormProps {
  /** The customer to edit. Without one, the form creates it. */
  customer?: Customer
}

export function CustomerForm({ customer }: CustomerFormProps) {
  const t = useTranslations("admin.customerForm")
  const router = useRouter()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const form = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      notes: customer?.notes ?? "",
    },
  })

  const onSubmit = async (values: CustomerInput) => {
    const result = await orFailed(saveCustomer(values, customer?.id))
    if (result.error === "phoneTaken") {
      form.setError("phone", { message: t("phoneTaken") })
    } else if (result.error) {
      toast.error(t("error"))
    } else if (customer) {
      toast.success(t("updateSuccess"))
    } else {
      toast.success(t("createSuccess"))
      router.push(`/admin/customers/${result.id}`)
    }
  }

  const handleDelete = async () => {
    if (!customer) return
    const { error } = await orFailed(deleteCustomer(customer.id))
    if (error) {
      toast.error(error === "hasHistory" ? t("hasHistory") : t("error"))
      return
    }
    toast.success(t("deleteSuccess"))
    router.push("/admin/customers")
  }

  return (
    <>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Separator />
        <Field control={form.control} name="name" label={t("fields.name")}>
          {(field) => <Input placeholder={t("fields.namePlaceholder")} {...field} />}
        </Field>
        <Field control={form.control} name="phone" label={t("fields.phone")}>
          {(field) => <PhoneInput {...field} />}
        </Field>
        <Field control={form.control} name="notes" label={t("fields.notes")}>
          {(field) => <Textarea rows={3} placeholder={t("fields.notesPlaceholder")} {...field} />}
        </Field>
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
          <Button type="button" variant="outline" onClick={() => router.push("/admin/customers")}>
            {t("cancel")}
          </Button>
          {customer && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="ml-auto text-muted-foreground hover:text-destructive"
              aria-label={t("delete")}
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>

      <ConfirmDialog
        destructive
        open={showDeleteConfirm}
        title={t("deleteConfirmTitle")}
        description={t("deleteConfirmDescription", { name: customer?.name ?? "" })}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        onConfirm={handleDelete}
        onClose={() => setShowDeleteConfirm(false)}
      />
    </>
  )
}
