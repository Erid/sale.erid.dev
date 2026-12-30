import { revalidatePath } from "next/cache"

/** Makes every page show what a server action has just saved. */
export function refreshPages() {
  revalidatePath("/[locale]", "layout")
}
