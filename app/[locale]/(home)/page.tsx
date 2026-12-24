import type { Locale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { Home } from "@/features/catalog/home"
import { getPublicCollections } from "@/features/catalog/queries"

type Props = {
  params: Promise<{ locale: Locale }>
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  return <Home collections={await getPublicCollections()} />
}
