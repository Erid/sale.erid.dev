import type { Locale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { getCollectionRevenue } from "@/features/collections/queries"
import { Dashboard } from "@/features/dashboard/dashboard"
import { getDashboardTotals, getFollowUps } from "@/features/dashboard/queries"

type Props = {
  params: Promise<{ locale: Locale }>
}

export default async function AdminDashboardPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [totals, followUps, revenue] = await Promise.all([
    getDashboardTotals(),
    getFollowUps(),
    getCollectionRevenue(),
  ])

  return <Dashboard totals={totals} followUps={followUps} revenue={revenue} />
}
