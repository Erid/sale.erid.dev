"use client"

import { useState, useEffect, useTransition } from "react"
import { useTranslations } from "next-intl"
import { Check, ChevronDown, Loader2, Plus, User } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { PhoneInput } from "@/components/ui/phone-input"
import { PhoneDisplay } from "@/components/ui/phone-display"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { searchCustomers } from "@/lib/admin/customers"
import { requestItem } from "@/lib/admin/requests"
import type { Customer } from "@/lib/catalog/types"

interface RequestDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemId: string
  onSuccess: () => void
}

type CustomerOption = Pick<Customer, "id" | "name" | "phone">

export function RequestDialog({
  open,
  onOpenChange,
  itemId,
  onSuccess,
}: RequestDialogProps) {
  const t = useTranslations("admin.requestDialog")

  // Customer picker state
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerSearch, setPickerSearch] = useState("")
  const [options, setOptions] = useState<CustomerOption[]>([])
  // Tracks which query string `options` was fetched for, so "is searching"
  // can be derived at render time instead of tracked via its own setState.
  const [queriedFor, setQueriedFor] = useState<string | null>(null)
  const [selected, setSelected] = useState<CustomerOption | null>(null)

  // Create new customer mode
  const [createMode, setCreateMode] = useState(false)
  const [newName, setNewName] = useState("")
  const [newPhone, setNewPhone] = useState("")
  const [newNotes, setNewNotes] = useState("")

  // Request notes
  const [reqNotes, setReqNotes] = useState("")

  const [isPending, startTransition] = useTransition()

  // Debounce search. `isSearching` is derived below (not its own setState)
  // so a query change shows the spinner immediately, and clearing search
  // doesn't need a synchronous setState in the effect body — both of which
  // previously tripped react-hooks/set-state-in-effect.
  useEffect(() => {
    if (!pickerOpen || !pickerSearch.trim()) return
    const timer = setTimeout(async () => {
      const results = await searchCustomers(pickerSearch)
      setOptions(results)
      setQueriedFor(pickerSearch)
    }, 300)
    return () => clearTimeout(timer)
  }, [pickerSearch, pickerOpen])

  const isSearching = pickerSearch.trim() !== "" && queriedFor !== pickerSearch

  function handleClose() {
    onOpenChange(false)
    setSelected(null)
    setCreateMode(false)
    setNewName("")
    setNewPhone("")
    setNewNotes("")
    setReqNotes("")
    setPickerSearch("")
    setOptions([])
  }

  function handleSubmit() {
    const canSubmitExisting = !createMode && selected
    const canSubmitNew = createMode && newName.trim() && newPhone.trim()
    if (!canSubmitExisting && !canSubmitNew) return

    startTransition(async () => {
      const result = await requestItem(
        createMode
          ? {
              itemId,
              customerName: newName.trim(),
              customerPhone: newPhone.trim(),
              customerNotes: newNotes.trim() || undefined,
              notes: reqNotes.trim() || undefined,
            }
          : {
              itemId,
              customerId: selected!.id,
              notes: reqNotes.trim() || undefined,
            }
      )

      if (result.error) {
        toast.error(result.error)
        return
      }

      toast.success(t("saved"))
      handleClose()
      onSuccess()
    })
  }

  const canSubmit = isPending
    ? false
    : createMode
      ? newName.trim().length > 0 && newPhone.trim().length > 0
      : selected !== null

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Customer picker / create toggle */}
          {!createMode ? (
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("customer")}</label>
              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger
                  render={
                    <button
                      type="button"
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm transition-colors hover:bg-muted",
                        !selected && "text-muted-foreground"
                      )}
                    />
                  }
                >
                  <span className="flex items-center gap-2 truncate">
                    {selected ? (
                      <>
                        <User className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="font-medium">{selected.name}</span>
                        <span className="text-muted-foreground">
                          <PhoneDisplay phone={selected.phone} />
                        </span>
                      </>
                    ) : (
                      t("searchPlaceholder")
                    )}
                  </span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 ml-2" />
                </PopoverTrigger>
                <PopoverContent className="w-80 p-0" align="start">
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder={t("searchPlaceholder")}
                      value={pickerSearch}
                      onValueChange={setPickerSearch}
                    />
                    <CommandList>
                      {isSearching ? (
                        <div className="flex items-center justify-center py-4">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        </div>
                      ) : pickerSearch.trim() ? (
                        <>
                          <CommandEmpty>{t("noResults")}</CommandEmpty>
                          <CommandGroup>
                            {options.map((opt) => (
                              <CommandItem
                                key={opt.id}
                                value={`${opt.name} ${opt.phone}`}
                                onSelect={() => {
                                  setSelected(opt)
                                  setPickerOpen(false)
                                  setPickerSearch("")
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-3.5 w-3.5",
                                    selected?.id === opt.id
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                <span className="font-medium">{opt.name}</span>
                                <span className="ml-2 text-xs text-muted-foreground">
                                  <PhoneDisplay phone={opt.phone} />
                                </span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </>
                      ) : (
                        <p className="py-4 text-center text-xs text-muted-foreground">
                          {t("typeToSearch")}
                        </p>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              <button
                type="button"
                onClick={() => setCreateMode(true)}
                className="flex items-center gap-1.5 text-xs text-primary hover:underline"
              >
                <Plus className="h-3 w-3" />
                {t("createNew")}
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-border/60 bg-muted/30 p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("newCustomer")}
                </p>
                <button
                  type="button"
                  onClick={() => setCreateMode(false)}
                  className="text-xs text-muted-foreground hover:text-foreground underline"
                >
                  {t("selectExisting")}
                </button>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t("name")}</label>
                <Input
                  placeholder={t("namePlaceholder")}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t("phone")}</label>
                <PhoneInput
                  value={newPhone}
                  onChange={setNewPhone}
                />
                <p className="text-xs text-muted-foreground">{t("phoneHint")}</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t("customerNotes")}</label>
                <Input
                  placeholder={t("customerNotesPlaceholder")}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Request notes */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">{t("requestNotes")}</label>
            <Textarea
              placeholder={t("requestNotesPlaceholder")}
              rows={2}
              value={reqNotes}
              onChange={(e) => setReqNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isPending}>
            {t("cancel")}
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("saving")}
              </>
            ) : (
              t("save")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
