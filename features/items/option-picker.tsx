import { useTranslations } from "next-intl"
import { Check, ChevronsUpDown, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface OptionPickerProps {
  options: { id: string; name: string; note?: string }[]
  selectedIds: string[]
  onChange: (selectedIds: string[]) => void
  /** Text of the button that opens the list. */
  label: string
  searchLabel: string
  /** Shown when the search finds nothing. */
  emptyLabel: string
}

/** Picks any number of options, such as tags, from a searchable list. */
export function OptionPicker({
  options,
  selectedIds,
  onChange,
  label,
  searchLabel,
  emptyLabel,
}: OptionPickerProps) {
  const t = useTranslations("admin.itemForm")

  function toggle(id: string) {
    onChange(
      selectedIds.includes(id) ? selectedIds.filter((other) => other !== id) : [...selectedIds, id],
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {selectedIds.map((id) => {
          const option = options.find((option) => option.id === id)
          if (!option) return null
          return (
            <Badge key={id} variant="secondary" className="gap-1">
              {option.name}
              <button
                type="button"
                aria-label={t("remove", { name: option.name })}
                onClick={() => toggle(id)}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )
        })}
      </div>
      <Popover>
        <PopoverTrigger
          render={
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1 text-sm font-medium transition-colors hover:bg-muted"
            />
          }
        >
          <ChevronsUpDown className="h-4 w-4" />
          {label}
        </PopoverTrigger>
        <PopoverContent className="w-64 p-0" align="start">
          <Command>
            <CommandInput placeholder={searchLabel} />
            <CommandList>
              <CommandEmpty>{emptyLabel}</CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem key={option.id} onSelect={() => toggle(option.id)}>
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedIds.includes(option.id) ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {option.name}
                    {option.note && (
                      <span className="ml-auto text-xs text-muted-foreground">{option.note}</span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}
