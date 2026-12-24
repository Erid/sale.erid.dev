import { useTransition } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { orFailed } from "@/lib/or-failed"
import type { SaleError } from "./schema"

/** Runs sale actions one at a time and shows how they went. The action refreshes the page's data. */
export function useSaleAction() {
  const t = useTranslations("admin.saleErrors")
  const [isPending, startTransition] = useTransition()

  function run(action: () => Promise<{ error?: SaleError }>, success?: string) {
    startTransition(async () => {
      const { error } = await orFailed(action())
      if (error) toast.error(t(error))
      else if (success) toast.success(success)
    })
  }

  return { isPending, run }
}
