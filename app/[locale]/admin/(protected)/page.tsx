import { setRequestLocale } from "next-intl/server"
import { getCollectionRevenue } from "@/features/collections/queries"
import { getDashboardStats, getFollowUpItems } from "@/lib/admin/queries"
import { DashboardClient } from "./dashboard-client"

type Props = {
  params: Promise<{ locale: string }>
}

export default async function AdminDashboardPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [stats, followUp, listRevenue] = await Promise.all([
    getDashboardStats(),
    getFollowUpItems(),
    getCollectionRevenue(),
  ])

  return (
    <DashboardClient stats={stats} followUp={followUp} listRevenue={listRevenue} locale={locale} />
  )
}
