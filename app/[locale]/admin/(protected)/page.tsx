import { setRequestLocale } from "next-intl/server"
import { getDashboardStats, getFollowUpItems, getListRevenue } from "@/lib/admin/queries"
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
    getListRevenue(),
  ])

  return (
    <DashboardClient
      stats={stats}
      followUp={followUp}
      listRevenue={listRevenue}
      locale={locale}
    />
  )
}
