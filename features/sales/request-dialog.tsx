import { useState } from "react"
import { useTranslations } from "next-intl"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PhoneInput } from "@/components/ui/phone-input"
import { Textarea } from "@/components/ui/textarea"
import type { CustomerOption } from "@/features/customers/queries"
import { customerSchema, type CustomerInput } from "@/features/customers/schema"
import { orFailed } from "@/lib/or-failed"
import { requestItem } from "./actions"
import { CustomerPicker } from "./customer-picker"
import type { RequestInput } from "./schema"

interface RequestDialogProps {
  open: boolean
  itemId: string
  onClose: () => void
}

/** Records who asked for an item: an existing customer or a new one. */
export function RequestDialog({ open, itemId, onClose }: RequestDialogProps) {
  const t = useTranslations("admin.requestDialog")

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        {/* Closing removes the form, so it is empty the next time. */}
        <RequestForm itemId={itemId} onClose={onClose} />
      </DialogContent>
    </Dialog>
  )
}

function RequestForm({ itemId, onClose }: Pick<RequestDialogProps, "itemId" | "onClose">) {
  const t = useTranslations("admin.requestDialog")
  const tErrors = useTranslations("admin.saleErrors")
  const [isNew, setIsNew] = useState(false)
  const [selected, setSelected] = useState<CustomerOption | null>(null)
  const [notes, setNotes] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const form = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: "", phone: "", notes: "" },
  })

  async function save(customer: RequestInput["customer"]) {
    setIsSaving(true)
    const { error } = await orFailed(requestItem({ item_id: itemId, customer, notes }))
    setIsSaving(false)
    if (error === "phoneTaken") {
      form.setError("phone", { message: tErrors(error) })
    } else if (error) {
      toast.error(tErrors(error))
    } else {
      toast.success(t("saved"))
      onClose()
    }
  }

  function handleSave() {
    if (isNew) form.handleSubmit(save)()
    else if (selected) save({ id: selected.id })
  }

  return (
    <>
      <div className="space-y-4 py-1">
        {isNew ? (
          <div className="space-y-3 rounded-xl border border-border/60 bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("newCustomer")}
              </p>
              <button
                type="button"
                onClick={() => setIsNew(false)}
                className="text-xs text-muted-foreground hover:text-foreground underline"
              >
                {t("selectExisting")}
              </button>
            </div>
            <Form {...form}>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("name")}</FormLabel>
                    <FormControl>
                      <Input placeholder={t("namePlaceholder")} {...field} />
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
                    <FormLabel>{t("phone")}</FormLabel>
                    <FormControl>
                      <PhoneInput
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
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
                    <FormLabel>{t("customerNotes")}</FormLabel>
                    <FormControl>
                      <Input placeholder={t("customerNotesPlaceholder")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </Form>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("customer")}</p>
            <CustomerPicker selected={selected} onSelect={setSelected} />
            <button
              type="button"
              onClick={() => setIsNew(true)}
              className="flex items-center gap-1.5 text-xs text-primary hover:underline"
            >
              <Plus className="h-3 w-3" />
              {t("createNew")}
            </button>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="request-notes">{t("requestNotes")}</Label>
          <Textarea
            id="request-notes"
            placeholder={t("requestNotesPlaceholder")}
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </div>
      </div>

      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose} disabled={isSaving}>
          {t("cancel")}
        </Button>
        <Button onClick={handleSave} disabled={isSaving || (!isNew && !selected)}>
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isSaving ? t("saving") : t("save")}
        </Button>
      </DialogFooter>
    </>
  )
}
