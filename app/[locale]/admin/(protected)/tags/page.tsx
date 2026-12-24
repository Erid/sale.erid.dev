import type { Locale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { getTermRows } from "@/features/taxonomy/queries"
import { TaxonomyManager } from "@/features/taxonomy/taxonomy-manager"

type Props = { params: Promise<{ locale: Locale }> }

export default async function AdminTagsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  return <TaxonomyManager kind="tags" terms={await getTermRows("tags")} />
}
