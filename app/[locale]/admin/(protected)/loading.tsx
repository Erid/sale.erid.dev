import { Skeleton } from "@/components/ui/skeleton"

export default function AdminDashboardLoading() {
  return (
    <div className="max-w-6xl space-y-4">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid items-start gap-3.5 lg:grid-cols-[1.55fr_1fr] lg:gap-5.5">
        <div className="space-y-2.5">
          <div className="flex gap-1.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-20 rounded-full" />
            ))}
          </div>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl sm:h-22" />
          ))}
        </div>
        <Skeleton className="h-66 rounded-2xl" />
      </div>
    </div>
  )
}
