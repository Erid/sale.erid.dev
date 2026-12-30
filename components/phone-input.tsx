"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { usePhoneInput, defaultCountries, parseCountry } from "react-international-phone"
import type { CountryIso2 } from "react-international-phone"
import { Check, ChevronsUpDown } from "lucide-react"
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
import { isoToFlag } from "@/lib/phone-utils"

const countries = defaultCountries.map(parseCountry)

interface PhoneInputProps extends Omit<React.ComponentProps<"input">, "value" | "onChange"> {
  value?: string
  onChange?: (value: string) => void
  defaultCountry?: CountryIso2
}

const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ value, onChange, defaultCountry = "cr", className, disabled, ...props }, ref) => {
    const t = useTranslations("phoneInput")
    const [open, setOpen] = React.useState(false)

    const { country, inputValue, setCountry, handlePhoneValueChange, inputRef } = usePhoneInput({
      defaultCountry,
      value,
      // Don't include dial code in inputValue — show it in the trigger instead
      disableDialCodeAndPrefix: true,
      onChange: (data) => onChange?.(data.phone),
    })
    // The library needs a ref object of its own, and a form may pass a function.
    React.useImperativeHandle(ref, () => inputRef.current!, [inputRef])

    return (
      <div className="flex">
        {/* Country selector trigger */}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <button
                type="button"
                disabled={disabled}
                aria-expanded={open}
                aria-label={`${t("selectCountry")} +${country.dialCode}`}
                className={cn(
                  "flex h-8 shrink-0 items-center gap-1.5 rounded-l-lg rounded-r-none border border-r-0 border-input bg-transparent px-2.5 transition-colors outline-none",
                  "hover:bg-muted",
                  "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:z-10",
                  "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
                  "dark:bg-input/30",
                )}
              >
                <span className="text-base leading-none" aria-hidden>
                  {isoToFlag(country.iso2)}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  +{country.dialCode}
                </span>
                <ChevronsUpDown className="size-3 shrink-0 text-muted-foreground" />
              </button>
            }
          />
          <PopoverContent className="w-72 p-0" align="start">
            <Command>
              <CommandInput placeholder={t("searchCountry")} />
              <CommandList>
                <CommandEmpty>{t("noCountry")}</CommandEmpty>
                <CommandGroup>
                  {countries.map((c) => (
                    <CommandItem
                      key={c.iso2}
                      value={`${c.name} ${c.dialCode}`}
                      onSelect={() => {
                        setCountry(c.iso2)
                        setOpen(false)
                      }}
                      className="gap-2"
                    >
                      <span className="text-base leading-none w-6 shrink-0" aria-hidden>
                        {isoToFlag(c.iso2)}
                      </span>
                      <span className="flex-1 text-sm">{c.name}</span>
                      <span className="text-xs text-muted-foreground">+{c.dialCode}</span>
                      <Check
                        className={cn(
                          "size-3.5 shrink-0",
                          c.iso2 === country.iso2 ? "opacity-100" : "opacity-0",
                        )}
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {/* National number input */}
        <input
          ref={inputRef}
          type="tel"
          inputMode="numeric"
          value={inputValue}
          onChange={handlePhoneValueChange}
          disabled={disabled}
          className={cn(
            "h-8 w-full min-w-0 rounded-r-lg rounded-l-none border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none",
            "placeholder:text-muted-foreground",
            "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
            "disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50",
            "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
            "dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
            "md:text-sm",
            className,
          )}
          {...props}
        />
      </div>
    )
  },
)
PhoneInput.displayName = "PhoneInput"

export { PhoneInput }
export type { PhoneInputProps }
