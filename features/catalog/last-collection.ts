import { useMemo, useSyncExternalStore } from "react"
import { z } from "zod"

/** Where a buyer was browsing in this tab, so an item's page can take them back. */
const lastCollectionSchema = z.object({
  slug: z.string(),
  /** The filters as the address holds them, with the question mark, or empty. */
  search: z.string(),
  filterCount: z.number(),
  locale: z.string(),
  /** The item opened from there, while that is still the previous page. */
  openedItem: z.string().nullable(),
})

type LastCollection = z.infer<typeof lastCollectionSchema>

const STORAGE_KEY = "last-collection"

export function useLastCollection(): LastCollection | null {
  const stored = useSyncExternalStore(subscribe, read, () => null)
  return useMemo(() => parse(stored), [stored])
}

export function rememberCollection(collection: Omit<LastCollection, "openedItem">) {
  write({ ...collection, openedItem: null })
}

export function rememberOpenedItem(itemSlug: string) {
  const last = parse(read())
  if (last) write({ ...last, openedItem: itemSlug })
}

export function forgetOpenedItem() {
  const last = parse(read())
  if (last) write({ ...last, openedItem: null })
}

const listeners = new Set<() => void>()

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  return () => void listeners.delete(onChange)
}

// A browser can refuse storage. The item's page then links to its collections, as for a shared link.
function read(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function write(last: LastCollection) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(last))
  } catch {
    return
  }
  listeners.forEach((notify) => notify())
}

function parse(stored: string | null): LastCollection | null {
  if (!stored) return null
  try {
    return lastCollectionSchema.parse(JSON.parse(stored))
  } catch {
    return null
  }
}
