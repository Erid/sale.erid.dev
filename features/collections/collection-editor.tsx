"use client"

import { useEffect, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { orFailed } from "@/lib/or-failed"
import { useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import type { ItemOption } from "@/features/items/queries"
import { slugify } from "@/lib/slug"
import { saveCollection } from "./actions"
import { CollectionItems } from "./collection-items"
import type { CollectionDetails } from "./queries"
import { collectionSchema, type CollectionInput } from "./schema"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field } from "@/components/field"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { PhoneInput } from "@/components/ui/phone-input"

interface CollectionEditorProps {
  /** The collection to edit. Without one, the form creates a collection. */
  collection?: CollectionDetails
  /** Everything the seller can add. */
  items: ItemOption[]
}

export function CollectionEditor({ collection, items }: CollectionEditorProps) {
  const t = useTranslations("admin.listEditor")
  const tCommon = useTranslations("common")
  const router = useRouter()
  const [itemIds, setItemIds] = useState(collection?.item_ids ?? [])

  const form = useForm<CollectionInput>({
    resolver: zodResolver(collectionSchema),
    defaultValues: {
      name: collection?.name ?? "",
      slug: collection?.slug ?? "",
      description: collection?.description ?? "",
      is_public: collection?.is_public ?? false,
      show_sold_items: collection?.show_sold_items ?? true,
      whatsapp_phone: collection?.whatsapp_phone ?? "",
      item_ids: [],
    },
  })

  // Auto-generate slug from name when creating
  const watchName = useWatch({ control: form.control, name: "name" })
  useEffect(() => {
    if (!collection && watchName) {
      form.setValue("slug", slugify(watchName), { shouldValidate: false })
    }
  }, [watchName, collection, form])

  const onSubmit = async (values: CollectionInput) => {
    const { id, error } = await orFailed(
      saveCollection({ ...values, item_ids: itemIds }, collection?.id),
    )
    if (error) {
      if (error === "slugTaken") form.setError("slug", { message: t("slugTaken") })
      else toast.error(t("error"))
      return
    }

    if (!collection) {
      toast.success(t("createSuccess"))
      router.push(`/admin/lists/${id}` as Parameters<typeof router.push>[0])
    } else {
      toast.success(t("updateSuccess"))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
      {/* Basic fields */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">{t("details")}</h2>
        <Separator />
        <Field control={form.control} name="name" label={t("fields.name")}>
          {(field) => <Input {...field} />}
        </Field>
        <Field
          control={form.control}
          name="slug"
          label={t("fields.slug")}
          hint={t("fields.slugHint")}
        >
          {(field) => <Input {...field} />}
        </Field>
        <Field control={form.control} name="description" label={t("fields.description")}>
          {(field) => <Textarea rows={3} {...field} />}
        </Field>
      </section>

      {/* Visibility */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">{t("visibility")}</h2>
        <Separator />
        <Field
          control={form.control}
          name="is_public"
          label={t("fields.isPublic")}
          hint={t("fields.isPublicHint")}
          inline
        >
          {({ value, onChange, ...field }) => (
            <Switch checked={value} onCheckedChange={onChange} {...field} />
          )}
        </Field>
        <Field
          control={form.control}
          name="show_sold_items"
          label={t("fields.showSoldItems")}
          hint={t("fields.showSoldItemsHint")}
          inline
        >
          {({ value, onChange, ...field }) => (
            <Switch checked={value} onCheckedChange={onChange} {...field} />
          )}
        </Field>
      </section>

      {/* WhatsApp phone */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">WhatsApp</h2>
        <Separator />
        <Field
          control={form.control}
          name="whatsapp_phone"
          label={t("fields.whatsappPhone")}
          hint={t("fields.whatsappPhoneHint")}
        >
          {(field) => <PhoneInput {...field} />}
        </Field>
      </section>

      {/* Items */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">{t("fields.items")}</h2>
        <Separator />
        <CollectionItems items={items} selectedIds={itemIds} onChange={setItemIds} />
      </section>

      <div className="flex gap-3">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t("saving") : t("save")}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(`/admin/lists` as Parameters<typeof router.push>[0])}
        >
          {tCommon("cancel")}
        </Button>
      </div>
    </form>
  )
}
