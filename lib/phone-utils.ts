import { z } from "zod"

/** A number with its country code and nothing else but digits, such as "+50688880000". */
export const phoneSchema = z.string().regex(/^\+[0-9]{7,15}$/, "phoneInvalid")

// Convert ISO2 country code to flag emoji (e.g. "cr" → "🇨🇷")
// Regional indicator A starts at U+1F1E6, so offset from 'A' (0x41).
export function isoToFlag(iso2: string): string {
  return iso2
    .toUpperCase()
    .split("")
    .map((ch) => String.fromCodePoint(0x1f1e6 - 0x41 + ch.charCodeAt(0)))
    .join("")
}
