"use client"

import { useEffect, useRef } from "react"
import { useTranslations } from "next-intl"
import { Search, X } from "lucide-react"
import { useDelayedInput } from "@/lib/use-delayed-input"

interface SearchBoxProps {
  placeholder: string
  value: string
  onSearch: (query: string) => void
}

/** Searches shortly after typing stops. "/" moves the cursor here from anywhere on the page. */
export function SearchBox({ placeholder, value, onSearch }: SearchBoxProps) {
  const t = useTranslations("common")
  const inputRef = useRef<HTMLInputElement>(null)
  const { input, setInput, send } = useDelayedInput(value, onSearch)

  useEffect(() => {
    const focusOnSlash = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement
      if (event.key !== "/" || typing) return
      event.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener("keydown", focusOnSlash)
    return () => document.removeEventListener("keydown", focusOnSlash)
  }, [])

  return (
    <div className="relative flex-1 min-w-[140px]">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        aria-label={placeholder}
        value={input}
        onChange={(event) => setInput(event.target.value)}
        className="h-10.5 w-full rounded-full border border-border bg-card pl-9.5 pr-9 text-sm transition-colors placeholder:text-muted-foreground hover:border-border-strong"
      />
      {input ? (
        <button
          type="button"
          onClick={() => send("")}
          className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground transition-colors"
          aria-label={t("clearSearch")}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        <kbd className="absolute right-3.5 top-1/2 -translate-y-1/2 hidden sm:flex items-center rounded border border-border px-1 text-[9px] font-mono text-muted-foreground">
          /
        </kbd>
      )}
    </div>
  )
}
