"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { Search, X } from "lucide-react"

interface SearchBoxProps {
  placeholder: string
  value: string
  onSearch: (query: string) => void
}

/** Searches shortly after typing stops. "/" moves the cursor here from anywhere on the page. */
export function SearchBox({ placeholder, value, onSearch }: SearchBoxProps) {
  const t = useTranslations("common")
  const inputRef = useRef<HTMLInputElement>(null)
  const [input, setInput] = useState(value)
  const [sent, setSent] = useState(value)
  const [lastValue, setLastValue] = useState(value)

  // Follow a change made elsewhere, such as "Clear filters", but never replace what is being
  // typed with the late answer to an earlier search.
  if (value !== lastValue) {
    setLastValue(value)
    if (value !== sent) {
      setSent(value)
      setInput(value)
    }
  }

  function search(query: string) {
    setSent(query)
    onSearch(query)
  }

  const searchIfChanged = useEffectEvent((query: string) => {
    if (query !== sent) search(query)
  })

  useEffect(() => {
    const timer = setTimeout(() => searchIfChanged(input), 250)
    return () => clearTimeout(timer)
  }, [input])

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
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        aria-label={placeholder}
        value={input}
        onChange={(event) => setInput(event.target.value)}
        className="w-full h-9 rounded-full border border-border bg-card pl-8.5 pr-8 text-sm outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring transition-all placeholder:text-muted-foreground/70"
      />
      {input ? (
        <button
          type="button"
          onClick={() => {
            setInput("")
            search("")
          }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          aria-label={t("clearSearch")}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden sm:flex items-center rounded border border-border px-1 text-[9px] font-mono text-muted-foreground/60">
          /
        </kbd>
      )}
    </div>
  )
}
