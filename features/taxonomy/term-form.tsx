"use client"

import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { orFailed } from "@/lib/or-failed"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/field"
import { Input } from "@/components/ui/input"
import { slugify } from "@/lib/slug"
import { saveTerm } from "./actions"
import type { TermRow } from "./queries"
import { termSchema, type TaxonomyKind, type TermInput } from "./schema"

interface TermFormProps {
  kind: TaxonomyKind
  /** The category or tag to edit. Without one, the form creates it. */
  term?: TermRow
  onSaved: () => void
  onCancel: () => void
}

export function TermForm({ kind, term, onSaved, onCancel }: TermFormProps) {
  const t = useTranslations(`admin.${kind}Page`)
  const form = useForm<TermInput>({
    resolver: zodResolver(termSchema),
    defaultValues: {
      name: term?.name ?? "",
      name_en: term?.name_en ?? "",
      slug: term?.slug ?? "",
    },
  })
  const { isSubmitting } = form.formState

  // While creating, the address follows the name each time the name changes.
  const name = useWatch({ control: form.control, name: "name" })
  useEffect(() => {
    if (!term && name) form.setValue("slug", slugify(name), { shouldValidate: false })
  }, [name, term, form])

  const onSubmit = async (values: TermInput) => {
    const { error } = await orFailed(saveTerm(kind, values, term?.id))
    if (error) {
      if (error === "slugTaken") form.setError("slug", { message: t("slugTaken") })
      else toast.error(t("error"))
      return
    }
    toast.success(term ? t("updateSuccess") : t("createSuccess"))
    onSaved()
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <Field control={form.control} name="name" label={t("fields.name")}>
        {(field) => <Input {...field} />}
      </Field>
      <details open={term?.name_en ? true : undefined}>
        <summary className="cursor-pointer">{t("translation")}</summary>
        <Field control={form.control} name="name_en" label={t("fields.nameEn")}>
          {(field) => <Input {...field} />}
        </Field>
      </details>
      <Field
        control={form.control}
        name="slug"
        label={t("fields.slug")}
        hint={t("fields.slugHint")}
      >
        {(field) => <Input {...field} />}
      </Field>
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t("saving") : t("save")}
        </Button>
      </div>
    </form>
  )
}
