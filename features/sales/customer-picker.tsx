import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { Check, ChevronDown, Loader2, User } from "lucide-react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { PhoneDisplay } from "@/components/ui/phone-display"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { searchCustomers } from "@/features/customers/actions"
import type { CustomerOption } from "@/features/customers/queries"
import { cn } from "@/lib/utils"

interface CustomerPickerProps {
  selected: CustomerOption | null
  onSelect: (customer: CustomerOption) => void
}

/** Finds an existing customer by name or phone, searching the server while the seller types. */
export function CustomerPicker({ selected, onSelect }: CustomerPickerProps) {
  const t = useTranslations("admin.requestDialog")
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [found, setFound] = useState<{ search: string; customers: CustomerOption[] } | null>(null)
  const isSearching = found?.search !== search

  useEffect(() => {
    if (!search.trim()) return
    // An earlier search can answer after a later one, so its answer is ignored.
    let isLatest = true
    const timer = setTimeout(async () => {
      const customers = await searchCustomers(search).catch(() => [])
      if (isLatest) setFound({ search, customers })
    }, 300)
    return () => {
      isLatest = false
      clearTimeout(timer)
    }
  }, [search])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              "flex w-full items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm transition-colors hover:bg-muted",
              !selected && "text-muted-foreground",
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
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {!search.trim() ? (
              <p className="py-4 text-center text-xs text-muted-foreground">{t("typeToSearch")}</p>
            ) : isSearching ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                <CommandEmpty>{t("noResults")}</CommandEmpty>
                <CommandGroup>
                  {found?.customers.map((customer) => (
                    <CommandItem
                      key={customer.id}
                      value={customer.id}
                      onSelect={() => {
                        onSelect(customer)
                        setOpen(false)
                        setSearch("")
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-3.5 w-3.5",
                          selected?.id === customer.id ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span className="font-medium">{customer.name}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        <PhoneDisplay phone={customer.phone} />
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
