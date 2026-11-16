"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import type { Control } from "react-hook-form"
import { Check, ChevronsUpDown, X } from "lucide-react"
import type { AdminListRow } from "@/lib/admin/queries"
import type { ItemInput } from "@/lib/admin/schemas"
import { cn } from "@/lib/utils"
import {
  FormField,
  FormItem,
  FormLabel,
  FormDescription,
  FormMessage,
} from "@/components/ui/form"
import { Badge } from "@/components/ui/badge"
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover"
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command"

export function ItemCollections({
  control,
  lists,
}: {
  control: Control<ItemInput>
  lists: AdminListRow[]
}) {
  const t = useTranslations("admin.itemForm")
  const [listsOpen, setListsOpen] = useState(false)
  return (
    <FormField
      control={control}
      name="list_ids"
      render={({ field }) => (
        <FormItem>
          <FormLabel>{t("fields.lists")}</FormLabel>
          <FormDescription>{t("fields.listsHint")}</FormDescription>
          <div className="flex flex-wrap gap-2 mb-2">
            {field.value.map((listId) => {
              const list = lists.find((l) => l.id === listId)
              if (!list) return null
              return (
                <Badge key={listId} variant="secondary" className="gap-1">
                  {list.name}
                  <button
                    type="button"
                    aria-label={t("removeCollection", { name: list.name })}
                    onClick={() =>
                      field.onChange(field.value.filter((id) => id !== listId))
                    }
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )
            })}
          </div>
          <Popover open={listsOpen} onOpenChange={setListsOpen}>
            <PopoverTrigger
              render={
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1 text-sm font-medium transition-colors hover:bg-muted"
                />
              }
            >
              <ChevronsUpDown className="h-4 w-4" />
              {t("selectCollections")}
            </PopoverTrigger>
            <PopoverContent className="w-64 p-0" align="start">
              <Command>
                <CommandInput placeholder={t("searchCollections")} />
                <CommandList>
                  <CommandEmpty>{t("noCollections")}</CommandEmpty>
                  <CommandGroup>
                    {lists.map((list) => {
                      const selected = field.value.includes(list.id)
                      return (
                        <CommandItem
                          key={list.id}
                          onSelect={() => {
                            field.onChange(
                              selected
                                ? field.value.filter((id) => id !== list.id)
                                : [...field.value, list.id]
                            )
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              selected ? "opacity-100" : "opacity-0"
                            )}
                          />
                          {list.name}
                          {!list.is_public && (
                            <span className="ml-auto text-xs text-muted-foreground">
                              {t("privateCollection")}
                            </span>
                          )}
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
