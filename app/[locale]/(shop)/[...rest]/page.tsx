import { notFound } from "next/navigation"

/** Catches addresses no other route matches, so they get the localized not-found page. */
export default function UnknownPage() {
  notFound()
}
